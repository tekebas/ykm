"""Sayfa içeriğinin düz Markdown hâli: /llms-full.txt (yapay zekâ motorları için tam metin) bunu kullanır.

Yalnız ziyaretçinin sayfada GÖRDÜĞÜ içerik yazılır: editörün pasife aldığı bloklar, temsili projeler
ve noindex sayfalar dahil edilmez. Görsel, galeri ve 3D sahne gibi metin dışı bloklar atlanır.
"""

from __future__ import annotations

import re
from html import unescape
from html.parser import HTMLParser

from wagtail.rich_text import expand_db_html

# /llms-full.txt çeviri sayfaları: Markdown'daki sabit etiketler sayfanın dilinde yazılır
LABELS = {
    "en": {
        "süre": "duration",
        "kaynak": "source",
        "adet": "units",
        "kat alanı": "floor area",
        "brüt": "gross",
        "Mekânlar": "Rooms",
        "Kat planları": "Floor plans",
        "Kaynaklar": "Sources",
        "Durum": "Status",
        "İlçe": "District",
        "Teslim modeli": "Delivery model",
        "Daire": "Apartments",
        "Daire tipleri": "Unit types",
        "Dükkân": "Shops",
        "Dükkân alanı": "Retail area",
        "Blok": "Blocks",
        "Kat": "Floors",
        "Kapalı otopark": "Indoor parking",
        "kat": "floors",
        "Yapım yılları": "Construction years",
        "Başlangıç": "Start",
        "Teslim": "Handover",
        "Devam ediyor": "Under construction",
        "Tamamlandı": "Completed",
        "Planlanıyor": "Planned",
        "Kat karşılığı": "Flat-for-land (kat karşılığı)",
        "Anahtar teslim": "Turnkey",
    },
    "ar": {
        "süre": "المدة",
        "kaynak": "المصدر",
        "adet": "وحدة",
        "kat alanı": "مساحة الطابق",
        "brüt": "إجمالي",
        "Mekânlar": "الغرف",
        "Kat planları": "المخططات",
        "Kaynaklar": "المصادر",
        "Durum": "الحالة",
        "İlçe": "المنطقة",
        "Teslim modeli": "نموذج التسليم",
        "Daire": "الشقق",
        "Daire tipleri": "أنواع الشقق",
        "Dükkân": "المحلات",
        "Dükkân alanı": "مساحة المحلات",
        "Blok": "الكتل",
        "Kat": "الطوابق",
        "Kapalı otopark": "موقف مغلق",
        "kat": "طوابق",
        "Yapım yılları": "سنوات البناء",
        "Başlangıç": "البدء",
        "Teslim": "التسليم",
        "Devam ediyor": "قيد الإنشاء",
        "Tamamlandı": "مكتمل",
        "Planlanıyor": "مخطط",
        "Kat karşılığı": "مقابل الأرض (قات قارشيلغي)",
        "Anahtar teslim": "تسليم مفتاح",
    },
}


def _t(text: str, lang: str = "tr") -> str:
    return LABELS.get(lang, {}).get(text, text)


class _HtmlToMarkdown(HTMLParser):
    """Wagtail zengin metninin (h2/h3, p, ul/ol, b/i, a) küçük bir alt kümesini Markdown'a çevirir."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out: list[str] = []
        self._href: list[str | None] = []
        self._lists: list[list] = []  # [tip, sayaç]

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("h2", "h3", "h4"):
            self.out.append("\n\n" + "#" * (int(tag[1]) + 1) + " ")
        elif tag == "p":
            self.out.append("\n\n")
        elif tag == "br":
            self.out.append("\n")
        elif tag in ("ul", "ol"):
            self._lists.append([tag, 0])
            self.out.append("\n")
        elif tag == "li":
            kind = self._lists[-1] if self._lists else ["ul", 0]
            kind[1] += 1
            self.out.append("\n" + ("  " * (len(self._lists) - 1)) + (f"{kind[1]}. " if kind[0] == "ol" else "- "))
        elif tag in ("b", "strong"):
            self.out.append("**")
        elif tag in ("i", "em"):
            self.out.append("*")
        elif tag == "a":
            self._href.append(a.get("href"))
            self.out.append("[")

    def handle_endtag(self, tag):
        if tag in ("b", "strong"):
            self.out.append("**")
        elif tag in ("i", "em"):
            self.out.append("*")
        elif tag == "a":
            href = self._href.pop() if self._href else None
            self.out.append(f"]({href})" if href else "]")
        elif tag in ("ul", "ol") and self._lists:
            self._lists.pop()
            self.out.append("\n")

    def handle_data(self, data):
        self.out.append(re.sub(r"\s+", " ", data))

    def text(self) -> str:
        s = "".join(self.out)
        s = re.sub(r"[ \t]+\n", "\n", s)
        s = re.sub(r"\n{3,}", "\n\n", s)
        return s.strip()


def html_to_markdown(html: str) -> str:
    if not html:
        return ""
    p = _HtmlToMarkdown()
    p.feed(expand_db_html(html))
    p.close()
    return unescape(p.text())


def _rich(value) -> str:
    """RichText nesnesi ya da ham HTML dizesi."""
    source = getattr(value, "source", value)
    return html_to_markdown(str(source or ""))


def _active(block) -> bool:
    v = block.value
    return not (hasattr(v, "get") and v.get("is_active") is False)


def _heading(text: str | None, level: int = 2) -> str:
    # Başlıktaki `*vurgu*` işareti yalnız görsel (frontend italik yapar); düz metinde düşer.
    text = (text or "").replace("*", "").strip()
    return f"{'#' * level} {text}" if text else ""


def blocks_to_markdown(stream, level: int = 2, lang: str = "tr") -> str:
    """StreamField → Markdown. `level`: blok başlıklarının Markdown seviyesi (sayfa başlığı #)."""
    parts: list[str] = []
    for block in stream or []:
        if not _active(block):
            continue
        t, v = block.block_type, block.value
        if t == "hero":
            parts += [_heading(v.get("heading"), level), v.get("subheading") or ""]
            parts.append("\n".join(f"- {h}" for h in (v.get("highlights") or []) if isinstance(h, str)))
        elif t == "rich_text":
            parts += [_heading(v.get("heading"), level), _rich(v.get("body"))]
        elif t == "services":
            parts += [_heading(v.get("heading"), level), v.get("intro") or ""]
            parts.append("\n".join(f"- **{i['title']}**: {i['description']}" for i in v.get("items") or []))
        elif t == "process_steps":
            parts += [_heading(v.get("heading"), level), v.get("intro") or ""]
            steps = []
            for n, s in enumerate(v.get("steps") or [], 1):
                dur = f" ({_t('süre', lang)}: {s['duration']})" if s.get("duration") else ""
                steps.append(f"{n}. **{s['title']}**{dur}: {s['description']}")
            parts.append("\n".join(steps))
        elif t == "faq":
            parts.append(_heading(v.get("heading"), level))
            for item in v.get("items") or []:
                parts += [_heading(item["question"], level + 1), _rich(item.get("answer"))]
        elif t == "stats":
            # Rakamlar yalnız kaynak notuyla birlikte yazılır (doğrulanamayan rakam yayılmasın)
            parts.append(_heading(v.get("heading"), level))
            stats = []
            for i in v.get("items") or []:
                note = f" ({_t('kaynak', lang)}: {i['source_note']})" if i.get("source_note") else ""
                stats.append(f"- {i['label']}: {i['value']}{note}")
            parts.append("\n".join(stats))
        elif t == "cta_banner":
            parts += [_heading(v.get("heading"), level), v.get("text") or ""]
        # gallery, featured_projects, testimonial, documents: metin değeri yok ya da başka sayfada
    return "\n\n".join(p for p in parts if p and p.strip())


def _m2(value) -> str:
    return f"{value:.2f}".rstrip("0").rstrip(".").replace(".", ",") + " m²"


def _plans(project, lang: str = "tr") -> str:
    """Kat planları: daire tipi, adet, net/brüt alan ve mekân alanları (yapay zekâ yanıtlarında alıntılanabilsin)."""
    lines = []
    for b in project.floor_plans:
        v = b.value
        facts = [
            v["unit_type"],
            f"{v['count']} {_t('adet', lang)}" if v["count"] else "",
            f"net {_m2(v['net_area'])}" if v["net_area"] else "",
            f"{_t('kat alanı' if v['kind'] == 'floor' else 'brüt', lang)} {_m2(v['gross_area'])}"
            if v["gross_area"]
            else "",
        ]
        head = f"### {v['title']}"
        rooms = ", ".join(f"{r['name']} {_m2(r['area'])}" for r in v["rooms"] if r["name"] and r["area"])
        lines += [
            head,
            " · ".join(f for f in facts if f),
            f"{_t('Mekânlar', lang)}: {rooms}." if rooms else "",
            v["note"],
        ]
    body = "\n\n".join(s for s in lines if s)
    return f"## {_t('Kat planları', lang)}\n\n{body}" if body else ""


def page_markdown(page, lang: str = "tr") -> str:
    """Sayfanın gövdesi (başlık hariç) Markdown olarak. Tip başına alanlar."""
    from .models import (
        DistrictGuidePage,
        DistrictIndexPage,
        FlexPage,
        HomePage,
        LegalPage,
        NeighbourhoodGuidePage,
        ProjectIndexPage,
        ProjectPage,
    )

    p = page.specific
    out: list[str] = []
    if isinstance(p, HomePage):
        out.append(blocks_to_markdown(p.body, lang=lang))
    elif isinstance(p, FlexPage | DistrictIndexPage):
        out += [p.intro, blocks_to_markdown(p.body, lang=lang)]
    elif isinstance(p, DistrictGuidePage):
        out += [p.answer_summary, blocks_to_markdown(p.body, lang=lang), blocks_to_markdown(p.faq, lang=lang)]
        if p.sources:
            out += [f"## {_t('Kaynaklar', lang)}", html_to_markdown(p.sources)]
    elif isinstance(p, NeighbourhoodGuidePage):
        out += [p.answer_summary, blocks_to_markdown(p.body, lang=lang)]
    elif isinstance(p, LegalPage):
        out += [p.intro, html_to_markdown(p.body)]
    elif isinstance(p, ProjectIndexPage):
        out.append(html_to_markdown(p.intro))
    elif isinstance(p, ProjectPage):
        facts = [
            (_t("Durum", lang), _t(p.get_status_display(), lang)),
            (_t("İlçe", lang), p.district.name if p.district else ""),
            (_t("Teslim modeli", lang), _t(p.get_delivery_type_display(), lang) if p.delivery_type else ""),
            (_t("Daire", lang), str(p.unit_count) if p.unit_count else ""),
            (_t("Daire tipleri", lang), p.unit_mix),
            (_t("Dükkân", lang), str(p.shop_count) if p.shop_count else ""),
            (_t("Dükkân alanı", lang), f"{p.commercial_area} m²" if p.commercial_area else ""),
            (_t("Blok", lang), str(p.block_count) if p.block_count else ""),
            (_t("Kat", lang), p.floors_label or (str(p.floor_count) if p.floor_count else "")),
            (_t("Kapalı otopark", lang), f"{p.parking_floors} {_t('kat', lang)}" if p.parking_floors else ""),
            (_t("Yapım yılları", lang), p.build_years),
            (_t("Başlangıç", lang), p.started_on.strftime("%m/%Y") if p.started_on else ""),
            (_t("Teslim", lang), p.delivered_on.strftime("%m/%Y") if p.delivered_on else ""),
        ]
        out += [
            p.summary,
            "\n".join(f"- {k}: {v}" for k, v in facts if v),
            blocks_to_markdown(p.body, lang=lang),
            _plans(p, lang),
        ]
    return "\n\n".join(s.strip() for s in out if s and s.strip())
