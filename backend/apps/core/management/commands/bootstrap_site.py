"""Boş bir veritabanında sayfa ağacını kurar (idempotent).

python manage.py bootstrap_site            # sayfa ağacı + ilçeler
python manage.py bootstrap_site --dev      # + TASLAK hukuki metin, varsayımsal hizmet ilçeleri, ilçe rehber taslakları
"""

from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone
from wagtail.models import Page, Site

from apps.leads.choices import LegalTextKind
from apps.leads.models import LegalTextVersion
from apps.locations.models import District
from apps.pages.models import DistrictGuidePage, DistrictIndexPage, FlexPage, HomePage, ProjectIndexPage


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
        parser.add_argument("--dev", action="store_true")

    @transaction.atomic
    def handle(self, *args, dev=False, **opts):
        call_command("seed_districts", *(["--mark-assumed-served"] if dev else []))

        root = Page.get_first_root_node()
        home = HomePage.objects.first()
        if home is None:
            # Wagtail'in varsayılan "Welcome" sayfasını kaldır
            for p in root.get_children():
                if p.specific_class is Page:
                    p.delete()
            home = HomePage(
                title="Bir İstanbul Yapı", slug="home", seo_title="Kentsel Dönüşüm ve İnşaat | Bir İstanbul Yapı"
            )
            root.add_child(instance=home)
            home.save_revision().publish()
        site = Site.objects.filter(is_default_site=True).first()
        if site:
            site.root_page = home
            site.site_name = "Bir İstanbul Yapı"
            site.save()
        else:
            Site.objects.create(
                hostname="localhost", port=80, root_page=home, is_default_site=True, site_name="Bir İstanbul Yapı"
            )

        _child(home, FlexPage, "hakkimizda", "Hakkımızda", schema_type="AboutPage")
        kd = _child(home, FlexPage, "kentsel-donusum", "Kentsel Dönüşüm Süreci", schema_type="Service")
        istanbul = _child(kd, DistrictIndexPage, "istanbul", "İstanbul İlçe Rehberleri")
        _child(home, ProjectIndexPage, "projeler", "Projeler")
        _child(home, FlexPage, "sss", "Sık Sorulan Sorular", schema_type="FAQPage")
        _child(home, FlexPage, "iletisim", "İletişim", schema_type="ContactPage")
        _child(home, FlexPage, "kvkk", "KVKK Aydınlatma Metni", schema_type="WebPage")

        if dev:
            # Rehberler TASLAK açılır: özgün içerik yazılmadan yayınlanmamalı (ince içerik riski).
            for d in District.objects.filter(is_served=True):
                if not DistrictGuidePage.objects.filter(district=d).exists():
                    _child(
                        istanbul,
                        DistrictGuidePage,
                        d.slug,
                        f"{d.name} Kentsel Dönüşüm Rehberi",
                        publish=False,
                        district=d,
                        answer_summary=f"TASLAK: {d.name} için kısa cevap yazılacak.",
                    )
            LegalTextVersion.objects.get_or_create(
                kind=LegalTextKind.AYDINLATMA,
                version="0-taslak",
                defaults={"body": "TASLAK — hukukçu onayı bekleniyor.", "published_at": timezone.now()},
            )
        self.stdout.write(self.style.SUCCESS("Site ağacı hazır."))
