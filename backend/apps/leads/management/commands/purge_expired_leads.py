from django.core.management.base import BaseCommand

from apps.leads.retention import purge_expired


class Command(BaseCommand):
    help = "KVKK: saklama süresi dolan teklif taleplerini anonimleştirir (Huey her gece de çalıştırır)."

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true", help="Yalnız listele, değiştirme")
        parser.add_argument("--limit", type=int, default=500)

    def handle(self, *args, dry_run, limit, **opts):
        result = purge_expired(dry_run=dry_run, limit=limit)
        verb = "Anonimleştirilecek" if dry_run else "Anonimleştirildi"
        self.stdout.write(f"{verb}: {len(result.anonymized)} talep")
        for ref in result.anonymized:
            self.stdout.write(f"  {ref}")
        if result.failed:
            self.stderr.write(f"Başarısız (ek silinemedi, sonra yeniden denenecek): {', '.join(result.failed)}")
