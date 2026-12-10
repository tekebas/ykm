"""İstanbul mahallelerini ilçelerine bağlı yükler (idempotent).

Kaynak: apps/locations/data/istanbul_neighbourhoods.json — İBB Açık Veri Portalı'ndaki
"Muhtarlık Adres Bilgileri" (2026-11) ve "Mahallelere Göre Sosyal Yardım Alan Hane Sayısı" (2025)
veri setlerinin birleşimi; ayrıntı dosyanın `_kaynak` alanında.

- Eksik mahalleleri ekler; panelden düzeltilmiş adlara dokunmaz (eşleşme slug ile).
- Listede olmayan kayıtları silmez. `--prune` yalnız hiçbir talep/projede kullanılmayanları siler.
- Bulk işlem sinyal tetiklemez; değişiklik olduysa sonda tek bir frontend yenilemesi kuyruğa alınır.
"""

import json
from pathlib import Path

from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.locations.management.commands.seed_districts import tr_slug
from apps.locations.models import District, Neighbourhood

DATA_FILE = Path(__file__).resolve().parents[2] / "data" / "istanbul_neighbourhoods.json"


def load_data() -> dict[str, list[str]]:
    with DATA_FILE.open(encoding="utf-8") as fh:
        return json.load(fh)["ilceler"]


class Command(BaseCommand):
    help = "İstanbul mahallelerini yükler (idempotent)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--prune", action="store_true", help="Listede olmayan ve hiçbir kayıtta kullanılmayan mahalleleri sil"
        )

    @transaction.atomic
    def handle(self, *args, prune=False, **opts):
        data = load_data()
        districts = {d.name: d for d in District.objects.all()}
        missing = [name for name in data if name not in districts]
        if missing:
            raise CommandError(f"Önce seed_districts çalıştırın; eksik ilçe(ler): {', '.join(missing)}")

        created = pruned = 0
        for district_name, names in data.items():
            district = districts[district_name]
            existing = set(district.neighbourhoods.values_list("slug", flat=True))
            wanted = {}
            for name in names:
                slug = tr_slug(name)
                if slug in wanted:
                    raise CommandError(f"{district_name}: yinelenen slug {slug}")
                wanted[slug] = name
            new = [
                Neighbourhood(district=district, name=name, slug=slug)
                for slug, name in wanted.items()
                if slug not in existing
            ]
            Neighbourhood.objects.bulk_create(new)
            created += len(new)
            if prune:
                stale = district.neighbourhoods.exclude(slug__in=wanted).filter(
                    quote_requests__isnull=True, projects__isnull=True
                )
                pruned += stale.count()
                stale.delete()

        if created or pruned:
            from apps.locations.signals import queue_revalidate

            queue_revalidate()
        total = Neighbourhood.objects.count()
        msg = f"{created} mahalle eklendi"
        if prune:
            msg += f", {pruned} silindi"
        self.stdout.write(self.style.SUCCESS(f"{msg}, toplam {total}."))
