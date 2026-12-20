"""Hakkımızda, İletişim ve hukuki metin sayfalarını (KVKK, açık rıza, çerez, gizlilik) kurar.

python manage.py seed_core_pages           # yalnız boş/eksik sayfaları doldurur ve yayınlar (idempotent)
python manage.py seed_core_pages --force   # bu sayfaları şablon içerikle yeniden yazar
python manage.py seed_core_pages --analytics  # çerez + gizlilik metni hâlâ "analiz çerezi yok" diyorsa günceller

Hukuki metinler genel şablondur; panelde "Hukukçu kontrolü bekliyor" işaretiyle açılır. Aydınlatma ve
açık rıza sayfalarının yayını, metin değiştiyse yeni değişmez bir LegalTextVersion (SHA-256) üretir.
"""

from django.core.management.base import BaseCommand
from django.db import transaction
from wagtail.models import Page

from apps.core.i18n import default_locale_id
from apps.pages.content.core_pages import ABOUT, CONTACT
from apps.pages.content.legal import ANALYTICS_STALE_MARKERS, LEGAL_PAGES, REVIEW_NOTE
from apps.pages.management.commands.seed_demo_content import fill_organization
from apps.pages.models import FlexPage, HomePage, LegalPage


def display_phone(e164: str) -> str:
    digits = e164.replace(" ", "")
    if digits.startswith("+90") and len(digits) == 13:
        d = digits[3:]
        return f"0{d[0:3]} {d[3:6]} {d[6:8]} {d[8:10]}"
    return e164


def org_context(org) -> dict:
    locality = "/".join(p for p in (org.district, org.city) if p)
    address = ", ".join(p for p in (org.street_address, locality) if p)
    return {
        "{org_name}": org.legal_name or org.brand_name,
        "{org_address}": address or "—",
        "{org_phone}": display_phone(org.phone) if org.phone else "—",
    }


def render(template: str, ctx: dict) -> str:
    out = template
    for key, value in ctx.items():
        out = out.replace(key, value)
    return " ".join(out.split())  # satır sonlarını tek boşluğa indir (rich text editörü ile aynı biçim)


class Command(BaseCommand):
    help = "Hakkımızda, İletişim ve hukuki metin sayfalarını kurar/doldurur."

    def add_arguments(self, parser):
        parser.add_argument("--force", action="store_true", help="Var olan içeriği şablonla değiştir")
        parser.add_argument(
            "--analytics",
            action="store_true",
            help="Ölçüm açıldı: eski 'analiz çerezi kullanılmıyor' metnini içeren çerez/gizlilik sayfalarını yenile",
        )

    @transaction.atomic
    def handle(self, *args, force=False, analytics=False, **opts):
        home = HomePage.objects.filter(locale_id=default_locale_id()).first()
        if home is None:
            self.stderr.write("Önce bootstrap_site çalıştırın.")
            return
        ctx = org_context(fill_organization())

        self._flex(home, "hakkimizda", "Hakkımızda", "AboutPage", ABOUT, force)
        self._flex(home, "iletisim", "İletişim", "ContactPage", CONTACT, force)
        for slug, title, kind, intro, body, description in LEGAL_PAGES:
            refresh = force or (analytics and self._mentions_no_analytics(kind))
            self._legal(home, slug, title, kind, intro, render(body, ctx), description, refresh)
        self.stdout.write(self.style.SUCCESS("Hakkımızda, İletişim ve hukuki metinler hazır."))

    # --- yardımcılar -------------------------------------------------------------------
    @staticmethod
    def _mentions_no_analytics(kind) -> bool:
        page = LegalPage.objects.filter(locale_id=default_locale_id()).filter(legal_kind=kind).first()
        return page is not None and any(m in page.body for m in ANALYTICS_STALE_MARKERS)

    def _publish(self, page):
        page.save_revision().publish()

    def _flex(self, home, slug, title, schema_type, spec, force):
        page = home.get_children().filter(slug=slug).first()
        if page is None:
            page = FlexPage(slug=slug, title=title, schema_type=schema_type, live=True)
            home.add_child(instance=page)
        else:
            page = page.specific
            if not isinstance(page, FlexPage):
                self.stderr.write(f"/{slug}/ esnek sayfa değil; atlandı.")
                return
            if len(page.body) and not force:
                return  # editörün içeriği korunur
        page.schema_type = schema_type
        page.intro = spec["intro"]
        page.body = spec["body"]
        page.seo_title = spec["seo_title"]
        page.search_description = spec["search_description"]
        self._publish(page)

    def _legal(self, home, slug, title, kind, intro, body, description, force):
        existing = LegalPage.objects.filter(locale_id=default_locale_id()).filter(legal_kind=kind).first()
        if existing is None:
            old = home.get_children().filter(slug=slug).first()
            if old is not None:
                old = old.specific
                # Eski iskelet /kvkk/'yı boş esnek sayfa olarak açıyordu: boşsa hukuki metin sayfasına çevir.
                if isinstance(old, FlexPage) and not len(old.body) and not old.intro:
                    Page.objects.filter(locale_id=default_locale_id()).get(pk=old.pk).delete()
                else:
                    self.stderr.write(f"/{slug}/ dolu ve hukuki metin sayfası değil; atlandı.")
                    return
            page = LegalPage(slug=slug, title=title, legal_kind=kind, body=body, live=True)
            home.add_child(instance=page)
        else:
            page = existing
            if page.body and not force:
                return
            page.title = title
            page.body = body
        page.intro = intro
        page.search_description = description
        page.review_status = "pending"
        page.review_note = REVIEW_NOTE
        page.show_in_menus = False
        self._publish(page)
