"""Boş bir veritabanında sayfa ağacını kurar (idempotent).

python manage.py bootstrap_site            # sayfa ağacı + ilçeler + Hakkımızda/İletişim/hukuki metinler
İlçe rehberlerinin içeriği `seed_guide_content` ile gelir.
"""

from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import transaction
from wagtail.models import Page, Site

from apps.core.i18n import default_locale_id
from apps.pages.models import DistrictIndexPage, FlexPage, HomePage, ProjectIndexPage


def _child(parent, cls, slug, title, publish=True, **fields):
    existing = parent.get_children().filter(slug=slug).first()
    if existing:
        return existing.specific
    page = cls(slug=slug, title=title, live=publish, **fields)  # add_child varsayılanı live=True
    parent.add_child(instance=page)
    rev = page.save_revision()
    if publish:
        rev.publish()
    return page


class Command(BaseCommand):
    help = "Sayfa ağacını ve temel verileri kurar."

    def add_arguments(self, parser):
        parser.add_argument("--dev", action="store_true", help="Geriye dönük uyumluluk; etkisiz")

    @transaction.atomic
    def handle(self, *args, dev=False, **opts):
        call_command("seed_districts")
        call_command("seed_prequote_parameters")

        root = Page.get_first_root_node()
        home = HomePage.objects.filter(locale_id=default_locale_id()).first()
        if home is None:
            # Wagtail'in varsayılan "Welcome" sayfasını kaldır
            for p in root.get_children():
                if p.specific_class is Page:
                    p.delete()
            home = HomePage(title="Kanca İnşaat", slug="home", seo_title="Kentsel Dönüşüm ve İnşaat | Kanca İnşaat")
            root.add_child(instance=home)
            home.save_revision().publish()
        site = Site.objects.filter(is_default_site=True).first()
        if site:
            site.root_page = home
            site.site_name = "Kanca İnşaat"
            site.save()
        else:
            Site.objects.create(
                hostname="localhost", port=80, root_page=home, is_default_site=True, site_name="Kanca İnşaat"
            )

        _child(home, FlexPage, "hakkimizda", "Hakkımızda", schema_type="AboutPage")
        kd = _child(home, FlexPage, "kentsel-donusum", "Kentsel Dönüşüm Süreci", schema_type="Service")
        _child(kd, DistrictIndexPage, "istanbul", "İstanbul İlçe Rehberleri")
        _child(home, ProjectIndexPage, "projeler", "Projeler")
        _child(home, FlexPage, "sss", "Sık Sorulan Sorular", schema_type="FAQPage")
        _child(home, FlexPage, "iletisim", "İletişim", schema_type="ContactPage")

        # Hakkımızda / İletişim içeriği + hukuki metin sayfaları (KVKK, açık rıza, çerez, gizlilik).
        # Aydınlatma metni yayınlanınca sürümü açılır; sihirbaz yayında metin olmadan talep almaz.
        # --dev geriye dönük uyumluluk için kabul edilir; artık ek bir şey yapmaz.
        call_command("seed_core_pages", verbosity=0)
        self.stdout.write(self.style.SUCCESS("Site ağacı hazır."))
