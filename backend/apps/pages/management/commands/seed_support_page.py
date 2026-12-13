"""/devlet-destekleri/ sayfasını kurar (yalnız yoksa ya da gövdesi boşsa; editörün içeriği korunur).

python manage.py seed_support_page
"""

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.pages.content.support import SUPPORT
from apps.pages.models import FlexPage, HomePage

SLUG = "devlet-destekleri"


class Command(BaseCommand):
    help = "Devlet destekleri sayfasını kurar (idempotent)."

    @transaction.atomic
    def handle(self, *args, **opts):
        home = HomePage.objects.first()
        if home is None:
            self.stderr.write("Önce bootstrap_site çalıştırın.")
            return
        page = home.get_children().filter(slug=SLUG).first()
        if page is None:
            page = FlexPage(slug=SLUG, title=SUPPORT["title"], schema_type="WebPage", live=True)
            home.add_child(instance=page)
        else:
            page = page.specific
            if not isinstance(page, FlexPage) or len(page.body):
                self.stdout.write(f"/{SLUG}/ zaten dolu; dokunulmadı.")
                return
        page.title = SUPPORT["title"]
        page.intro = SUPPORT["intro"]
        page.body = SUPPORT["body"]
        page.seo_title = SUPPORT["seo_title"]
        page.search_description = SUPPORT["search_description"]
        page.save_revision().publish()
        self.stdout.write(f"/{SLUG}/ yayımlandı.")
