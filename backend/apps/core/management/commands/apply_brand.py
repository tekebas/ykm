"""Marka geçişi: YKM / ykmgrup.com bilgileri → Kanca İnşaat (2026-12-11). Idempotent.

python manage.py apply_brand            # değişiklikleri uygular ve sayfaları yeniden yayınlar
python manage.py apply_brand --dry-run  # yalnız ne değişeceğini yazar

Ne yapar (editörün kendi yazdığı farklı değerlere dokunmaz; yalnız eski seed değerlerini değiştirir):
- Kurum bilgileri: ykmgrup.com'dan gelen ad, kısa tanım, İzmir/Menemen adresi ve telefonu yeni bilgilerle
  değiştirilir; boş WhatsApp doldurulur.
- Wagtail site adı ve ana sayfa başlığı.
- Tüm sayfaların SEO başlığı / açıklamasındaki "YKM" → "Kanca İnşaat".
- Hakkımızda / İletişim: gövdesinde eski "YKM Grup" / "İzmir Menemen" metni kaldıysa yeni şablonla yazılır.
- Hukuki metinler: gövdedeki eski unvan, adres ve telefon yenileriyle değiştirilir (onay durumu korunur;
  aydınlatma/açık rıza metni değiştiği için yayın yeni bir LegalTextVersion üretir).
"""

import re

from django.core.management.base import BaseCommand
from django.db import transaction
from wagtail.models import Page, Site

from apps.core.i18n import default_locale_id
from apps.core.models import OrganizationSettings
from apps.pages.content.core_pages import ABOUT, CONTACT
from apps.pages.management.commands.seed_core_pages import Command as CoreSeed
from apps.pages.management.commands.seed_core_pages import org_context
from apps.pages.management.commands.seed_demo_content import ORGANIZATION
from apps.pages.models import FlexPage, HomePage, LegalPage

BRAND = "Kanca İnşaat"
# ykmgrup.com'dan seed edilen eski değerler (yalnız bunlar değiştirilir)
OLD_ORG = {
    "brand_name": {"YKM"},
    "legal_name": {"YKM"},
    "phone": {"+902323263535"},
    "street_address": {"Gazi Mustafa Kemal Mahallesi 4130 Sokak No: 22/B, Seyrek"},
    "district": {"Menemen"},
    "city": {"İzmir"},
    "whatsapp": {""},
}
STALE_FLEX = ("YKM Grup", "İzmir Menemen", "şirket kuruluşumuz")

_SUFFIXED = [
    (re.compile(r"\bYKM['’](nin|nın|in|ın)\b"), f"{BRAND}'ın"),
    (re.compile(r"\bYKM['’](ye|ya)\b"), f"{BRAND}'a"),
]
_PLAIN = re.compile(r"\bYKM\b(?!-)")


def rebrand_text(text: str) -> str:
    for rx, repl in _SUFFIXED:
        text = rx.sub(repl, text)
    return _PLAIN.sub(BRAND, text)


class Command(BaseCommand):
    help = "YKM/ykmgrup.com marka ve iletişim bilgilerini Kanca İnşaat ile değiştirir."

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true")

    def handle(self, *args, dry_run=False, **opts):
        self.dry = dry_run
        with transaction.atomic():
            old_ctx = org_context(OrganizationSettings.load())
            self._org()
            new_ctx = org_context(OrganizationSettings.load()) if not dry_run else old_ctx
            self._site()
            self._seo()
            self._flex()
            self._legal(old_ctx, new_ctx)
            if dry_run:
                transaction.set_rollback(True)
        self.stdout.write(self.style.SUCCESS("Marka geçişi tamam." + (" (deneme, kaydedilmedi)" if dry_run else "")))

    def _log(self, msg):
        self.stdout.write(("[deneme] " if self.dry else "") + msg)

    def _org(self):
        org = OrganizationSettings.load()
        changed = []
        for field, olds in OLD_ORG.items():
            if getattr(org, field) in olds and field in ORGANIZATION:
                setattr(org, field, ORGANIZATION[field])
                changed.append(field)
        if org.short_description.startswith("YKM") or not org.short_description:
            org.short_description = ORGANIZATION["short_description"]
            changed.append("short_description")
        if changed:
            org.save()
            self._log(f"Kurum bilgileri: {', '.join(changed)}")

    def _site(self):
        for site in Site.objects.filter(site_name="YKM"):
            site.site_name = BRAND
            site.save(update_fields=["site_name"])
            self._log(f"Site adı: {site.hostname}")
        home = HomePage.objects.filter(locale_id=default_locale_id()).first()
        if home and home.title == "YKM":
            home.title = BRAND
            home.draft_title = BRAND
            home.save_revision().publish()
            self._log("Ana sayfa başlığı")

    def _seo(self):
        for page in Page.objects.filter(locale_id=default_locale_id()).all().specific():
            if page.depth < 2:
                continue
            new_seo, new_desc = rebrand_text(page.seo_title or ""), rebrand_text(page.search_description or "")
            if (new_seo, new_desc) == (page.seo_title or "", page.search_description or ""):
                continue
            page.seo_title, page.search_description = new_seo, new_desc
            if page.live:
                page.save_revision().publish()
            else:
                page.save()
            self._log(f"SEO metni: {page.url_path}")

    def _flex(self):
        home = HomePage.objects.filter(locale_id=default_locale_id()).first()
        if home is None:
            return
        seed = CoreSeed()
        seed._publish = lambda p: p.save_revision().publish()
        targets = (
            ("hakkimizda", "Hakkımızda", "AboutPage", ABOUT),
            ("iletisim", "İletişim", "ContactPage", CONTACT),
        )
        for slug, title, schema, spec in targets:
            page = home.get_children().filter(slug=slug).first()
            if page is None or not isinstance(page.specific, FlexPage):
                continue
            raw = str(page.specific.body.raw_data) + page.specific.intro
            if any(s in raw for s in STALE_FLEX):
                seed._flex(home, slug, title, schema, spec, force=True)
                self._log(f"/{slug}/ yeni şablonla yazıldı")

    def _legal(self, old_ctx, new_ctx):
        keys = ("{org_address}", "{org_phone}")
        pairs = [(old_ctx[k], new_ctx[k]) for k in keys if old_ctx[k] not in ("—", new_ctx[k])]
        for page in LegalPage.objects.filter(locale_id=default_locale_id()).all():
            body = page.body
            for old, new in pairs:
                body = body.replace(old, new)
            body = rebrand_text(body)
            if body != page.body:
                page.body = body
                page.save_revision().publish()
                self._log(f"Hukuki metin: {page.url_path}")
