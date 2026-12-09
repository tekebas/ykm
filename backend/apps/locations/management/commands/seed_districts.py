"""İstanbul'un 39 ilçesini yükler. İlk dalga hizmet ilçeleri VARSAYIMDIR (firma onayı bekleniyor).

Mahalleler için resmi kaynak (UAVT) ayrı bir içe aktarma komutuyla gelecek.
"""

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

# VARSAYIM: firma gerçek hizmet ilçelerini onaylayana kadar ilk dalga listesi.
ASSUMED_SERVED = {"Bakırköy", "Bahçelievler", "Kadıköy", "Kartal", "Küçükçekmece", "Üsküdar", "Maltepe", "Avcılar"}

_TR = str.maketrans("çğıöşüÇĞİÖŞÜ", "cgiosuCGIOSU")


def tr_slug(value: str) -> str:
    return slugify(value.translate(_TR))


class Command(BaseCommand):
    help = "İstanbul ilçelerini yükler (idempotent)."

    def add_arguments(self, parser):
        parser.add_argument("--mark-assumed-served", action="store_true", help="Varsayımsal ilk dalgayı işaretle")

    def handle(self, *args, **opts):
        created = 0
        for name in ISTANBUL_DISTRICTS:
            obj, was_created = District.objects.get_or_create(slug=tr_slug(name), defaults={"name": name})
            created += was_created
            if opts["mark_assumed_served"] and name in ASSUMED_SERVED and not obj.is_served:
                obj.is_served = True
                obj.save(update_fields=["is_served"])
        self.stdout.write(self.style.SUCCESS(f"{created} ilçe eklendi, toplam {District.objects.count()}."))
