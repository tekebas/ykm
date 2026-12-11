from django.core.management.base import BaseCommand, CommandError

from apps.leads.models import QuoteRequest
from apps.leads.retention import anonymize


class Command(BaseCommand):
    help = "KVKK m.11 silme talebi veya sözleşme süresi biten talep için tek talebi anonimleştirir (geri alınamaz)."

    def add_arguments(self, parser):
        parser.add_argument("refs", nargs="+", help="Talep no, örn. KNC-2026-00012")
        parser.add_argument("--yes", action="store_true", help="Onay sormadan çalıştır")

    def handle(self, *args, refs, yes, **opts):
        found = list(QuoteRequest.objects.filter(public_ref__in=refs))
        missing = set(refs) - {q.public_ref for q in found}
        if missing:
            raise CommandError(f"Bulunamadı: {', '.join(sorted(missing))}")
        if not yes:
            answer = input(f"{len(found)} talep geri dönüşsüz anonimleştirilecek. Devam? [e/H] ")
            if answer.strip().lower() not in {"e", "evet", "y", "yes"}:
                raise CommandError("Vazgeçildi")
        for qr in found:
            anonymize(qr, reason="silme talebi")
            self.stdout.write(f"Anonimleştirildi: {qr.public_ref}")
