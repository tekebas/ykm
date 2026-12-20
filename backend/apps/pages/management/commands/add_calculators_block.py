"""Kentsel Dönüşüm sayfasına "Hesaplama araçları" bölümünü ekler (idempotent).

python manage.py add_calculators_block

SSS bölümünden hemen önceye (SSS yoksa sona) eklenir. Sayfada zaten hesaplama bloğu varsa
(editör eklemiş ya da taşımış olabilir) hiçbir şey yapmaz.
"""

from django.core.management.base import BaseCommand, CommandError

from apps.core.i18n import default_locale_id
from apps.pages.models import FlexPage

BLOCK = (
    "calculators",
    {
        "is_active": True,
        "anchor": "hesaplama",
        "heading": "Binanız için *ön hesaplama*",
        "intro": (
            "Kaç daire çıkabileceğini, yaklaşık yapım maliyetini, alabileceğiniz devlet desteğini ve 3 milyon "
            "TL'ye kadar kredinin taksitini birkaç değerle hesaplayın. Değerler hiçbir yere gönderilmez."
        ),
    },
)


class Command(BaseCommand):
    help = "Kentsel Dönüşüm sayfasına hesaplama araçları bölümünü ekler."

    def handle(self, *args, **opts):
        page = FlexPage.objects.filter(locale_id=default_locale_id()).filter(slug="kentsel-donusum").first()
        if page is None:
            raise CommandError("Kentsel Dönüşüm sayfası yok.")
        blocks = [(b.block_type, b.value) for b in page.body]
        if any(t == "calculators" for t, _ in blocks):
            self.stdout.write("Hesaplama bölümü zaten var; değişiklik yok.")
            return
        at = next((i for i, (t, _) in enumerate(blocks) if t == "faq"), len(blocks))
        blocks.insert(at, BLOCK)
        page.body = blocks
        rev = page.save_revision()
        if page.live:
            rev.publish()
        self.stdout.write(self.style.SUCCESS("Kentsel Dönüşüm sayfasına hesaplama bölümü eklendi."))
