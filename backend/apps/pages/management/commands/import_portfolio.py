"""Gerçek proje portföyünü (biristanbulyapi.com) Wagtail'e aktarır ve temsili projeleri yayından kaldırır.

python manage.py import_portfolio              # idempotent: eksik proje/görseli ekler
python manage.py import_portfolio --keep-demo  # temsili projeleri yayında bırak

Ne yapar:
- `apps/pages/content/portfolio.py` içindeki projeleri `is_demo=False` ProjectPage olarak yayınlar
  (görseller "Projeler" koleksiyonuna). Var olan proje sayfasına dokunmaz (editör içeriği korunur).
- Temsili projeleri SİLMEZ, yayından kaldırır (panelden geri açılabilir).
- Ana sayfadaki "Öne çıkan projeler" bloğunda temsili/yayında olmayan proje kaldıysa gerçek projelerle değiştirir.
- Projeler listesinin ve Hakkımızda'nın, temsili içerikten kalan seed metinlerini günceller (editör
  değiştirdiyse dokunmaz).
"""

from pathlib import Path

from django.core.files.images import ImageFile
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from wagtail.blocks import StreamValue
from wagtail.images import get_image_model
from wagtail.models import Collection

from apps.locations.models import District
from apps.pages.content import portfolio
from apps.pages.content.core_pages import ABOUT
from apps.pages.models import FlexPage, HomePage, ProjectIndexPage, ProjectPage

IMAGES_DIR = Path(portfolio.__file__).with_name("portfolio_images")

DEMO_INDEX_MARKER = "riskli yapı tespitinden iskâna kadar süreci malikler adına yönetiyoruz"
INDEX_TEXT = {
    "intro": "<p>İstanbul'daki konut projelerimizden seçkiler. Her projenin görsellerini ve künyesini proje "
    "sayfasında bulabilirsiniz.</p>",
    "seo_title": "Projelerimiz: İstanbul Konut Projeleri",
    "search_description": "Kanca İnşaat'ın İstanbul'daki konut projeleri: Elmas İstanbul Konakları ve "
    "İstanbul Rezidans Esenyurt; proje görselleri ve bilgileri.",
}
# Hakkımızda: eski seed metninden kalan cümleler (editör değiştirdiyse eşleşmez, dokunulmaz)
ABOUT_STALE = {"seffaflik": "temsili", "hizmetler": "takvimle uygulama."}


class Command(BaseCommand):
    help = "Gerçek projeleri (biristanbulyapi.com) aktarır, temsili projeleri yayından kaldırır."

    def add_arguments(self, parser):
        parser.add_argument("--keep-demo", action="store_true", help="Temsili projeleri yayında bırak")

    def handle(self, *args, keep_demo=False, **opts):
        index = ProjectIndexPage.objects.first()
        if index is None:
            raise CommandError("Projeler sayfası yok: önce bootstrap_site çalıştırın.")
        missing = [f for spec in portfolio.PROJECTS for f in spec["images"] if not (IMAGES_DIR / f).is_file()]
        if missing:
            raise CommandError(f"Görsel dosyaları eksik ({IMAGES_DIR}): {', '.join(missing)}")

        with transaction.atomic():
            projects = [self._project(index, spec) for spec in portfolio.PROJECTS]
            hidden = 0 if keep_demo else self._hide_demo()
            self._index(index)
            self._home(projects)
            self._about()
        self.stdout.write(
            self.style.SUCCESS(
                f"Portföy hazır: {len(projects)} gerçek proje; {hidden} temsili proje yayından kaldırıldı."
            )
        )

    # --- yardımcılar -------------------------------------------------------------------
    def _collection(self):
        root = Collection.get_first_root_node()
        found = root.get_children().filter(name=portfolio.COLLECTION).first()
        return found or root.add_child(name=portfolio.COLLECTION)

    def _image(self, filename, title):
        Image = get_image_model()
        existing = Image.objects.filter(title=title, collection__name=portfolio.COLLECTION).first()
        if existing:
            return existing
        img = Image(title=title, description=title, collection=self._collection())
        with open(IMAGES_DIR / filename, "rb") as fh:
            img.file = ImageFile(fh, name=filename)
            img.save()
        return img

    def _project(self, index, spec):
        existing = ProjectPage.objects.filter(slug=spec["slug"]).first()
        if existing:
            return existing
        images = [self._image(f, f"{spec['title']} — görsel {i}") for i, f in enumerate(spec["images"], start=1)]
        district = District.objects.filter(name=spec["district"]).first() if spec["district"] else None
        place = f" — {spec['district']}" if spec["district"] else ""
        page = ProjectPage(
            slug=spec["slug"],
            title=spec["title"],
            is_demo=False,
            status="",  # kaynakta durum yok: doğrulanana kadar boş
            district=district,
            summary=spec["summary"],
            cover_image=images[0],
            video_url=spec.get("video_url", ""),
            is_visualization=spec.get("is_visualization", False),
            seo_title=f"{spec['title']}{place} | Konut Projesi",
            search_description=spec["summary"][:160],
            gallery=[
                (
                    "gallery",
                    {
                        "is_active": True,
                        "anchor": "galeri",
                        "heading": "Proje görselleri",
                        "images": [{"image": im, "caption": spec.get("caption", ""), "alt": ""} for im in images],
                    },
                )
            ],
        )
        index.add_child(instance=page)
        page.save_revision().publish()
        if spec.get("first"):
            self._put_first(index, page)
        return page

    def _put_first(self, index, page):
        """Yeni öne çıkan proje: ağaçta ilk sıraya (liste sırası) ve vitrin listelerinin başına.

        Yalnız proje ilk kez oluşturulurken çalışır; sonradan editörün yaptığı sıralamaya dokunulmaz.
        """
        first = index.get_children().first()
        if first and first.pk != page.pk:
            page.move(first, pos="left")
        targets = [HomePage.objects.first(), FlexPage.objects.filter(slug="kentsel-donusum").first()]
        for target in filter(None, targets):
            changed = False
            for block in target.body:
                is_showcase = block.block_type == "hero" and block.value.get("projects")
                if not (is_showcase or block.block_type == "featured_projects"):
                    continue
                current = [p for p in block.value["projects"] if p]
                if any(p.pk == page.pk for p in current):
                    continue
                block.value["projects"] = ([page] + current)[:6]  # blok sınırı: en çok 6
                changed = True
            if changed:
                target.save_revision().publish()

    def _hide_demo(self):
        demo = list(ProjectPage.objects.live().filter(is_demo=True))
        for p in demo:
            p.unpublish()
        return len(demo)

    def _index(self, index):
        if index.intro and DEMO_INDEX_MARKER not in index.intro:
            return
        index.intro = INDEX_TEXT["intro"]
        index.seo_title = INDEX_TEXT["seo_title"]
        index.search_description = INDEX_TEXT["search_description"]
        index.save_revision().publish()

    def _home(self, projects):
        home = HomePage.objects.first()
        if home is None:
            return
        changed = False
        for block in home.body:
            if block.block_type != "featured_projects":
                continue
            current = [p for p in block.value["projects"] if p]
            if current and all(p.live and not p.specific.is_demo for p in current):
                continue  # editör gerçek proje seçmiş
            block.value["projects"] = projects
            changed = True
        if changed:
            home.save_revision().publish()

    def _about(self):
        page = FlexPage.objects.filter(slug="hakkimizda").first()
        if page is None:
            return
        fresh = {b[1]["anchor"]: b for b in ABOUT["body"] if b[1].get("anchor")}
        stream_block = page.body.stream_block
        raw, changed = page.body.get_prep_value(), False
        for item in raw:
            value = item.get("value")
            anchor = value.get("anchor") if isinstance(value, dict) else None
            marker = ABOUT_STALE.get(anchor)
            if marker and marker in str(value) and anchor in fresh:
                block_type, native = fresh[anchor]
                child = stream_block.child_blocks[block_type]
                item.update(type=block_type, value=child.get_prep_value(child.to_python(native)))
                changed = True
        if changed:
            page.body = StreamValue(stream_block, raw, is_lazy=True)
            page.save_revision().publish()
