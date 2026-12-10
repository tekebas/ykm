"""Ön teklif TASLAĞI için kaba hesap.

Kodda hiçbir rakam yoktur: tüm değerler paneldeki "Ön teklif parametreleri" (genel) ve "İlçe parametreleri"
ekranlarından gelir. Eksik parametre varsa ilgili kalem hesaplanmaz, `missing` listesinde görünür.
Sonuç ekibin düzelteceği bir başlangıçtır; müşteriye "tahmini, bağlayıcı değildir" uyarısıyla gider.

Yöntem (sektördeki yaygın ön hesap):
  mevcut alan   = bağımsız bölüm × ortalama brüt daire alanı
  yeni alan     = mevcut alan × (1 + alan artışı %)
  yapım maliyeti= yeni alan × birim maliyet × (1 + ek giderler %)
  kat karşılığı : malik payı = yeni alan × maliklere kalan pay %; malik başına = malik payı / bağımsız bölüm
  anahtar teslim: daire başı maliyet = yapım maliyeti / bağımsız bölüm; devlet hibe+kredisi bilgi satırı
"""

from __future__ import annotations

from dataclasses import dataclass, field
from decimal import ROUND_HALF_UP, Decimal

from . import choices as c

D0 = Decimal("0")
D100 = Decimal("100")


def _round(value: Decimal, step: str) -> Decimal:
    q = Decimal(step)
    return (value / q).quantize(Decimal("1"), rounding=ROUND_HALF_UP) * q


@dataclass
class Param:
    value: Decimal | int | None
    source: str  # "ilçe" | "genel" | "başvuru" | ""


@dataclass
class LineDraft:
    label: str
    detail: str = ""
    quantity: Decimal | None = None
    unit: str = ""
    unit_price: Decimal | None = None


@dataclass
class Estimate:
    kind: str
    params: dict[str, Param] = field(default_factory=dict)
    missing: list[str] = field(default_factory=list)
    existing_area: Decimal | None = None
    projected_area: Decimal | None = None
    build_cost: Decimal | None = None
    owner_share_percent: Decimal | None = None
    owner_area_per_unit: Decimal | None = None
    lines: list[LineDraft] = field(default_factory=list)
    assumptions: list[str] = field(default_factory=list)

    def snapshot(self) -> dict:
        def s(v):
            return str(v) if isinstance(v, Decimal) else v

        return {
            "kind": self.kind,
            "params": {k: {"value": s(p.value), "source": p.source} for k, p in self.params.items()},
            "missing": self.missing,
            "existing_area_m2": s(self.existing_area),
            "projected_area_m2": s(self.projected_area),
            "build_cost": s(self.build_cost),
            "owner_share_percent": s(self.owner_share_percent),
            "owner_area_per_unit_m2": s(self.owner_area_per_unit),
        }


def _pick(name: str, district_param, general, label: str, est: Estimate, required: bool = True) -> Decimal | None:
    dv = getattr(district_param, name, None) if district_param else None
    if dv is not None:
        est.params[name] = Param(dv, "ilçe")
        return Decimal(dv)
    gv = getattr(general, name, None)
    if gv is not None:
        est.params[name] = Param(gv, "genel")
        return Decimal(gv)
    est.params[name] = Param(None, "")
    if required:
        est.missing.append(label)
    return None


def build_estimate(qr, general, district_param=None) -> Estimate:
    """`general`: PreQuoteSettings, `district_param`: DistrictQuoteParameter | None."""
    kind = qr.primary_type
    est = Estimate(kind=kind)
    T = c.RequestType

    if kind not in {T.KAT_KARSILIGI, T.ANAHTAR_TESLIM, T.EMIN_DEGIL}:
        # Riskli yapı tespiti ve danışmanlık: fiyat kalemleri ekip tarafından girilir.
        est.lines.append(LineDraft(label=c.RequestType(kind).label, detail="Kapsam ve bedel ekip tarafından girilecek"))
        return est

    units = qr.unit_count
    if units:
        est.params["unit_count"] = Param(units, "başvuru")
    else:
        est.missing.append("Bağımsız bölüm sayısı (başvuruda yok)")

    if qr.avg_unit_area_m2:
        area_per_unit = Decimal(qr.avg_unit_area_m2)
        est.params["avg_gross_area_per_unit"] = Param(qr.avg_unit_area_m2, "ekip")
    else:
        area_per_unit = _pick("avg_gross_area_per_unit", None, general, "Varsayılan daire büyüklüğü", est)

    gain = _pick("area_gain_percent", district_param, general, "İnşaat alanı artışı (%)", est)
    cost_m2 = _pick("construction_cost_per_m2", district_param, general, "İnşaat birim maliyeti", est)
    soft = _pick("soft_cost_percent", None, general, "Ek giderler (%)", est, required=False) or D0

    if units and area_per_unit:
        est.existing_area = _round(units * area_per_unit, "1")
        if gain is not None:
            est.projected_area = _round(est.existing_area * (1 + gain / D100), "1")
    if est.projected_area is not None and cost_m2 is not None:
        est.build_cost = _round(est.projected_area * cost_m2 * (1 + soft / D100), "1000")

    if est.existing_area is not None:
        src = "bildirilen ortalama daire alanı" if qr.avg_unit_area_m2 else "varsayılan daire alanı"
        est.assumptions.append(f"Mevcut toplam brüt alan, bağımsız bölüm sayısı × {src} ile tahmin edilmiştir.")
    if gain is not None:
        est.assumptions.append(
            "Yeni projede toplam inşaat alanının mevcut alana göre yaklaşık "
            f"%{gain.normalize():f} artacağı varsayılmıştır; kesin alan imar durumu ve onaylı projeyle belirlenir."
        )

    if kind in {T.KAT_KARSILIGI, T.EMIN_DEGIL}:
        share = _pick("owner_share_percent", district_param, general, "Maliklere kalan pay (%)", est)
        est.owner_share_percent = share
        if share is not None and est.projected_area is not None:
            owner_total = est.projected_area * share / D100
            if units:
                est.owner_area_per_unit = _round(owner_total / units, "0.5")
            est.lines.append(
                LineDraft(
                    label="Maliklere kalan toplam alan",
                    detail=f"Yeni toplam alanın %{share.normalize():f}'i (tahmini)",
                    quantity=_round(owner_total, "1"),
                    unit="m²",
                )
            )
        est.lines.append(
            LineDraft(
                label="Yapım, proje, ruhsat ve yıkım giderleri",
                detail="Kat karşılığı modelde firmaya aittir (müşteriden bedel alınmaz)",
            )
        )
    else:  # anahtar teslim
        if est.build_cost is not None and units:
            per_unit = _round(est.build_cost / units, "1000")
            est.lines.append(
                LineDraft(
                    label="Yapım bedeli (daire başı, tahmini)",
                    detail=f"Yeni alan × birim maliyet{' + ek giderler' if soft else ''}",
                    quantity=Decimal(units),
                    unit="daire",
                    unit_price=per_unit,
                )
            )
        grant = _pick("grant_per_unit", None, general, "", est, required=False)
        loan = _pick("loan_per_unit", None, general, "", est, required=False)
        if grant is not None or loan is not None:
            parts = []
            if grant is not None:
                parts.append(f"hibe {grant:,.0f} TL".replace(",", "."))
            if loan is not None:
                parts.append(f"kredi {loan:,.0f} TL".replace(",", "."))
            est.lines.append(
                LineDraft(
                    label="Devlet desteği (konut başı, şartlara bağlı)",
                    detail=", ".join(parts) + " — toplam bedelden düşülmemiştir",
                )
            )

    months = _pick("construction_months", None, general, "", est, required=False)
    if months is not None:
        est.params["construction_months"] = Param(int(months), "genel")
    return est
