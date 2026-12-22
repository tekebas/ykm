"""12/2026 kapsamlı revizyonun CANLI içeriğe uygulanması (idempotent, blok düzeyinde).

python manage.py apply_site_revision

Kod tarafındaki değişiklikler (lacivert tema, K KANCA logosu, bilgi deposu sayfaları) deploy ile gelir;
bu komut yalnız panelde saklanan içeriği günceller:
- Kurum bilgileri: kuruluş yılı 1992; e-posta boşsa info@kancainsaat.com.tr.
- Hakkımızda: en üste "Tarihçemiz" bölümü; "Biz kimiz?" girişindeki eski "vinç kancası" anlatımı düzeltilir;
  giriş/SEO açıklaması hâlâ eski seed metniyse yenilenir.
- Kentsel Dönüşüm: hesaplama bölümünün girişindeki kat karşılığı payı ifadesi kalkar (araç siteden kaldırıldı).
- Vitrin (2026-12-18, ufuk): Elmas İstanbul Konakları proje listesinde ve ana sayfa vitrinlerinde 1. sıraya alınır;
  kapağı hâlâ ilk aktarımdaki kuşbakışı görselse havuzlu avlu görseliyle değişir.
- Adres (2026-12-19, ufuk): ofis Esenyurt'a taşındı. Kurum adresi hâlâ Bahçelievler ise yenisiyle değişir;
  hukuki metinlerdeki eski adres ve İletişim sayfasındaki "Ofisimiz İstanbul Bahçelievler'dedir" cümlesi güncellenir.
- Hakkımızda tarihçesi: şirketi Yusuf Kanca ile Mehmet Yıldız yürütür (2026-12-19, ufuk); yalnız eski cümle duruyorsa.
- Elmas İstanbul Konakları'nın durumu boşsa "tamamlandı" yapılır (2026-12-19, ufuk).
- Devlet destekleri (2026-12-22, ufuk): İBB inşaat desteği bölümü; "meclis kararı bekleniyor" cümleleri, özet ve
  kaynaklar güncellenir (yalnız eski cümleler yerinde değişir, sayfanın kalan metnine dokunulmaz).
- Hukuki metinler (2026-12-22, ufuk): KVKK, gizlilik ve çerez metinlerine imar durumu sorgusu; KVKK sayfasının
  yayını yeni bir metin sürümü açar. Metin 12/2026 öncesi şablondan farklıysa dokunulmaz, uyarı yazılır.
- Devlet destekleri: "3 milyon TL" bölümü, Bakanlık kılavuzundaki ayrıntılı kredi koşullarıyla değişir.

Editörün panelden değiştirdiği metne dokunulmaz: her adım yalnız eski seed metnini tanırsa yazar.
"""

import re

from django.core.management.base import BaseCommand
from django.db import transaction
from wagtail.images import get_image_model

from apps.core.i18n import default_locale_id
from apps.core.models import OrganizationSettings
from apps.pages.content import core_pages, support
from apps.pages.content.legal import LEGAL_PAGES
from apps.pages.i18n_sync import segment_id
from apps.pages.management.commands.add_calculators_block import BLOCK as CALC_BLOCK
from apps.pages.management.commands.seed_core_pages import org_context, render
from apps.pages.models import FlexPage, HomePage, LegalPage, ProjectPage

FOUNDING_YEAR = 1992
EMAIL = "info@kancainsaat.com.tr"
OLD_DISTRICT = "Bahçelievler"
NEW_ADDRESS = {"street_address": "Mehterçeşme Mahallesi Ufuk Caddesi 1972. Sokak No: 3", "district": "Esenyurt"}
OLD_OFFICE_MARK = "Ofisimiz İstanbul Bahçelievler'dedir"
NEW_OFFICE_MARK = "Ofisimiz İstanbul Esenyurt'tadır"
OLD_CALC_MARK = "kat karşılığında size kalacak payı"
OLD_LOAN_MARK = "ayrıntılı yer almıyor"  # eski 3 milyon TL bölümünün son cümlesi
OLD_SUMMARY_LI = "<li><b>Yeni destek paketi (Nisan 2026):</b>"
# İBB desteği: 22.12.2026 öncesi metnin değişen parçası (support.IBB_RENT_NEW yerine geçer)
OLD_IBB_RENT = (
    "Bu durumda İstanbul'da malikin eline geçen toplam kira desteği aylık 16.000 TL'ye çıkar. İBB ayrıca çözüm "
    "üretilemeyen riskli yapılar için 1.300.000 TL'ye kadar inşaat desteği duyurdu. Desteklerin İBB Meclisi'nden "
    "Aralık 2026 veya Ocak 2027'de geçmesi bekleniyor; başvuru koşulları karar yayımlandığında netleşecek.</p>"
)
IBB_SUMMARY_BEFORE = "<li><b>Yarısı Bizden:</b>"
LEAD_PROJECT = "elmas-istanbul-konaklari"
LEAD_COVER_OLD = "elmas-ik-1"  # dosya adı parçası: kuşbakışı ilk kapak
LEAD_COVER_NEW = "elmas-ik-4"  # havuzlu avlu
# İmar sorgusu eklenmeden önceki hukuki metin şablonlarının kimliği (yer tutucular geri konarak hesaplanır)
OLD_LEGAL_TEMPLATES = {"aydinlatma": "c7d30d095cc2", "cerez": "c04e272d464d", "gizlilik": "2649a353dffb"}
LEGAL_REVIEW_NOTE = "12/2026: imar durumu sorgusu eklendi, eskimiş cümleler düzeltildi. Hukukçu kontrolü bekliyor."
OLD_ABOUT_INTRO_MARK = "projelerini planlama, açık iş kapsamı ve uygulama koordinasyonuyla yürütür."


def _raw(page):
    """StreamField → [(tip, dict)] (yeniden atanabilir biçim)."""
    return [(b.block_type, b.value) for b in page.body]


def _body_html(value):
    body = value.get("body")
    return getattr(body, "source", None) or str(body or "")


class Command(BaseCommand):
    help = "12/2026 revizyonunun içerik değişikliklerini canlı sayfalara uygular."

    @transaction.atomic
    def handle(self, *args, **opts):
        done = [
            m
            for m in (
                self._organization(),
                self._address(),
                self._about(),
                self._calculators(),
                self._support(),
                self._ibb_support(),
                self._legal(),
                self._showcase(),
            )
            if m
        ]
        for m in done:
            self.stdout.write(f"- {m}")
        self.stdout.write(self.style.SUCCESS(f"Revizyon içeriği hazır ({len(done)} değişiklik)."))

    def _publish(self, page):
        rev = page.save_revision()
        if page.live:
            rev.publish()

    def _organization(self):
        org = OrganizationSettings.load()
        fields = []
        if org.founding_year != FOUNDING_YEAR:
            org.founding_year = FOUNDING_YEAR
            fields.append("founding_year")
        if not org.email:
            org.email = EMAIL
            fields.append("email")
        if not fields:
            return None
        org.save()
        return f"Kurum bilgileri: {', '.join(fields)}"

    def _address(self):
        """Ofis adresi Esenyurt: kurum bilgileri, hukuki metinler ve İletişim sayfasındaki ofis cümlesi."""
        org = OrganizationSettings.load()
        notes = []
        if org.district == OLD_DISTRICT:
            old = org_context(org)["{org_address}"]
            for field, value in NEW_ADDRESS.items():
                setattr(org, field, value)
            org.postal_code = ""
            org.latitude = org.longitude = None
            org.save()
            notes.append("kurum adresi")
            new = org_context(org)["{org_address}"]
            for page in LegalPage.objects.filter(locale_id=default_locale_id()).all():
                if old != "—" and old in page.body:
                    page.body = page.body.replace(old, new)
                    self._publish(page)
                    notes.append(f"hukuki metin ({page.slug})")
        page = FlexPage.objects.filter(locale_id=default_locale_id()).filter(slug="iletisim").first()
        if page is not None:
            blocks = _raw(page)
            hit = False
            for i, (t, v) in enumerate(blocks):
                if t == "rich_text" and OLD_OFFICE_MARK in _body_html(v):
                    blocks[i] = (t, {**dict(v), "body": _body_html(v).replace(OLD_OFFICE_MARK, NEW_OFFICE_MARK)})
                    hit = True
            if hit:
                page.body = blocks
                self._publish(page)
                notes.append("İletişim metni")
        return f"Adres Esenyurt: {', '.join(notes)}" if notes else None

    def _about(self):
        page = FlexPage.objects.filter(locale_id=default_locale_id()).filter(slug="hakkimizda").first()
        if page is None:
            return None
        blocks = _raw(page)
        notes = []
        if not any(v.get("anchor") == "tarihce" for t, v in blocks if t == "rich_text"):
            blocks.insert(
                0,
                (
                    "rich_text",
                    {
                        "is_active": True,
                        "anchor": "tarihce",
                        "heading": core_pages.HISTORY_HEADING,
                        "body": core_pages.HISTORY_HTML,
                    },
                ),
            )
            notes.append("Tarihçemiz eklendi")
        for i, (t, v) in enumerate(blocks):
            if t == "rich_text" and v.get("anchor") == "tarihce" and core_pages.HISTORY_LEADER_OLD in _body_html(v):
                html = _body_html(v).replace(core_pages.HISTORY_LEADER_OLD, core_pages.HISTORY_LEADER_NEW)
                blocks[i] = (t, {**dict(v), "body": html})
                notes.append("Tarihçe: Yusuf Kanca ile Mehmet Yıldız")
        for i, (t, v) in enumerate(blocks):
            if t == "rich_text" and core_pages.ABOUT_WHO_OLD_MARK in _body_html(v):
                blocks[i] = (t, {**dict(v), "body": core_pages.ABOUT_WHO_HTML})
                notes.append("Biz kimiz? düzeltildi")
        if OLD_ABOUT_INTRO_MARK in (page.intro or ""):
            page.intro = (
                "1992'den beri İstanbul'da konut üreten bir aile şirketiyiz. Kentsel dönüşüm, inşaat ve taahhüt "
                "işlerini açık iş kapsamı ve yazılı takvimle yürütüyoruz."
            )
            page.search_description = core_pages.ABOUT["search_description"]
            notes.append("giriş yenilendi")
        if not notes:
            return None
        page.body = blocks
        self._publish(page)
        return f"Hakkımızda: {', '.join(notes)}"

    def _calculators(self):
        page = FlexPage.objects.filter(locale_id=default_locale_id()).filter(slug="kentsel-donusum").first()
        if page is None:
            return None
        blocks = _raw(page)
        hit = False
        for i, (t, v) in enumerate(blocks):
            if t == "calculators" and OLD_CALC_MARK in (v.get("intro") or ""):
                blocks[i] = (t, {**dict(v), "intro": CALC_BLOCK[1]["intro"]})
                hit = True
        if not hit:
            return None
        page.body = blocks
        self._publish(page)
        return "Kentsel Dönüşüm: hesaplama girişinden kat karşılığı payı kaldırıldı"

    def _support(self):
        page = FlexPage.objects.filter(locale_id=default_locale_id()).filter(slug="devlet-destekleri").first()
        if page is None:
            return None
        blocks = _raw(page)
        notes = []
        for i, (t, v) in enumerate(blocks):
            if t != "rich_text":
                continue
            html = _body_html(v)
            if v.get("anchor") == "yeni-paket" and OLD_LOAN_MARK in html:
                blocks[i] = (t, {**dict(v), "heading": support.WB_LOAN_HEADING, "body": support.WB_LOAN_HTML})
                notes.append("3 milyon TL kredi koşulları")
            elif OLD_SUMMARY_LI in html:
                new = next(
                    _body_html(nv) for nt, nv in support.SUPPORT["body"] if nt == "rich_text" and nv["anchor"] == "ozet"
                )
                blocks[i] = (t, {**dict(v), "body": new})
                notes.append("özet")
            elif v.get("anchor") == "kaynaklar" and "Uygulama Kılavuzu" not in html:
                new = next(
                    _body_html(nv)
                    for nt, nv in support.SUPPORT["body"]
                    if nt == "rich_text" and nv["anchor"] == "kaynaklar"
                )
                blocks[i] = (t, {**dict(v), "body": new})
                notes.append("kaynaklar")
        if not notes:
            return None
        page.body = blocks
        self._publish(page)
        return f"Devlet destekleri: {', '.join(notes)}"

    def _ibb_support(self):
        page = FlexPage.objects.filter(locale_id=default_locale_id()).filter(slug="devlet-destekleri").first()
        if page is None:
            return None
        blocks, notes = [], []
        has_section = any(t == "rich_text" and v.get("anchor") == "ibb-insaat-destegi" for t, v in _raw(page))
        for t, v in _raw(page):
            html = _body_html(v) if t == "rich_text" else ""
            anchor = v.get("anchor") if t == "rich_text" else None
            new = html
            if anchor == "ozet" and support.IBB_SUMMARY_LI not in html:
                new = html.replace(IBB_SUMMARY_BEFORE, support.IBB_SUMMARY_LI + IBB_SUMMARY_BEFORE, 1)
            elif anchor == "kira-yardimi":
                new = html.replace(OLD_IBB_RENT, support.IBB_RENT_NEW, 1)
            elif anchor == "kaynaklar" and support.SRC_IBB_KARAR not in html and html.endswith("</ul>"):
                new = html.removesuffix("</ul>") + support.IBB_SOURCE_LIS + "</ul>"
            if new != html:
                v = {**dict(v), "body": new}
                notes.append(anchor)
            blocks.append((t, v))
            if anchor == "kira-yardimi" and not has_section:
                section = {
                    "is_active": True,
                    "anchor": "ibb-insaat-destegi",
                    "heading": support.IBB_HEADING,
                    "body": support.IBB_HTML,
                }
                blocks.append(("rich_text", section))
                notes.append("ibb-insaat-destegi")
        if not notes:
            return None
        page.body = blocks
        self._publish(page)
        return f"İBB desteği: {', '.join(notes)}"

    def _legal(self):
        """KVKK, gizlilik ve çerez metinleri: imar durumu sorgusu ve formun bugünkü alanları."""
        ctx = org_context(OrganizationSettings.load())
        notes = []
        for slug, _title, kind, intro, body, description in LEGAL_PAGES:
            page = LegalPage.objects.filter(locale_id=default_locale_id(), legal_kind=kind).first()
            if kind not in OLD_LEGAL_TEMPLATES or page is None:
                continue
            new = render(body, ctx)
            if page.body == new:
                continue
            template = page.body
            for placeholder, value in ctx.items():
                template = template.replace(value, placeholder)
            if segment_id(template) != OLD_LEGAL_TEMPLATES[kind]:
                self.stderr.write(f"/{slug}/ panelden değiştirilmiş; hukuki metin güncellenmedi.")
                continue
            page.body, page.intro, page.search_description = new, intro, description
            page.review_status, page.review_note = "pending", LEGAL_REVIEW_NOTE
            self._publish(page)
            notes.append(slug)
        return f"Hukuki metinler: {', '.join(notes)}" if notes else None

    def _showcase(self):
        """Elmas İstanbul Konakları: listede ve vitrinlerde ilk sıra, yeni kapak."""
        page = ProjectPage.objects.filter(locale_id=default_locale_id()).filter(slug=LEAD_PROJECT).first()
        if page is None:
            return None
        notes = []
        if not page.status:
            page.status = "completed"
            self._publish(page)
            notes.append("durum: tamamlandı")
        # Canlıda dosya adı son ek alabilir (elmas-ik-1_AbC.webp); başlık "… — foto/görsel N" sabittir.
        cover = page.cover_image
        if cover and (re.search(r" 1$", cover.title) or re.search(rf"{LEAD_COVER_OLD}[._]", cover.file.name)):
            Image = get_image_model()
            new = (
                Image.objects.filter(title=re.sub(r" 1$", " 4", cover.title)).exclude(pk=cover.pk).first()
                or Image.objects.filter(file__regex=rf"{LEAD_COVER_NEW}[._]").first()
            )
            if new:
                page.cover_image = new
                self._publish(page)
                notes.append("kapak")
        first = page.get_parent().get_children().first()
        if first and first.pk != page.pk:
            page.move(first, pos="left")
            notes.append("liste sırası")
        for target in filter(
            None,
            [
                HomePage.objects.filter(locale_id=default_locale_id()).first(),
                FlexPage.objects.filter(locale_id=default_locale_id()).filter(slug="kentsel-donusum").first(),
            ],
        ):
            changed = False
            for block in target.body:
                if block.block_type not in ("hero", "featured_projects") or not block.value.get("projects"):
                    continue
                current = [p for p in block.value["projects"] if p]
                if current and current[0].pk == page.pk:
                    continue
                block.value["projects"] = ([page] + [p for p in current if p.pk != page.pk])[:6]
                changed = True
            if changed:
                self._publish(target)
                notes.append(f"vitrin ({target.slug})")
        return f"Elmas İstanbul Konakları öne alındı: {', '.join(notes)}" if notes else None
