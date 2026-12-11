"""Ön teklif PDF'i (ReportLab). Türkçe karakterler için DejaVu (Docker imajında fonts-dejavu-core)."""

from __future__ import annotations

import io
import os
from decimal import Decimal
from functools import lru_cache
from xml.sax.saxutils import escape

from django.utils import timezone
from reportlab.lib import colors
from reportlab.lib.enums import TA_RIGHT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

FONT_DIRS = [
    os.environ.get("PDF_FONT_DIR", ""),
    "/usr/share/fonts/truetype/dejavu",
    "/usr/share/fonts/dejavu",
    "/usr/share/fonts/TTF",
]
INK = colors.HexColor("#1f1b16")
BRONZE = colors.HexColor("#8a6a3d")
STONE = colors.HexColor("#efe9df")
MUTED = colors.HexColor("#6b6358")


@lru_cache(maxsize=1)
def _fonts() -> tuple[str, str]:
    for d in FONT_DIRS:
        if d and os.path.exists(os.path.join(d, "DejaVuSans.ttf")):
            pdfmetrics.registerFont(TTFont("YKMSans", os.path.join(d, "DejaVuSans.ttf")))
            bold = os.path.join(d, "DejaVuSans-Bold.ttf")
            pdfmetrics.registerFont(
                TTFont("YKMSans-Bold", bold if os.path.exists(bold) else os.path.join(d, "DejaVuSans.ttf"))
            )
            return "YKMSans", "YKMSans-Bold"
    return "Helvetica", "Helvetica-Bold"  # Türkçe karakterler eksik çıkar: imaja fonts-dejavu-core kurun


def tl(value: Decimal | None) -> str:
    if value is None:
        return "—"
    s = f"{value:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    if s.endswith(",00"):
        s = s[:-3]
    return f"{s} TL"


def num(value, suffix="") -> str:
    if value is None:
        return "—"
    v = Decimal(value).normalize()
    s = f"{v:,f}".replace(",", "X").replace(".", ",").replace("X", ".")
    return f"{s}{suffix}"


def key_terms(pq) -> list[tuple[str, str]]:
    """Müşteriye gösterilen ana şartlar (PDF ve web sayfası aynı listeyi kullanır)."""
    rows = []
    if pq.existing_area_m2 is not None:
        rows.append(("Mevcut toplam brüt alan (tahmini)", num(pq.existing_area_m2, " m²")))
    if pq.projected_area_m2 is not None:
        rows.append(("Yeni toplam brüt alan (tahmini)", num(pq.projected_area_m2, " m²")))
    if pq.owner_share_percent is not None:
        rows.append(("Maliklere kalan pay", "%" + num(pq.owner_share_percent)))
    if pq.owner_area_per_unit_m2 is not None:
        rows.append(("Malik başına yeni alan (ortalama, brüt)", num(pq.owner_area_per_unit_m2, " m²")))
    if pq.construction_months:
        rows.append(("Tahmini yapım süresi", f"{pq.construction_months} ay"))
    if pq.rent_support_monthly is not None:
        months = f" × {pq.rent_support_months} ay" if pq.rent_support_months else ""
        rows.append(("Kira desteği", f"{tl(pq.rent_support_monthly)} / ay{months}"))
    return rows


def render_prequote_pdf(pq) -> bytes:
    from apps.core.models import OrganizationSettings

    from .models import PreQuoteSettings

    regular, bold = _fonts()
    org = OrganizationSettings.load()
    qr = pq.request
    disclaimer = pq.disclaimer or PreQuoteSettings.load().disclaimer

    base = ParagraphStyle("b", fontName=regular, fontSize=9.5, leading=13.5, textColor=INK)
    small = ParagraphStyle("s", parent=base, fontSize=8, leading=11, textColor=MUTED)
    h1 = ParagraphStyle("h1", parent=base, fontName=bold, fontSize=20, leading=24)
    h2 = ParagraphStyle("h2", parent=base, fontName=bold, fontSize=11, leading=15, textColor=BRONZE, spaceBefore=10)
    right = ParagraphStyle("r", parent=base, alignment=TA_RIGHT)

    def p(text, style=base):
        return Paragraph(escape(str(text)).replace("\n", "<br/>"), style)

    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=16 * mm,
        bottomMargin=18 * mm,
        title=f"Ön teklif {pq.number}",
        author=org.legal_name,
    )
    story = []
    brand = getattr(org, "brand_name", "") or "Kanca İnşaat"
    title = Paragraph(f"<b>ÖN TEKLİF</b><br/>{escape(pq.number)}", right)
    head = Table(
        [[p(brand, ParagraphStyle("brand", parent=h1, textColor=BRONZE)), title]],
        colWidths=[100 * mm, 74 * mm],
    )
    head.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "BOTTOM"), ("LINEBELOW", (0, 0), (-1, 0), 0.8, BRONZE)]))
    story += [head, Spacer(1, 6 * mm)]

    sent = pq.sent_at or timezone.now()
    location = qr.district.name + (f" / {qr.neighbourhood.name}" if qr.neighbourhood_id else "") + ", İstanbul"
    meta = [
        ["Sayın", qr.full_name, "Tarih", f"{timezone.localtime(sent):%d.%m.%Y}"],
        ["Konum", location, "Geçerlilik", f"{pq.valid_until:%d.%m.%Y}"],
        ["Teklif türü", pq.get_kind_display(), "Talep no", qr.public_ref],
    ]
    t = Table(
        [[p(a, small), p(b), p(c_, small), p(d)] for a, b, c_, d in meta],
        colWidths=[22 * mm, 82 * mm, 22 * mm, 48 * mm],
    )
    t.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("BOTTOMPADDING", (0, 0), (-1, -1), 3)]))
    story += [t]

    if pq.summary.strip():
        story += [p("Özet", h2), p(pq.summary)]

    terms = key_terms(pq)
    if terms:
        story.append(p("Ana şartlar", h2))
        tt = Table([[p(k), p(v, right)] for k, v in terms], colWidths=[110 * mm, 64 * mm])
        tt.setStyle(TableStyle([("LINEBELOW", (0, 0), (-1, -1), 0.3, STONE), ("VALIGN", (0, 0), (-1, -1), "MIDDLE")]))
        story.append(tt)

    lines = list(pq.lines.all())
    if lines:
        story.append(p("Kalemler", h2))
        rows = [[p("Kalem", small), p("Miktar", small), p("Birim fiyat", small), p("Tutar", small)]]
        for ln in lines:
            label = f"<b>{escape(ln.label)}</b>" + (
                f"<br/><font size=8 color='#6b6358'>{escape(ln.detail)}</font>" if ln.detail else ""
            )
            qty = f"{num(ln.quantity)} {ln.unit}".strip() if ln.quantity is not None else (ln.unit or "")
            rows.append(
                [
                    Paragraph(label, base),
                    p(qty, right),
                    p(tl(ln.unit_price) if ln.unit_price is not None else "", right),
                    p(tl(ln.amount) if ln.amount is not None else "", right),
                ]
            )
        total = pq.total
        if total is not None:
            vat = "KDV dahil" if pq.prices_include_vat else "KDV hariç"
            rows.append(
                [
                    Paragraph(f"<b>Toplam</b> <font size=8 color='#6b6358'>({vat})</font>", base),
                    "",
                    "",
                    Paragraph(f"<b>{tl(total)}</b>", right),
                ]
            )
        lt = Table(rows, colWidths=[86 * mm, 26 * mm, 31 * mm, 31 * mm], repeatRows=1)
        style = [
            ("LINEBELOW", (0, 0), (-1, 0), 0.6, BRONZE),
            ("LINEBELOW", (0, 1), (-1, -1), 0.3, STONE),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ]
        if total is not None:
            style.append(("BACKGROUND", (0, -1), (-1, -1), STONE))
        lt.setStyle(TableStyle(style))
        story.append(lt)

    if pq.assumptions.strip():
        story.append(p("Varsayımlar ve kapsam", h2))
        for line in pq.assumptions.splitlines():
            if line.strip():
                story.append(p(f"• {line.strip()}"))

    general = PreQuoteSettings.load()
    if general.support_program_note:
        story += [p("Devlet destekleri", h2), p(general.support_program_note)]

    story += [Spacer(1, 6 * mm), p(disclaimer, small)]
    contact = " · ".join(x for x in [org.legal_name, getattr(org, "phone", ""), getattr(org, "email", "")] if x)
    story += [Spacer(1, 3 * mm), p(contact, small)]

    doc.build(story)
    return buf.getvalue()
