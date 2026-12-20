"""/devlet-destekleri/ sayfasını kurar ya da güncel rakamlarla yeniler.

python manage.py seed_support_page            # yalnız yoksa / boşsa kurar
python manage.py seed_support_page --refresh  # içerik dosyasındaki güncel metni yazar; editör
                                              # sayfayı panelden düzenlediyse dokunmaz
"""

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.core.i18n import default_locale_id
from apps.pages.content.support import SUPPORT
from apps.pages.models import FlexPage, HomePage

SLUG = "devlet-destekleri"


class Command(BaseCommand):
    help = "Devlet destekleri sayfasını kurar veya yeniler (idempotent)."

    def add_arguments(self, parser):
        parser.add_argument("--refresh", action="store_true", help="Panelden düzenlenmemişse metni yeniler.")

    @transaction.atomic
    def handle(self, *args, refresh=False, **opts):
        home = HomePage.objects.filter(locale_id=default_locale_id()).first()
        if home is None:
            self.stderr.write("Önce bootstrap_site çalıştırın.")
            return
        page = home.get_children().filter(slug=SLUG).first()
        if page is None:
            page = FlexPage(slug=SLUG, title=SUPPORT["title"], schema_type="WebPage", live=True)
            home.add_child(instance=page)
        else:
            page = page.specific
            if not isinstance(page, FlexPage):
                self.stdout.write(f"/{SLUG}/ beklenen türde değil; dokunulmadı.")
                return
            if len(page.body):
                # Panelden kaydedilen her sürümün bir kullanıcısı vardır; seed sürümlerinin yoktur.
                edited = page.revisions.exclude(user=None).exists()
                if not refresh or edited:
                    self.stdout.write(
                        f"/{SLUG}/ zaten dolu{' ve panelden düzenlenmiş' if edited else ''}; dokunulmadı."
                    )
                    return
        page.title = SUPPORT["title"]
        page.intro = SUPPORT["intro"]
        page.body = SUPPORT["body"]
        page.seo_title = SUPPORT["seo_title"]
        page.search_description = SUPPORT["search_description"]
        page.save_revision().publish()
        self.stdout.write(f"/{SLUG}/ yayımlandı.")
