"""İstanbul'un 39 ilçesini yükler.

KARAR (firma, 2026-12-09): hizmet bölgesi İstanbul'un tamamı. Yeni eklenen ilçeler `is_served=True`
gelir; mevcut kayıtların işaretine dokunulmaz (panelden kapatılan ilçe yeniden açılmaz).

Ardından `seed_neighbourhoods` ile mahalleleri yükler (İBB Açık Veri; `--no-neighbourhoods` ile atlanır).
"""

from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.utils.text import slugify

from apps.locations.models import District

ISTANBUL_DISTRICTS = [
    "Adalar",
    "Arnavutköy",
    "Ataşehir",
    "Avcılar",
    "Bağcılar",
    "Bahçelievler",
    "Bakırköy",
    "Başakşehir",
    "Bayrampaşa",
    "Beşiktaş",
    "Beykoz",
    "Beylikdüzü",
    "Beyoğlu",
    "Büyükçekmece",
    "Çatalca",
    "Çekmeköy",
    "Esenler",
    "Esenyurt",
    "Eyüpsultan",
    "Fatih",
    "Gaziosmanpaşa",
    "Güngören",
    "Kadıköy",
    "Kağıthane",
    "Kartal",
    "Küçükçekmece",
    "Maltepe",
    "Pendik",
    "Sancaktepe",
    "Sarıyer",
    "Silivri",
    "Sultanbeyli",
    "Sultangazi",
    "Şile",
    "Şişli",
    "Tuzla",
    "Ümraniye",
    "Üsküdar",
    "Zeytinburnu",
]

_TR = str.maketrans("çğıöşüÇĞİÖŞÜ", "cgiosuCGIOSU")


def tr_slug(value: str) -> str:
    return slugify(value.translate(_TR))


class Command(BaseCommand):
    help = "İstanbul ilçelerini yükler (idempotent)."

    def add_arguments(self, parser):
        parser.add_argument("--mark-all-served", action="store_true", help="Mevcut ilçeleri de hizmet bölgesi yap")
        parser.add_argument("--no-neighbourhoods", action="store_true", help="Mahalleleri yükleme")

    def handle(self, *args, **opts):
        created = 0
        for name in ISTANBUL_DISTRICTS:
            obj, was_created = District.objects.get_or_create(
                slug=tr_slug(name), defaults={"name": name, "is_served": True}
            )
            created += was_created
            if opts["mark_all_served"] and not obj.is_served:
                obj.is_served = True
                obj.save(update_fields=["is_served"])
        self.stdout.write(self.style.SUCCESS(f"{created} ilçe eklendi, toplam {District.objects.count()}."))
        if not opts["no_neighbourhoods"]:
            call_command("seed_neighbourhoods", verbosity=opts.get("verbosity", 1))
