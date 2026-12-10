"""Her ilçe için (İstanbul'un 39 ilçesi) boş bir "İlçe parametresi" satırı açar. Idempotent; değerlere dokunmaz.

Değerler bilerek boş gelir: paylaşım oranı, alan artışı ve maliyet ilçeye/imar durumuna göre değişir ve
firma tarafından panelden girilir (Talepler → İlçe parametreleri).
"""

from django.core.management.base import BaseCommand

from apps.leads.models import DistrictQuoteParameter
from apps.locations.models import District


def ensure_district_parameters() -> int:
    existing = set(DistrictQuoteParameter.objects.values_list("district_id", flat=True))
    missing = [DistrictQuoteParameter(district=d) for d in District.objects.exclude(pk__in=existing)]
    DistrictQuoteParameter.objects.bulk_create(missing)
    return len(missing)


class Command(BaseCommand):
    help = "İlçe bazlı ön teklif parametre satırlarını oluşturur."

    def handle(self, *args, **opts):
        n = ensure_district_parameters()
        self.stdout.write(
            self.style.SUCCESS(f"{n} ilçe parametresi eklendi, toplam {DistrictQuoteParameter.objects.count()}.")
        )
