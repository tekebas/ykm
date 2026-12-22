"""İstanbul ada/parsel imar durumu sorgusu (yalnız okuma, kamuya açık servisler).

Kaynaklar (önceki "arsarge" projesindeki modelden taşındı, 12/2026'da 39 ilçede yeniden denendi):
  1. İBB e-Plan (eplan.ibb.istanbul): parselin varlığı, tapu alanı, idari/tapu mahallesi ve 1/5000
     nazım plan kararı (kullanım, yoğunluk). Bütün ilçelerde çalışır.
  2. İlçe belediyesi e-İmar (1/1000 uygulama planı): emsal, TAKS, kat adedi, yükseklik, inşaat nizamı,
     bahçe mesafeleri. İki altyapı var: Netcad KEOS ve GiSoft CBS. Desteklenmeyen ilçede yalnız 1. kaynak döner.

Netcad KEOS 12/2026'dan beri servis isteklerinde `svc_nonce` çerezi ile aynı değerli `X-Service-Nonce`
başlığını ister (sunucu yalnız eşitliği kontrol eder); başlıksız istek 403 alır.
"""

from __future__ import annotations

import io
import logging
import math
import re
import secrets
from dataclasses import asdict, dataclass, field
from datetime import UTC, datetime

import requests
from django.core.cache import cache

log = logging.getLogger(__name__)

IBB = "https://eplan.ibb.istanbul"
IBB_V2 = f"{IBB}/uWxvrTpLQ/backend"
UA = "Mozilla/5.0 (compatible; KancaInsaat-ImarSorgu/1.0; +https://kancainsaat.com.tr)"
TIMEOUT = 15

# İlçe slug'ı (locations.District.slug) -> belediye e-İmar adresi
KEOS = {
    "adalar": "https://keos.adalar.bel.tr/imardurumu",
    "atasehir": "https://webgis.atasehir.bel.tr/imardurumu",
    "avcilar": "https://keos.avcilar.bel.tr/imardurumu",
    "bagcilar": "https://bbgis.bagcilar.bel.tr/imardurumu",
    "bahcelievler": "https://keos.bahcelievler.bel.tr/imardurumu",
    "bakirkoy": "https://keos.bakirkoy.bel.tr/imardurumu",
    "basaksehir": "https://webgis.basaksehir.bel.tr/imardurumu",
    "bayrampasa": "https://keos.bayrampasa.bel.tr:4443/imardurumu",
    "besiktas": "https://keos.besiktas.bel.tr/imardurumu",
    "beyoglu": "https://cbs.beyoglu.bel.tr/imardurumu",
    "buyukcekmece": "https://keos.bcekmece.bel.tr/imardurumu",
    "catalca": "https://keos.catalca.bel.tr:10443/imardurumu",
    "cekmekoy": "https://webgis.cekmekoy.bel.tr/imardurumu",
    "esenler": "https://keos.esenler.bel.tr/imardurumu",
    "esenyurt": "https://keos.esenyurt.bel.tr/imardurumu",
    "eyupsultan": "https://keos.eyupsultan.bel.tr/imardurumu",
    "fatih": "https://keos.fatih.bel.tr/imardurumu",
    "gaziosmanpasa": "https://keos.gaziosmanpasa.bel.tr/imardurumu",
    "gungoren": "https://keos.gungoren.bel.tr/imardurumu",
    "kadikoy": "https://webgis.kadikoy.bel.tr/imardurumu",
    "kagithane": "https://keos.kagithane.bel.tr/imardurumu",
    "kartal": "https://belnet.kartal.bel.tr/imardurumu",
    "kucukcekmece": "https://keos.kucukcekmece.bel.tr/imardurumu",
    "maltepe": "https://keos.maltepe.bel.tr/imardurumu",
    "pendik": "https://keos.pendik.bel.tr/imardurumu",
    "sancaktepe": "https://webgis.sancaktepe.bel.tr/imardurumu",
    "sile": "https://kentrehberi.sile.bel.tr/imardurumu",
    "sultanbeyli": "https://keos.sultanbeyli.bel.tr/imardurumu",
    "sultangazi": "https://keos.sultangazi.bel.tr/imardurumu",
    "tuzla": "https://keos.tuzla.bel.tr/imardurumu",
    "umraniye": "https://webgis.umraniye.bel.tr/imardurumu",
    "uskudar": "https://keos.uskudar.bel.tr/imardurumu",
    "zeytinburnu": "https://keos.zeytinburnu.bel.tr/imardurumu",
}
GISOFT = {
    "arnavutkoy": "https://maps.arnavutkoy.bel.tr/GiSoftGis/rest",
    "beykoz": "https://cbs.beykoz.bel.tr/GiSoftGis/rest",
    "beylikduzu": "https://cbs.beylikduzu.istanbul/GiSoftGis/rest",
    "sariyer": "https://cbs.sariyer.bel.tr/GiSoftGis/rest",
}
# Şişli (oturum açma gerekiyor) ve Silivri (reCAPTCHA) için belediye verisi yok: yalnız İBB nazım plan.

_TR = str.maketrans("çğıöşüÇĞİÖŞÜâÂîÎûÛ", "cgiosuCGIOSUaAiIuU")


def norm(value: str | None) -> str:
    """Karşılaştırma için: Türkçe harf, boşluk, 'MAHALLESİ' eki ve noktalama atılır."""
    s = (value or "").translate(_TR).upper()
    s = re.sub(r"[^A-Z0-9]", "", s)
    for suffix in ("MAHALLESI", "MAHALLE", "MAH", "MH"):
        if s.endswith(suffix) and len(s) > len(suffix):
            return s[: -len(suffix)]
    return s


def _num(value) -> float | None:
    if value is None:
        return None
    s = str(value).strip().replace(" ", "")
    if s in ("", "-", "<Null>", "None"):
        return None
    # Türkçe binlik ayırıcı: "1.250,50" → 1250.50 (yalnız virgüllü ondalık varsa; "1.250" belirsizdir)
    if re.match(r"-?\d{1,3}(?:\.\d{3})+,\d", s):
        s = s.replace(".", "")
    m = re.search(r"-?\d+(?:[.,]\d+)?", s)
    if not m:
        return None
    try:
        n = float(m.group(0).replace(",", "."))
    except ValueError:
        return None
    return n if n > 0 else None  # 0 değerleri belediyelerde "belirtilmemiş" anlamında kullanılıyor


def _text(value) -> str | None:
    s = re.sub(r"\s+", " ", str(value or "")).strip()
    return None if s in ("", "-", "- (-)", "<Null>", "None", "BELİRTİLMEMİŞ", "Bilinmeyen") else s


@dataclass
class Candidate:
    object_id: int
    tapu_mahalle: str
    idari_mahalle: str | None = None


@dataclass
class Zoning:
    ada: str
    parsel: str
    ilce: str
    tapu_mahalle: str | None = None
    idari_mahalle: str | None = None
    alan_m2: float | None = None
    # 1/1000 uygulama planı (ilçe belediyesi)
    fonksiyon: str | None = None
    emsal: float | None = None
    taks: float | None = None
    kat_adedi: int | None = None
    hmax_m: float | None = None
    insaat_nizami: str | None = None
    on_bahce_m: float | None = None
    yan_bahce_m: float | None = None
    arka_bahce_m: float | None = None
    plan_adi: str | None = None
    plan_tarihi: str | None = None
    # 1/5000 nazım plan (İBB)
    nazim_fonksiyon: str | None = None
    nazim_plan_adi: str | None = None
    yogunluk: int | None = None
    sit_alani: bool = False
    center: tuple[float, float] | None = None
    # Parsel sınırı (WGS84): halkalar, her biri [enlem, boylam] noktaları
    polygon: list[list[list[float]]] = field(default_factory=list)
    kaynaklar: list[str] = field(default_factory=list)
    belediye_durumu: str = "yok"  # "ok" | "bulunamadi" | "hata" | "desteklenmiyor"

    def as_dict(self) -> dict:
        return asdict(self)


class LookupError_(Exception):
    """Kaynak servise ulaşılamadı."""


# --------------------------------------------------------------------------- İBB e-Plan


def _ibb_token(session: requests.Session) -> str | None:
    token = cache.get("zoning:ibb:token")
    if token:
        return token
    r = session.get(f"{IBB_V2}/token", timeout=TIMEOUT)
    data = r.json()
    token = data.get("token")
    if token:
        ttl = 3600
        if data.get("expires"):
            ttl = max(60, min(6 * 3600, int(data["expires"] / 1000 - datetime.now(UTC).timestamp()) - 60))
        cache.set("zoning:ibb:token", token, ttl)
    return token


def _ibb_district_id(session: requests.Session, district_name: str) -> int | None:
    ids = cache.get("zoning:ibb:ilceler")
    if not ids:
        r = session.post(f"{IBB}/backend/ilce", json={"geometry": False}, timeout=TIMEOUT)
        r.raise_for_status()
        ids = {norm(d["name"]): d["id"] for d in r.json()}
        cache.set("zoning:ibb:ilceler", ids, 7 * 86400)
    return ids.get(norm(district_name))


def ibb_candidates(session: requests.Session, district_name: str, ada: str, parsel: str) -> list[Candidate]:
    ilce_id = _ibb_district_id(session, district_name)
    if not ilce_id:
        raise LookupError_(f"İBB ilçe kodu bulunamadı: {district_name}")
    r = session.post(
        f"{IBB}/backend/getbyadaparsel", json={"ada": ada, "parsel": parsel, "ilce": str(ilce_id)}, timeout=TIMEOUT
    )
    r.raise_for_status()
    out = []
    for f in (r.json() or {}).get("features") or []:
        a = f.get("attributes") or {}
        if a.get("OBJECTID") and str(a.get("ADA")) == ada and str(a.get("PARSEL")) == parsel:
            out.append(Candidate(object_id=a["OBJECTID"], tapu_mahalle=a.get("TAPUMAHADI") or ""))
    return out


def _epoch_date(ms) -> str | None:
    try:
        return datetime.fromtimestamp(int(ms) / 1000, UTC).strftime("%d.%m.%Y")
    except (TypeError, ValueError, OSError):
        return None


def _to_wgs84(x: float, y: float) -> tuple[float, float]:
    lon = x / 20037508.34 * 180
    lat = math.degrees(2 * math.atan(math.exp(y / 20037508.34 * math.pi)) - math.pi / 2)
    return lat, lon


def ibb_detail(session: requests.Session, object_id: int, z: Zoning) -> None:
    token = _ibb_token(session)
    payload = {"objectId": object_id, **({"token": token} if token else {})}
    r = session.post(f"{IBB_V2}/getparsel", json=payload, timeout=TIMEOUT)
    r.raise_for_status()
    data = r.json() or {}
    parcels = data.get("parcel") or []
    if not parcels:
        return
    p = parcels[0]
    a = p.get("attributes") or {}
    z.tapu_mahalle = _text(a.get("TAPUMAHADI")) or z.tapu_mahalle
    z.idari_mahalle = _text(a.get("MAHALLE_ADI"))
    z.alan_m2 = _num(a.get("TAPUALAN")) or z.alan_m2
    rings = (p.get("geometry") or {}).get("rings") or []
    z.polygon = [
        [[round(c, 7) for c in _to_wgs84(x, y)] for x, y in ring[:2000]] for ring in rings[:20] if len(ring) >= 3
    ]
    pts = [pt for ring in rings for pt in ring]
    if pts:
        z.center = _to_wgs84(sum(x for x, _ in pts) / len(pts), sum(y for _, y in pts) / len(pts))
    funcs = data.get("functions") or []
    if funcs:
        f = funcs[0].get("attributes") or {}
        z.nazim_fonksiyon = _text(f.get("LEJAND_ADI"))
        z.nazim_plan_adi = _text(f.get("PLAN_ADI"))
        y = _num(f.get("YOGUNLUK"))
        z.yogunluk = int(y) if y else None
        # Nazım planda nadiren emsal/kat da işlenmiş olur; belediye verisi yoksa bunlar kullanılır
        z.emsal = z.emsal or _num(f.get("EMSAL")) or _num(f.get("KAKS"))
        z.taks = z.taks or _num(f.get("MAKS_TAKS"))
        z.hmax_m = z.hmax_m or _num(f.get("HMAX"))
        k = _num(f.get("KAT_ADEDI"))
        z.kat_adedi = z.kat_adedi or (int(k) if k else None)
        z.plan_tarihi = z.plan_tarihi or _epoch_date(f.get("TASDIK_TARIHI"))
    z.sit_alani = bool(data.get("sitAlanlari"))
    z.kaynaklar.append("İBB e-Plan")


# --------------------------------------------------------------------------- Netcad KEOS


def _keos_session(base: str) -> requests.Session:
    s = requests.Session()
    nonce = secrets.token_hex(12)
    host = re.sub(r"^https?://([^/:]+).*$", r"\1", base)
    s.cookies.set("svc_nonce", nonce, domain=host, path="/")
    s.headers.update({"User-Agent": UA, "X-Service-Nonce": nonce, "X-Requested-With": "XMLHttpRequest"})
    return s


def _get(s: requests.Session, url: str, **kw) -> requests.Response:
    """Bazı belediye sunucularının sertifika zinciri eksik; doğrulama hatasında doğrulamasız tekrar
    denenir. Gönderilen veri kamuya açık ada/parsel numarasıdır, gizli bilgi yoktur."""
    try:
        return s.get(url, timeout=TIMEOUT, **kw)
    except requests.exceptions.SSLError:
        return s.get(url, timeout=TIMEOUT, verify=False, **kw)  # noqa: S501


def _keos_table(html: str) -> dict[str, str]:
    out: dict[str, str] = {}
    for k, v in re.findall(r"divTableCellLabel[^>]*>(.*?)</div>.*?divTableContent[^>]*>(.*?)</div>", html, re.S):
        key = re.sub(r"<[^>]+>", "", k).strip()
        span = re.search(r"<span[^>]*>([^<]+)</span>", v)
        val = span.group(1).strip() if span else re.sub(r"<[^>]+>", "", v).strip().rsplit(">", 1)[-1].strip()
        if key and _text(val) and key not in out:
            out[key] = val
    return out


def _html_rows(html: str) -> dict[str, str]:
    out = {}
    for row in re.findall(r"<tr[^>]*>(.*?)</tr>", html or "", re.S | re.I):
        cells = [re.sub(r"<[^>]+>", "", c).strip() for c in re.findall(r"<td[^>]*>(.*?)</td>", row, re.S | re.I)]
        if len(cells) >= 2 and cells[0]:
            out[cells[0]] = cells[1]
    return out


def keos(base: str, ada: str, parsel: str, tapu_mahalle: str | None, z: Zoning) -> str:
    s = _keos_session(base)
    r = _get(s, f"{base}/service/imarsvc.aspx", params={"type": "adaparsel", "adaparsel": f"{ada}/{parsel}"})
    if r.status_code != 200:
        return "hata"
    rows = [row for row in (r.json() or []) if row.get("OBJECTID")]
    if not rows:
        return "bulunamadi"
    if tapu_mahalle and len(rows) > 1:
        rows = [row for row in rows if norm(row.get("TAPU_MAH_ADI")) == norm(tapu_mahalle)]
        if not rows:
            return "bulunamadi"
    oid = rows[0]["OBJECTID"]
    r = _get(s, f"{base}/imar.aspx", params={"parselid": oid}, allow_redirects=False)
    if r.status_code != 200:  # 302: reCAPTCHA'ya yönlendirme
        return "hata"
    html = r.text
    t = _keos_table(html)
    extra: dict[str, str] = {}
    ref = re.search(r"data-ref=[\"'](\d+),(\d+)[\"']", html)
    fonksiyon = t.get("Fonksiyon") or t.get("Plan Fonksiyon")
    if ref:
        r2 = _get(
            s,
            f"{base}/service/imarsvc.aspx",
            params={"type": "planfonksiyonview", "objectid": ref.group(1), "parsel_id": ref.group(2)},
        )
        if r2.status_code == 200:
            try:
                fd = r2.json()
            except ValueError:
                fd = None
            fd = fd[0] if isinstance(fd, list) and fd else fd
            if isinstance(fd, dict):
                fonksiyon = fd.get("fonksiyon") or fonksiyon
                extra = _html_rows(fd.get("html", ""))
    if not fonksiyon:  # data-ref öğesinin metni (ör. "Konut Alanı")
        m = re.search(r"data-ref=[\"']\d+,\d+[\"'][^>]*>\s*([^<]+)<", html)
        fonksiyon = m.group(1).strip() if m else None

    def g(*keys):
        for k in keys:
            v = _text(extra.get(k)) or _text(t.get(k))
            if v:
                return v
        return None

    kaks = g("K.A.K.S (Emsal)", "K.A.K.S", "KAKS", "Emsal", "EMSAL")
    emsal = _num(re.search(r"\(([\d.,]+)\)", kaks).group(1)) if kaks and re.search(r"\(([\d.,]+)\)", kaks) else None
    z.fonksiyon = _text(re.sub(r"\s*\(.*?m².*?\)\s*$", "", fonksiyon or "")) or z.fonksiyon
    z.emsal = _num(kaks) or emsal
    z.taks = _num(g("T.A.K.S", "TAKS"))
    k = _num(g("Kat Adedi", "KAT ADEDİ"))
    z.kat_adedi = int(k) if k else None
    yukseklik = g("Bina Yüksekliği", "Yükseklik", "H Max", "HMAX", "Hmaks")
    z.hmax_m = _num(yukseklik)
    kat_m = re.search(r"(\d+)\s*kat", yukseklik or "", re.I)  # "13.50m(4kat)"
    if not z.kat_adedi and kat_m:
        z.kat_adedi = int(kat_m.group(1))
    z.insaat_nizami = g("İnşaat Nizamı", "INSAAT NIZAMI")
    z.on_bahce_m = _num(g("Ön Bahçe", "Ön Bahçe Mesafesi"))
    z.yan_bahce_m = _num(g("Yan Bahçe", "Yan Bahçe Mesafesi"))
    z.arka_bahce_m = _num(g("Arka Bahçe", "Arka Bahçe Mesafesi"))
    z.plan_adi = g("Mer'i İmar Planı", "Plan Adı")
    tarih = g("Tasdik Tarihi", "Onay Tarihi")
    z.plan_tarihi = tarih.split(" ")[0] if tarih else z.plan_tarihi
    hesap = _num(g("Hesap Alanı", "Parsel Alanı", "Tapu Alanı"))
    z.alan_m2 = z.alan_m2 or hesap
    return "ok"


# --------------------------------------------------------------------------- GiSoft CBS


def gisoft(base: str, ada: str, parsel: str, tapu_mahalle: str | None, z: Zoning) -> str:
    s = requests.Session()
    s.headers["User-Agent"] = UA
    r = _get(s, f"{base}/application", params={"applicationCode": "GISOFT_GIS_WEB_CLIENT"})
    token = r.headers.get("X-Auth-Token")
    if not token:
        return "hata"
    s.headers["X-Auth-Token"] = token
    crit = [
        {
            "fieldCode": "landNo",
            "entityCriteriaOperator": "EQUAL",
            "value1": ada,
            "valuesList": [],
            "source": "CriteriaPanel",
        },
        {
            "fieldCode": "parcelNo",
            "entityCriteriaOperator": "EQUAL",
            "value1": parsel,
            "valuesList": [],
            "source": "CriteriaPanel",
        },
    ]
    body = {
        "entityAlias": "parcel",
        "page": 1,
        "maxResultCount": 50,
        "criteriaFieldDescriptorList": crit,
        "orderFieldDescriptorList": [],
        "responseType": "Json",
        "includeGeometry": False,
        "includeDeletedRecords": False,
    }
    try:
        r = s.post(f"{base}/entity/list/parcel?ws=E_ZONING", json=body, timeout=TIMEOUT)
    except requests.exceptions.SSLError:
        r = s.post(f"{base}/entity/list/parcel?ws=E_ZONING", json=body, timeout=TIMEOUT, verify=False)  # noqa: S501
    items = [
        (i["id"], i.get("titleDeedDistrict_titleDeedDistrictName") or "")
        for i in (r.json() or {}).get("entityList", [])
        if i.get("id") and i["id"] not in (0, 9999999999)
    ]
    if not items:
        return "bulunamadi"
    if tapu_mahalle and len(items) > 1:
        items = [i for i in items if norm(i[1]) == norm(tapu_mahalle)] or items[:1]
    pid = items[0][0]
    r = _get(s, f"{base}/entity/report/parcel/2/{pid}")
    names = r.json() if r.status_code == 200 else None
    if not names:
        return "hata"
    r = _get(s, f"{base}/file/download/{names[0]}", params={"isAttachment": "true"})
    if r.status_code != 200 or r.content[:4] != b"%PDF":
        return "hata"
    return "ok" if _gisoft_pdf(r.content, z) else "hata"


_PDF_KEYS = {
    "Fonksiyon Adı": "fonksiyon",
    "Plan Adı": "plan_adi",
    "Kat Adedi": "kat",
    "Taks": "taks",
    "T.A.K.S": "taks",
    "TAKS": "taks",
    "Kaks": "emsal",
    "Kaks (Emsal)": "emsal",
    "K.A.K.S": "emsal",
    "KAKS": "emsal",
    "Emsal": "emsal",
    "Hmaks": "hmax",
    "Hmax": "hmax",
    "H Maks": "hmax",
    "Bina Yüksekliği": "hmax",
    "İnşaat Nizamı": "nizam",
    "Ön Bahçe Mesafesi": "on",
    "Ön Bahçe": "on",
    "Yan Bahçe Mesafesi": "yan",
    "Yan Bahçe": "yan",
    "Arka Bahçe Mesafesi": "arka",
    "Arka Bahçe": "arka",
    "Onay Tarihi": "tarih",
    "Tasdik Tarihi": "tarih",
}
_NO_BUILD = ("park", "yol", "otopark", "yeşil", "dere", "kanal", "orman")


def _gisoft_pdf(pdf: bytes, z: Zoning) -> bool:
    import pdfplumber

    blocks: list[dict] = []
    with pdfplumber.open(io.BytesIO(pdf)) as doc:
        for page in doc.pages:
            cur: dict = {}
            for table in page.extract_tables():
                for row in table:
                    cells = [str(c).strip() if c else "" for c in row or []]
                    pairs = []
                    if len(cells) >= 6:
                        pairs = [(cells[0], cells[1]), (cells[3], cells[5])]
                    elif len(cells) == 4:
                        pairs = [(cells[0], cells[1]), (cells[2], cells[3])]
                    elif len(cells) >= 2:
                        pairs = [(cells[0], cells[1])]
                    for key, val in pairs:
                        name = _PDF_KEYS.get(key.strip())
                        if not name:
                            continue
                        if name == "fonksiyon" and cur.get("fonksiyon"):
                            blocks.append(cur)
                            cur = dict(cur)
                        cur[name] = val.strip()
            if cur.get("fonksiyon"):
                blocks.append(cur)
    if not blocks:
        return False
    best = next((b for b in blocks if not any(k in b["fonksiyon"].lower() for k in _NO_BUILD)), blocks[0])
    fonk = best.get("fonksiyon", "")
    z.fonksiyon = _text(fonk.split(" - ")[0])
    z.plan_adi = _text(best.get("plan_adi"))
    z.emsal = _num(best.get("emsal"))
    z.taks = _num(best.get("taks"))
    k = _num(best.get("kat"))
    z.kat_adedi = int(k) if k else None
    z.hmax_m = _num(best.get("hmax"))
    z.insaat_nizami = _text(best.get("nizam"))
    z.on_bahce_m, z.yan_bahce_m, z.arka_bahce_m = (_num(best.get(x)) for x in ("on", "yan", "arka"))
    z.plan_tarihi = _text(best.get("tarih")) or z.plan_tarihi
    return True


# --------------------------------------------------------------------------- Ana akış


def lookup(district_slug: str, district_name: str, ada: str, parsel: str, tapu_mahalle: str | None = None) -> dict:
    """Sonuç: {"status": "ok"|"not_found"|"multiple"|"error", ...}

    - multiple: aynı ada/parsel ilçede birden çok tapu mahallesinde var; `options` ile seçim istenir.
    """
    session = requests.Session()
    session.headers.update({"User-Agent": UA, "Accept": "application/json"})
    try:
        cands = ibb_candidates(session, district_name, ada, parsel)
    except (requests.RequestException, ValueError, LookupError_) as e:
        log.warning("zoning: İBB arama hatası %s %s/%s: %s", district_slug, ada, parsel, e)
        return {"status": "error"}
    if tapu_mahalle:
        cands = [c for c in cands if norm(c.tapu_mahalle) == norm(tapu_mahalle)]
    if not cands:
        return {"status": "not_found"}
    if len({norm(c.tapu_mahalle) for c in cands}) > 1:
        return {"status": "multiple", "options": sorted({c.tapu_mahalle for c in cands})}

    z = Zoning(ada=ada, parsel=parsel, ilce=district_name, tapu_mahalle=cands[0].tapu_mahalle)
    if district_slug in GISOFT or district_slug in KEOS:
        fn, base = (gisoft, GISOFT[district_slug]) if district_slug in GISOFT else (keos, KEOS[district_slug])
        try:
            z.belediye_durumu = fn(base, ada, parsel, z.tapu_mahalle, z)
        except (requests.RequestException, ValueError, KeyError, IndexError, AttributeError) as e:
            log.warning("zoning: belediye hatası %s %s/%s: %s", district_slug, ada, parsel, e)
            z.belediye_durumu = "hata"
        except Exception:  # pdf ayrıştırma vb.; kullanıcıya İBB verisi yine de gösterilir
            log.exception("zoning: belediye beklenmeyen hata %s", district_slug)
            z.belediye_durumu = "hata"
        if z.belediye_durumu == "ok":
            z.kaynaklar.append(f"{district_name} Belediyesi e-İmar")
    else:
        z.belediye_durumu = "desteklenmiyor"
    try:
        ibb_detail(session, cands[0].object_id, z)
    except (requests.RequestException, ValueError) as e:
        log.warning("zoning: İBB detay hatası %s: %s", cands[0].object_id, e)
        if z.belediye_durumu != "ok":
            return {"status": "error"}
    return {"status": "ok", "data": z.as_dict()}
