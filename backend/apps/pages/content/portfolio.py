"""Gerçek proje portföyü.

Kaynaklar:
- biristanbulyapi.com (müşterinin kendi sitesi, 2026-12-10): ilk iki projenin adı ve özet metni.
- Yenibosna tanıtım filmi (ufuk, 2026-12-11).
- ufuk'un "PROJELER" klasörü (2026-12-13): klasör adları (bitmiş / planlanan), dosya adları (ilçe, mahalle,
  apartman adı), İstanbul Rezidans broşürü (99 bağımsız bölüm, 4 işyeri, Doğan Araslı Bulvarı),
  Bağcılar Kirazlı kat planı (2794 ada, A1 blok, normal katta 6 adet 3+1) ve kesit görseli (16 kat).
- Güncel "PROJELER" klasörü (2026-12-14): Bağcılar Kirazlı daire planları (Arten Mimarlık PDF'leri: orta,
  köşe üst, köşe alt 3+1) ve Elmas İstanbul Konakları broşürü (80 daire; 2+1, 3+1 dubleks, 4+1 dubleks;
  A, B, C1, C2 blokları; sosyal alanlar; A blok tip 4 planı ve vaziyet planı). Broşür sayfalarından
  yalnız yazısız/logosuz bölümler kırpıldı.
- "KANCA İNŞAAT/PROJELER" klasörü (2026-12-19): her proje klasöründeki Word notu (daire/dükkân sayısı, blok, kat,
  kapalı otopark, başlama/bitiş ya da yapım yılları), Bahçelievler 10645 ada mimari planları (A1–A4 blok
  bodrum/zemin/normal kat PDF'leri), İstanbul Rezidans broşüründeki 8 daire tipi (Tip 01–08, mekân alanları
  broşür tablosundan) ve iç mekân görselleri, Elmas İstanbul Konakları'nın 2018 tarihli görselleri.
- Aynı klasörün güncellenmiş hâli (ufuk, 2026-12-23): Elmas İstanbul Konakları ve İstanbul Rezidans'ın telefonla
  çekilmiş GERÇEK fotoğrafları (bitmiş bina, teslim edilen daire içleri, şantiye aşamaları), Bağcılar Kirazlı'daki
  eski binanın yıkım fotoğrafları ve Bahçelievler 10645 ada tanıtım filmi.

Kural: yalnız bu kaynaklarda yazan bilgi girilir. Kaynakta olmayan alan (teslim tarihi, kat sayısı,
daire sayısı...) BOŞ kalır ve panelden doldurulur. `images` 3D görselleştirmedir; `real_photos` (galerinin
başına, ilki ya da `cover_photo` kapak olur) ve `site_photos` (galerinin sonuna) gerçek fotoğraftır.
Görseller `portfolio_images/` altında; asıllarından en uzun kenar ≤2400 px, WebP q80, EXIF/GPS'siz.

Alanlar: status ("completed" | "ongoing" | "planned" | ""), district, neighbourhood, unit_count (daire),
unit_mix, shop_count, commercial_area (dükkân m²), block_count, floor_count, floors_label, parking_floors,
build_years ("2014–2015"), started_on / delivered_on (date), replaces_kunye ({alan: önceki aktarımın değeri}),
is_visualization, caption, video_url, real_photos, site_photos, cover_photo,
mobile_cover (dikey görsel; yalnız mobil vitrin, galeriye girmez; editör seçtiyse korunur),
first (listede ilk sıraya al),
floor_plans (kat planları; ProjectPage.floor_plans boşsa doldurulur, bkz. _plan).
Var olan sayfalar için (import_portfolio yeniden çalışınca): boş künye alanları doldurulur;
`replaces_summary` (metin ya da önceki sürümlerin listesi) editör değiştirmediyse özeti,
`replaces_gallery` editör değiştirmediyse galeriyi yeniler.
"""

from datetime import date

SOURCE = "biristanbulyapi.com + PROJELER klasörü"
COLLECTION = "Projeler"

LEGACY_CAPTION = "Görselleştirme"  # eski aktarımın her fotoğrafa yazdığı not; yeniden çalışınca silinir
_IN = {"Esenyurt": "Esenyurt'ta", "Beylikdüzü": "Beylikdüzü'nde"}


def all_files(spec):
    """Bir projenin depodaki bütün görsel dosyaları (görselleştirme, plan, gerçek fotoğraf, kapak)."""
    files = spec["images"] + [pl["image"] for pl in spec.get("floor_plans", [])]
    files += spec.get("real_photos", []) + spec.get("site_photos", [])
    return files + [spec[k] for k in ("cover_photo", "mobile_cover") if spec.get(k)]


def _imgs(key, n):
    return [f"{key}-{i}.webp" for i in range(1, n + 1)]


def _rooms(*pairs):
    return [{"name": n, "area": a} for n, a in pairs]


def _plan(image, kind, title, unit_type="", count=None, net=None, gross=None, rooms=(), note=""):
    return {
        "image": image,
        "kind": kind,
        "title": title,
        "unit_type": unit_type,
        "count": count,
        "net_area": net,
        "gross_area": gross,
        "rooms": list(rooms),
        "note": note,
    }


BAGCILAR_PLANS = [
    _plan(
        "bagcilar-kirazli-2.webp",
        "floor",
        "A1 Blok · Normal kat",
        "6 × 3+1",
        6,
        gross="550",
        note="Her normal katta iki orta, iki köşe üst ve iki köşe alt olmak üzere altı adet 3+1 daire.",
    ),
    _plan(
        "bagcilar-kirazli-plan-orta.webp",
        "unit",
        "A1 Blok · Orta daire",
        "3+1",
        2,
        "78.11",
        "91.39",
        _rooms(
            ("Salon", "20.32"),
            ("Mutfak", "8.00"),
            ("Yatak odası", "12.11"),
            ("Oda", "8.75"),
            ("Oda", "8.19"),
            ("Banyo", "4.78"),
            ("WC", "1.92"),
            ("Antre", "11.30"),
            ("Balkon", "2.31"),
        ),
    ),
    _plan(
        "bagcilar-kirazli-plan-kose-ust.webp",
        "unit",
        "A1 Blok · Köşe daire (üst)",
        "3+1",
        2,
        "78.87",
        "92.15",
        _rooms(
            ("Salon", "21.01"),
            ("Mutfak", "7.47"),
            ("Yatak odası", "12.91"),
            ("Oda", "8.75"),
            ("Oda", "8.04"),
            ("Banyo", "5.12"),
            ("WC", "1.87"),
            ("Antre", "10.85"),
            ("Balkon", "2.48"),
        ),
    ),
    _plan(
        "bagcilar-kirazli-plan-kose-alt.webp",
        "unit",
        "A1 Blok · Köşe daire (alt)",
        "3+1",
        2,
        "78.18",
        "91.46",
        _rooms(
            ("Salon", "20.72"),
            ("Mutfak", "8.29"),
            ("Yatak odası", "12.91"),
            ("Oda", "8.98"),
            ("Oda", "8.24"),
            ("Banyo", "5.12"),
            ("WC", "2.04"),
            ("Antre", "8.89"),
            ("Balkon", "2.58"),
        ),
    ),
]


def _bah(key, title, note):
    return _plan(f"bahcelievler-konut-plan-{key}.webp", "floor", title, note=note)


# Mimari proje (1/50) paftaları; mekân alanları paftada, sıva ve kolon düşülmemiş.
BAHCELIEVLER_PLANS = [
    _bah("a1-normal", "A1 Blok · Normal katlar (1–5)", "Her normal katta dört daire; 3–22 numaralı daireler."),
    _bah("a1-zemin", "A1 Blok · Zemin kat", "1 ve 2 numaralı daireler ile bina girişi."),
    _bah("a2a3-normal", "A2–A3 Blok · Normal katlar (1–4)", "Her normal katta dört daire; 9–24 numaralı daireler."),
    _bah("a2a3-zemin", "A2–A3 Blok · Zemin kat", "5–8 numaralı daireler."),
    _bah("a2-bodrum", "A2 Blok · 1. bodrum kat", "1–4 numaralı daireler."),
    _bah("a3-bodrum", "A3 Blok · 1. bodrum kat", "1–4 numaralı daireler."),
    _bah("a4-normal", "A4 Blok · Normal katlar (1–5)", "Her normal katta dört daire; 3–22 numaralı daireler."),
    _bah("a4-zemin", "A4 Blok · Zemin kat", "1 ve 2 numaralı daireler ile bina girişi."),
]


def _rez(n, unit_type, net, gross, *rooms):
    return _plan(f"rezidans-esenyurt-plan-tip{n:02d}.webp", "unit", f"Tip {n:02d}", unit_type, None, net, gross,
                 _rooms(*rooms))  # fmt: skip


_R21 = ("Salon", "Mutfak", "Oda", "Ebeveyn odası", "WC", "Hol + koridor", "Balkon")
_R11 = ("Salon + mutfak", "Oda", "WC", "Balkon")

# Broşürdeki daire tipleri (alanlar broşür tablosundaki yuvarlanmış değerler)
REZIDANS_PLANS = [
    _rez(1, "2+1", "88", "117.5", *zip(_R21, ("18", "7", "8.5", "11", "5", "6.5", "32"), strict=True)),
    _rez(2, "2+1", "79", "108.5", *zip(_R21, ("18", "7", "8.5", "11", "5", "6.5", "23"), strict=True)),
    _rez(3, "1+1", "42.5", "71.5", *zip(_R11, ("21", "12", "3.5", "6"), strict=True)),
    _rez(4, "1+1", "44", "71.5", *zip(_R11, ("22", "12", "4", "6"), strict=True)),
    _rez(5, "2+1", "75", "104.5", *zip(_R21, ("17", "7.5", "9.5", "11.5", "5", "7.5", "17"), strict=True)),
    _rez(6, "2+1", "75", "104.5", *zip(_R21, ("17.5", "8.5", "9", "12", "4", "7", "17"), strict=True)),
    _rez(7, "1+1", "43.5", "71.5", *zip(_R11, ("22.5", "11", "4", "6"), strict=True)),
    _rez(8, "2+1", "73", "102.5", *zip(_R21, ("18", "7", "8.5", "11", "5", "6.5", "17"), strict=True)),
]

ELMAS_PLANS = [
    _plan(
        "elmas-ik-plan-vaziyet.webp",
        "site",
        "Vaziyet planı",
        note="A, B, C1 ve C2 blokları; ortada havuz ve peyzajlı ortak alan.",
    ),
    _plan("elmas-ik-plan-dubleks-alt.webp", "floor", "A Blok · Dubleks alt kat"),
    _plan(
        "elmas-ik-plan-tip4.webp",
        "unit",
        "A Blok · Tip 4 dubleks",
        "4+1 dubleks",
        6,
        "139",
        "166",
        _rooms(
            ("Salon", "27.00"),
            ("Mutfak", "9.00"),
            ("Ebeveyn yatak odası", "11.50"),
            ("Ebeveyn banyosu", "4.00"),
            ("Yatak odası 1", "8.50"),
            ("Yatak odası 2", "9.50"),
            ("Yatak odası (üst kat)", "23.00"),
            ("Banyo", "3.50"),
            ("Banyo (üst kat)", "3.50"),
            ("Giriş holü", "7.00"),
            ("Merdiven", "3.00"),
            ("Balkon 1", "11.00"),
            ("Balkon 2", "3.00"),
            ("Balkon 3", "2.50"),
            ("Teras", "13.50"),
        ),
        note="Alt katta salon, mutfak ve üç yatak odası; üst katta yatak odası, banyo ve teras.",
    ),
]

ELMAS_OLD_SUMMARY = (
    "Estetik yaklaşımı, işlevselliği ve yaşama değer katan detayları bir araya getiren konut "
    "projemiz Elmas İstanbul Konakları'nın görsellerini inceleyin."
)


def _apt(slug, title, district, neighbourhood, key, n, summary=None, old_summary=None, units=None, shops=None,
         years=""):  # fmt: skip
    """Bitmiş apartman projeleri: konum ve ad klasörden; daire/dükkân sayısı ve yapım yılları Word notundan."""
    place = f"{district} {neighbourhood} Mahallesi'nde" if neighbourhood else _IN[district]
    name = title.split(" (")[0]
    first = f"{place} tamamladığımız konut projesi {name}."
    size = " ve ".join(x for x in (f"{shops} dükkân" if shops else "", f"{units} daire" if units else "") if x)
    when = f"{years} yıllarında " if years else ""
    if summary is None and size:
        summary = f"{place} {when}tamamladığımız {name}: {size}."
    spec = {
        "slug": slug,
        "title": title,
        "district": district,
        "neighbourhood": neighbourhood,
        "status": "completed",
        "summary": summary or first,
        "images": _imgs(key, n),
        "is_visualization": True,
        "unit_count": units,
        "shop_count": shops,
        "build_years": years,
    }
    olds = [x for x in (first, old_summary) if x and x != spec["summary"]]
    if olds:
        spec["replaces_summary"] = olds
    return spec


PROJECTS = [
    {
        "slug": "yenibosna-kentsel-donusum-projesi",
        "title": "Yenibosna Kentsel Dönüşüm Projesi",
        "district": "Bahçelievler",
        "status": "planned",
        "summary": "Güvenli ve sağlam yapılar, bloklar arasında yeşil bir avlu, ağaçların arasından uzanan "
        "yürüyüş yolları, ahşap pergola altında oturma alanları ve avlu içi çocuk oyun alanı.",
        "images": [f"yenibosna-{i}.webp" for i in range(1, 9)],
        "video_url": "/video/yenibosna-kentsel-donusum.mp4",
        "is_visualization": True,
        "first": True,
    },
    {
        "slug": "bahcelievler-konut-projesi",
        "title": "Bahçelievler Konut Projesi",
        "district": "Bahçelievler",
        "status": "planned",
        "unit_count": 138,
        "unit_mix": "3+1",
        "block_count": 4,
        "floors_label": "2 blok 8, 2 blok 7 kat",
        "replaces_kunye": {"floors_label": "7 ve 8 kat"},
        "parking_floors": 2,
        "started_on": date(2027, 3, 20),
        "delivered_on": date(2028, 12, 15),
        "summary": "Bahçelievler'de 10645 ada üzerinde planladığımız dört bloklu (A1, A2, A3, A4) konut projesi: "
        "toplam 138 adet 3+1 daire, iki blok 8 ve iki blok 7 katlı, 2 kat kapalı otopark. İnşaata Mart 2027'de "
        "başlanıp Aralık 2028'de teslim edilmesi planlanıyor.",
        "replaces_summary": "Bahçelievler'de planladığımız iki bloklu konut projesi.",
        "images": _imgs("bahcelievler-konut", 6),
        "mobile_cover": "bahcelievler-konut-dikey.webp",  # görsel 4: binanın tamamı, gökyüzü ve zemin uzatılmış
        "video_url": "/video/bahcelievler-konut-projesi.mp4",  # "YENİBOSNA 10645 PARSEL" tanıtım filmi
        "floor_plans": BAHCELIEVLER_PLANS,
        "is_visualization": True,
    },
    {
        "slug": "bagcilar-kirazli-konut-projesi",
        "title": "Bağcılar Kirazlı Konut Projesi",
        "district": "Bağcılar",
        "neighbourhood": "Kirazlı",
        "status": "planned",
        "floor_count": 16,
        "unit_count": 84,
        "unit_mix": "3+1",
        "commercial_area": 1500,
        "parking_floors": 2,
        "started_on": date(2027, 6, 20),
        "delivered_on": date(2028, 12, 20),
        "summary": "Bağcılar Kirazlı'da planladığımız 16 katlı proje: 2 kat dükkân (1.500 m²) ve 14 kat konutta "
        "toplam 84 adet 3+1 daire, 2 kat kapalı otopark. A1 blok normal katta 6 adet 3+1 daire (net 78–79 m², "
        "brüt 91–92 m²). İnşaata Haziran 2027'de başlanıp Aralık 2028'de teslim edilmesi planlanıyor.",
        "replaces_summary": "Bağcılar Kirazlı'da planladığımız 16 katlı proje: 2 kat dükkân ve 14 kat konut. A blok "
        "normal katta 6 adet 3+1 daire (net 78–79 m², brüt 91–92 m²).",
        # kat planı artık "Kat planları" bölümünde; galeride yalnız kesit görseli kalır
        "images": _imgs("bagcilar-kirazli", 1),
        "site_photos": _imgs("bagcilar-kirazli-yikim", 3),  # eski binanın yıkımı (Aralık 2025)
        "is_visualization": True,
        "replaces_gallery": True,
        "floor_plans": BAGCILAR_PLANS,
    },
    {
        "slug": "elmas-istanbul-konaklari",
        "title": "Elmas İstanbul Konakları",
        "district": "Büyükçekmece",
        "status": "completed",
        "unit_count": 80,
        "unit_mix": "2+1, 3+1, 4+1, 5+2",
        "block_count": 4,
        "floor_count": 4,
        "parking_floors": 1,
        "started_on": date(2018, 8, 10),
        "delivered_on": date(2020, 4, 15),
        "summary": "Büyükçekmece'de Ağustos 2018'de başlayıp Nisan 2020'de tamamladığımız 80 daireli konut "
        "projemiz: 4 katlı A, B, C1 ve C2 bloklarında 2+1, 3+1, 4+1 ve 5+2 daireler, 1 kat kapalı otopark. "
        "Açık havuz, çocuk havuzu, pilates ve spor alanları, bay ve bayan hamam, sauna ve masaj odaları var.",
        "replaces_summary": [
            ELMAS_OLD_SUMMARY,
            "Büyükçekmece'de 2+1, 3+1 dubleks ve 4+1 dubleks dairelerden oluşan 80 daireli konut "
            "projemiz. A, B, C1 ve C2 bloklarında yatay mimariyi modern çizgilerle buluşturuyor; açık havuz, çocuk "
            "havuzu, pilates ve spor alanları, bay ve bayan hamam, sauna ve masaj odaları sunuyor.",
        ],
        # 21–34: 2018 tarihli görseller (KANCA İNŞAAT klasörü, 2026-12-19)
        "images": _imgs("elmas-ik", 34),
        # gerçek fotoğraflar: bitmiş bina, teslim edilen daire içleri (2020), şantiye aşamaları (2018–2021)
        "real_photos": [
            f"elmas-ik-gercek-{i}.webp" for i in (1, 2, 4, 3, 5, 6, 7, 8, 9, 10, *range(11, 17), *range(18, 30))
        ],
        "cover_photo": "elmas-ik-gercek-kapak.webp",  # gercek-1'in yatay kırpımı
        "floor_plans": ELMAS_PLANS,
        "is_visualization": True,
        "replaces_gallery": True,
    },
    {
        "slug": "istanbul-rezidans-esenyurt",
        "title": "İstanbul Rezidans Esenyurt",
        "district": "Esenyurt",
        "status": "completed",
        "unit_count": 99,
        "unit_mix": "1+1, 2+1",
        "commercial_area": 1400,
        "floors_label": "Zemin + 11",
        "parking_floors": 2,
        "build_years": "2017–2019",
        "summary": "Esenyurt'un merkez caddesi Doğan Araslı Bulvarı üzerinde 2017–2019 yıllarında tamamladığımız "
        "konut projesi (Elysium Evleri): zemin + 11 katta 1+1 ve 2+1 seçenekleriyle 99 daire, 1.400 m² dükkân "
        "alanı, 2 kat kapalı otopark; 24 saat kamera ve güvenlik, lobi hizmeti, 2 asansör, açık otopark.",
        "replaces_summary": [
            "Esenyurt'taki konut projemiz İstanbul Rezidans'ın görsellerini inceleyin; mimari "
            "anlayışımızı ve yaşam alanlarına verdiğimiz değeri yakından görün.",
            "Esenyurt'un merkez caddesi Doğan Araslı Bulvarı üzerinde tamamladığımız konut projesi "
            "(Elysium Evleri): 1+1 ve 2+1 seçenekleriyle 99 bağımsız bölüm ve 4 işyeri; 24 saat kamera ve "
            "güvenlik, lobi hizmeti, 2 asansör, kapalı ve açık otopark.",
        ],
        # 7–11: broşürdeki iç mekân görselleri (lobi, salon, yatak odaları, mutfak), yazısız kırpım
        "images": _imgs("rezidans-esenyurt", 11),
        # gerçek fotoğraflar: bitmiş bina, sonra şantiye aşamaları (kazı, temel, karkas, cephe)
        "real_photos": [f"rezidans-esenyurt-gercek-{i}.webp" for i in (1, 3, 5, 6, 4, 7, 8, 9, 10, 11, 12, 13, 14)],
        "cover_photo": "rezidans-esenyurt-gercek-kapak.webp",  # gercek-1'in yatay kırpımı
        "floor_plans": REZIDANS_PLANS,
        "is_visualization": True,
        "replaces_gallery": True,
    },
    _apt("ecrin-su-evleri", "Ecrin Su Evleri", "Beylikdüzü", None, "ecrin-su-evleri", 2, units=30, years="2014–2015"),
    _apt(
        "bedirhan-apartmani",
        "Bedirhan Apartmanı",
        "Beylikdüzü",
        "Kavaklı",
        "bedirhan-apt",
        1,
        units=12,
        years="2013–2014",
    ),
    _apt("sen-apartmani", "Şen Apartmanı", "Beylikdüzü", None, "sen-apt", 2, units=4, shops=2, years="2013–2014"),
    _apt("irmak-apartmani", "Irmak Apartmanı", "Esenyurt", None, "irmak-apt", 1, units=20, years="2015–2016"),
    _apt("kirac-apartmani", "Kıraç Apartmanı", "Esenyurt", None, "kirac-apt", 1, units=6, shops=2, years="2014–2015"),
    _apt(
        "kanca-apartmani-mehmet-akif-ersoy",
        "Kanca Apartmanı (Mehmet Akif Ersoy)",
        "Esenyurt",
        "Mehmet Akif Ersoy",
        "kanca-apt-mae",
        2,
        units=12,  # Word notunda "Kanca apt 1"; beyaz cepheli bina (ufuk, 2026-12-19)
        years="2014–2015",
    ),
    _apt(
        "erten-apartmani",
        "Erten Apartmanı",
        "Esenyurt",
        "Mehmet Akif Ersoy",
        "erten-apt",
        1,
        units=12,
        years="2015–2016",
    ),
    _apt("yildiz-apartmani", "Yıldız Apartmanı", "Esenyurt", "Yeşilkent", "yildiz-apt", 2, units=20, years="2014–2016"),
    _apt(
        "hasankeyf-apartmani",
        "Hasankeyf Apartmanı",
        "Esenyurt",
        "Mehterçeşme",
        "hasankeyf-apt",
        2,
        units=48,
        years="2009–2012",
    ),
    _apt(
        "kanca-apartmani-mehtercesme",
        "Kanca Apartmanı (Mehterçeşme)",
        "Esenyurt",
        "Mehterçeşme",
        "kanca-apt-mehtercesme",
        2,
        units=18,  # Word notunda "Kanca apt 2" (ufuk, 2026-12-19)
        years="2016–2017",
    ),
    _apt(
        "mehtercesme-cumhuriyet-caddesi-projesi",
        "Cumhuriyet Caddesi Projesi",
        "Esenyurt",
        "Mehterçeşme",
        "cumhuriyet-cad",
        1,
        summary="Esenyurt Mehterçeşme Mahallesi'nde, Cumhuriyet Caddesi üzerinde 2011–2012 yıllarında "
        "tamamladığımız konut projesi: 2 dükkân ve 8 daire.",
        old_summary="Esenyurt Mehterçeşme Mahallesi'nde, Cumhuriyet Caddesi üzerinde tamamladığımız konut projesi.",
        units=8,
        shops=2,
        years="2011–2012",
    ),
    _apt("aktas-apartmani", "Aktaş Apartmanı", "Esenyurt", "Mehterçeşme", "aktas-apt", 1, units=12, years="2014–2015"),
]
