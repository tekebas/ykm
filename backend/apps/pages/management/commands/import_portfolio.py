"""Gerçek proje portföyünü (biristanbulyapi.com) Wagtail'e aktarır ve temsili projeleri yayından kaldırır.

python manage.py import_portfolio              # idempotent: eksik proje/görseli ekler
python manage.py import_portfolio --keep-demo  # temsili projeleri yayında bırak

Ne yapar:
- `apps/pages/content/portfolio.py` içindeki projeleri `is_demo=False` ProjectPage olarak yayınlar
  (görseller "Projeler" koleksiyonuna). Var olan proje sayfasında yalnız boş künye alanlarını doldurur;
  özeti/galeriyi yalnız editör değiştirmemişse yeniler (bkz. `_refresh`).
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
from wagtail.utils.file import hash_filelike

from apps.core.i18n import default_locale_id
from apps.locations.models import District, Neighbourhood
from apps.pages.content import portfolio
from apps.pages.content.core_pages import ABOUT
from apps.pages.models import FlexPage, HomePage, ProjectIndexPage, ProjectPage

IMAGES_DIR = Path(portfolio.__file__).with_name("portfolio_images")
# Künye alanları: yeni sayfada kaynaktan yazılır, var olan sayfada yalnız boşsa doldurulur
KUNYE = (
    "unit_count", "unit_mix", "shop_count", "commercial_area", "block_count", "floor_count", "floors_label",
    "parking_floors", "build_years", "started_on", "delivered_on",
)  # fmt: skip

DEMO_INDEX_MARKER = "riskli yapı tespitinden iskâna kadar süreci malikler adına yönetiyoruz"
INDEX_TEXT = {
    "intro": "<p>İstanbul'daki konut projelerimizden seçkiler. Her projenin görsellerini ve künyesini proje "
    "sayfasında bulabilirsiniz.</p>",
    "seo_title": "Projelerimiz: İstanbul Konut Projeleri",
    "search_description": "Kanca İnşaat'ın İstanbul'daki kentsel dönüşüm ve konut projeleri: Bahçelievler, "
    "Bağcılar, Beylikdüzü, Büyükçekmece ve Esenyurt'ta tamamlanan ve planlanan projeler, kat planlarıyla.",
}
# Önceki sürümün açıklaması: proje listesi sayfasında hâlâ buysa yenisiyle değiştirilir
INDEX_OLD_DESCRIPTION = (
    "Kanca İnşaat'ın İstanbul'daki konut projeleri: Elmas İstanbul Konakları ve "
    "İstanbul Rezidans Esenyurt; proje görselleri ve bilgileri."
)
# Ana sayfa "Projelerimiz": yalnız hâlâ önceki otomatik seçimse 3 yerine 6 proje (editör seçimine dokunulmaz).
# Açılış (hero) 4'lü Bahçelievler sırası ufuk'un tercihi: değiştirilmez.
HOME_LISTS = {
    "featured_projects": (
        ["yenibosna-kentsel-donusum-projesi", "elmas-istanbul-konaklari", "istanbul-rezidans-esenyurt"],
        ["istanbul-rezidans-esenyurt", "elmas-istanbul-konaklari", "ecrin-su-evleri", "bedirhan-apartmani",
         "yenibosna-kentsel-donusum-projesi", "bagcilar-kirazli-konut-projesi"],
    ),
}  # fmt: skip
# Hakkımızda: eski seed metninden kalan cümleler (editör değiştirdiyse eşleşmez, dokunulmaz)
ABOUT_STALE = {
    "seffaflik": ("temsili", "doğrulanmamış referans"),  # eski "Şeffaflık notu": proje sayısı vermiyoruz diyordu
    "hizmetler": "takvimle uygulama.",
    "ilkeler": "ölçülebilir sonuç",  # genel geçer ilkeler → somut taahhütler
}


# Gerçek fotoğraflar (portfolio.py): anahtar → (görsel başlığındaki sözcük, galerideki yeri)
PHOTO_SETS = (("real_photos", "gerçek", "start"), ("site_photos", "şantiye", "end"))


class Command(BaseCommand):
    help = "Gerçek projeleri (portfolio.py) aktarır, temsili projeleri yayından kaldırır."

    def add_arguments(self, parser):
        parser.add_argument("--keep-demo", action="store_true", help="Temsili projeleri yayında bırak")

    def handle(self, *args, keep_demo=False, **opts):
        index = ProjectIndexPage.objects.filter(locale_id=default_locale_id()).first()
        if index is None:
            raise CommandError("Projeler sayfası yok: önce bootstrap_site çalıştırın.")
        files = [f for spec in portfolio.PROJECTS for f in portfolio.all_files(spec)]
        missing = [f for f in files if not (IMAGES_DIR / f).is_file()]
        if missing:
            raise CommandError(f"Görsel dosyaları eksik ({IMAGES_DIR}): {', '.join(missing)}")

        with transaction.atomic():
            projects = [self._project(index, spec) for spec in portfolio.PROJECTS]
            updated = self._sync_files()
            hidden = 0 if keep_demo else self._hide_demo()
            self._index(index)
            self._home(projects)
            self._about()
            self._home_lists()
        self.stdout.write(
            self.style.SUCCESS(
                f"Portföy hazır: {len(projects)} gerçek proje; {hidden} temsili proje yayından kaldırıldı; "
                f"{updated} görselin dosyası yenilendi."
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
        existing = ProjectPage.objects.filter(locale_id=default_locale_id()).filter(slug=spec["slug"]).first()
        if existing:
            self._refresh(existing, spec)
            return existing
        # "foto": galerisi yenilenen projelerin görselleri ilk aktarımınkilerle (— görsel N) karışmasın
        images = self._images(spec, "foto" if spec.get("replaces_gallery") else "görsel")
        real = self._photo_images(spec, "real_photos", "gerçek")
        site = self._photo_images(spec, "site_photos", "şantiye")
        cover = self._cover_photo(spec) or (real or images)[0]
        page = ProjectPage(
            slug=spec["slug"],
            title=spec["title"],
            is_demo=False,
            status=spec.get("status", ""),  # kaynakta durum yoksa doğrulanana kadar boş
            district=self._district(spec),
            neighbourhood=self._neighbourhood(spec),
            **{f: spec[f] for f in KUNYE if spec.get(f)},
            summary=spec["summary"],
            cover_image=cover,
            mobile_cover=self._mobile_cover(spec),
            video_url=spec.get("video_url", ""),
            is_visualization=spec.get("is_visualization", False),
            seo_title=self._seo_title(spec),
            search_description=spec["summary"][:160],
            gallery=self._gallery(spec, real + images + site),
            floor_plans=self._floor_plans(spec),
        )
        index.add_child(instance=page)
        page.save_revision().publish()
        if spec.get("first"):
            self._put_first(index, page)
        return page

    def _sync_files(self):
        """Depodaki görsel dosyası değiştiyse (ör. iyileştirilmiş kapak) paneldeki görselin dosyasını yeniler.

        Görsel kaydı ve onu kullanan sayfalar aynı kalır; yalnız dosya ve ölçekli kopyaları (rendition) yenilenir.
        """
        Image = get_image_model()
        updated = 0
        for spec in portfolio.PROJECTS:
            word = "foto" if spec.get("replaces_gallery") else "görsel"
            named = [(f"{spec['title']} — {word} {i}", f) for i, f in enumerate(spec["images"], start=1)]
            for key, w, _pos in PHOTO_SETS:
                named += [(f"{spec['title']} — {w} {i}", f) for i, f in enumerate(spec.get(key, []), start=1)]
            if spec.get("cover_photo"):
                named.append((f"{spec['title']} — kapak", spec["cover_photo"]))
            if spec.get("mobile_cover"):
                named.append((f"{spec['title']} — mobil kapak", spec["mobile_cover"]))
            for title, filename in named:
                img = Image.objects.filter(title=title, collection__name=portfolio.COLLECTION).first()
                if img is None:
                    continue
                with open(IMAGES_DIR / filename, "rb") as fh:
                    if hash_filelike(fh) == img.get_file_hash():
                        continue
                    fh.seek(0)
                    img.renditions.all().delete()
                    img.file = ImageFile(fh, name=filename)
                    img._set_image_file_metadata()
                    img.save()
                updated += 1
        return updated

    def _floor_plans(self, spec):
        """portfolio.py'deki plan tanımlarını ProjectPage.floor_plans akışına çevirir (görseller 'plan N')."""
        out = []
        for i, pl in enumerate(spec.get("floor_plans", []), start=1):
            value = {k: v for k, v in pl.items() if k != "image"}
            value["image"] = self._image(pl["image"], f"{spec['title']} — plan {i}")
            out.append(("plan", value))
        return out

    def _images(self, spec, word):
        return [self._image(f, f"{spec['title']} — {word} {i}") for i, f in enumerate(spec["images"], start=1)]

    def _photo_images(self, spec, key, word):
        return [self._image(f, f"{spec['title']} — {word} {i}") for i, f in enumerate(spec.get(key, []), start=1)]

    def _cover_photo(self, spec):
        return self._image(spec["cover_photo"], f"{spec['title']} — kapak") if spec.get("cover_photo") else None

    def _mobile_cover(self, spec):
        name = spec.get("mobile_cover")
        return self._image(name, f"{spec['title']} — mobil kapak") if name else None

    def _add_photos(self, page, spec):
        """Gerçek fotoğrafları galeriye ekler: `real_photos` başa, `site_photos` sona.

        Bir set galeride yoksa ya da eksikse (yeni fotoğraf geldi) setin tamamı yeniden yerleştirilir;
        galerideki diğer görsellere (aktarım ya da editör) dokunulmaz. Kapak hâlâ aktarımın koyduğu bir
        görselse `cover_photo` (yoksa ilk gerçek fotoğraf) kapak olur; editörün seçtiği kapak kalır.
        """
        blocks = [b for b in page.gallery if b.block_type == "gallery"]
        if len(blocks) > 1:
            return False
        value = dict(blocks[0].value) if blocks else None
        items = (
            [{"image": i["image"], "caption": i["caption"], "alt": i["alt"]} for i in value["images"]] if value else []
        )
        changed = False
        for key, word, pos in PHOTO_SETS:
            if not spec.get(key):
                continue
            imgs = self._photo_images(spec, key, word)
            prefix = f"{spec['title']} — {word} "
            present = [i for i in items if i["image"] and i["image"].title.startswith(prefix)]
            if [i["image"].pk for i in present] == [im.pk for im in imgs]:
                continue
            rest = [i for i in items if not (i["image"] and i["image"].title.startswith(prefix))]
            new = [{"image": im, "caption": "", "alt": ""} for im in imgs]
            items = new + rest if pos == "start" else rest + new
            changed = True
        if changed:
            if value is None:
                value = dict(self._gallery(spec, [])[0][1])
            value["images"] = items
            page.gallery = [("gallery", value)]
        cover = self._cover_photo(spec) or (
            self._photo_images(spec, "real_photos", "gerçek")[0] if spec.get("real_photos") else None
        )
        current = page.cover_image
        imported = current is None or (
            current.title.startswith(f"{spec['title']} — ")
            and not current.title.startswith((f"{spec['title']} — gerçek", f"{spec['title']} — kapak"))
        )
        if cover and imported and current != cover:
            page.cover_image = cover
            changed = True
        return changed

    @staticmethod
    def _gallery(spec, images):
        caption = spec.get("caption", "")
        return [
            (
                "gallery",
                {
                    "is_active": True,
                    "anchor": "galeri",
                    "heading": "Proje görselleri",
                    "images": [{"image": im, "caption": caption, "alt": ""} for im in images],
                },
            )
        ]

    @staticmethod
    def _district(spec):
        return District.objects.filter(name=spec["district"]).first() if spec.get("district") else None

    @staticmethod
    def _neighbourhood(spec):
        if not (spec.get("district") and spec.get("neighbourhood")):
            return None
        return Neighbourhood.objects.filter(district__name=spec["district"], name=spec["neighbourhood"]).first()

    @staticmethod
    def _seo_title(spec):
        place = f" — {spec['district']}" if spec.get("district") else ""
        return f"{spec['title']}{place} | Konut Projesi"

    def _refresh(self, page, spec):
        """Var olan sayfaya kaynaktaki yeni bilgiyi işler; editörün girdiğine dokunmaz.

        - Boş künye alanları (durum, ilçe, mahalle, KUNYE alanları, görselleştirme notu) doldurulur.
        - Özet yalnız `replaces_summary` (ya da listesindeki bir önceki sürüm) ile birebir aynıysa
          (editör değiştirmemişse) yenilenir.
        - Galeri yalnız `replaces_gallery` verilmiş ve galeri hâlâ ilk aktarımın görselleriyse yenilenir.
        """
        changed = False
        for field, value in (
            ("status", spec.get("status")),
            ("district", self._district(spec)),
            ("neighbourhood", self._neighbourhood(spec)),
            ("is_visualization", spec.get("is_visualization")),
            ("video_url", spec.get("video_url")),
            ("mobile_cover", self._mobile_cover(spec)),
            *((f, spec.get(f)) for f in KUNYE),
        ):
            # boşsa ya da önceki aktarımın değeri duruyorsa (replaces_kunye; editör değiştirmemiş) yaz
            old = spec.get("replaces_kunye", {}).get(field)
            current = getattr(page, field)
            if value and (not current or (old is not None and current == old and current != value)):
                setattr(page, field, value)
                changed = True
        if page.district and page.seo_title == f"{spec['title']} | Konut Projesi":
            page.seo_title = self._seo_title(spec)
            changed = True
        old = spec.get("replaces_summary") or ()
        olds = [old] if isinstance(old, str) else list(old)
        if page.summary in olds and page.summary != spec["summary"]:
            if page.search_description in {o[:160] for o in olds}:
                page.search_description = spec["summary"][:160]
            page.summary = spec["summary"]
            changed = True
        if spec.get("replaces_gallery") and self._gallery_is_first_import(page, spec):
            legacy_cover = page.cover_image_id in self._gallery_image_ids(page) or page.cover_image_id is None
            images = self._images(spec, "foto")
            page.gallery = self._gallery(spec, images)
            if legacy_cover:
                page.cover_image = images[0]
            changed = True
        elif spec.get("replaces_gallery") and self._extend_gallery(page, spec):
            changed = True
        if self._drop_legacy_captions(page):
            changed = True
        if self._add_photos(page, spec):
            changed = True
        if spec.get("floor_plans") and not len(page.floor_plans):
            page.floor_plans = self._floor_plans(spec)
            changed = True
        if changed:
            page.save_revision().publish()

    @staticmethod
    def _drop_legacy_captions(page):
        """Eski aktarımın her fotoğrafa yazdığı 'Görselleştirme' notunu kaldırır; editörün yazdığı alt yazılar kalır."""
        out, changed = [], False
        for b in page.gallery:
            value = dict(b.value)
            items = []
            for i in b.value["images"]:
                caption = i["caption"]
                if caption == portfolio.LEGACY_CAPTION:
                    caption, changed = "", True
                items.append({"image": i["image"], "caption": caption, "alt": i["alt"]})
            value["images"] = items
            out.append((b.block_type, value))
        if changed:
            page.gallery = out
        return changed

    def _extend_gallery(self, page, spec):
        """Kaynağa yeni görsel eklendiyse (foto N+1...) ve galeri hâlâ aktarımın 'foto 1..N' dizisiyse sona ekler.

        Editör galeriyi değiştirdiyse (sıra, silme, başka görsel) dokunulmaz.
        """
        blocks = [b for b in page.gallery if b.block_type == "gallery"]
        if len(blocks) != 1:
            return False
        prefixes = tuple(f"{spec['title']} — {w} " for _k, w, _p in PHOTO_SETS)
        raw_all = [{"image": i["image"], "caption": i["caption"], "alt": i["alt"]} for i in blocks[0].value["images"]]

        def is_photo(i):
            return bool(i["image"]) and i["image"].title.startswith(prefixes)

        lead = []  # gerçek fotoğraflar (başta) ve şantiye fotoğrafları (sonda) yerinde kalır
        for i in raw_all:
            if not is_photo(i):
                break
            lead.append(i)
        items = [i for i in raw_all if not is_photo(i)]
        tail = [i for i in raw_all[len(lead) :] if is_photo(i)]
        titles = [i["image"].title if i["image"] else None for i in items]
        n = len(titles)
        if n >= len(spec["images"]) or titles != [f"{spec['title']} — foto {k}" for k in range(1, n + 1)]:
            return False
        caption = spec.get("caption", "")
        images = self._images(spec, "foto")
        raw = lead + items + [{"image": im, "caption": caption, "alt": ""} for im in images[n:]] + tail
        value = dict(blocks[0].value)
        value["images"] = raw
        page.gallery = [("gallery", value)]
        return True

    @staticmethod
    def _gallery_image_ids(page):
        return {i["image"].pk for b in page.gallery for i in b.value["images"] if i["image"]}

    @staticmethod
    def _gallery_is_first_import(page, spec):
        """Galeri yalnız ilk aktarımın '<başlık> — görsel N' görsellerinden oluşuyorsa True."""
        prefix = f"{spec['title']} — görsel "
        imgs = [i["image"] for b in page.gallery for i in b.value["images"]]
        return bool(imgs) and all(im is not None and im.title.startswith(prefix) for im in imgs)

    def _put_first(self, index, page):
        """Yeni öne çıkan proje: ağaçta ilk sıraya (liste sırası) ve vitrin listelerinin başına.

        Yalnız proje ilk kez oluşturulurken çalışır; sonradan editörün yaptığı sıralamaya dokunulmaz.
        """
        first = index.get_children().first()
        if first and first.pk != page.pk:
            page.move(first, pos="left")
        targets = [
            HomePage.objects.filter(locale_id=default_locale_id()).first(),
            FlexPage.objects.filter(locale_id=default_locale_id()).filter(slug="kentsel-donusum").first(),
        ]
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
        demo = list(ProjectPage.objects.filter(locale_id=default_locale_id()).live().filter(is_demo=True))
        for p in demo:
            p.unpublish()
        return len(demo)

    def _index(self, index):
        if index.intro and DEMO_INDEX_MARKER not in index.intro:
            if index.search_description == INDEX_OLD_DESCRIPTION:
                index.search_description = INDEX_TEXT["search_description"]
                index.save_revision().publish()
            return
        index.intro = INDEX_TEXT["intro"]
        index.seo_title = INDEX_TEXT["seo_title"]
        index.search_description = INDEX_TEXT["search_description"]
        index.save_revision().publish()

    def _home_lists(self):
        """HOME_LISTS: ana sayfadaki proje listesi birebir eski seçimse yeni sıraya/listeye geçer."""
        home = HomePage.objects.filter(locale_id=default_locale_id()).first()
        if home is None:
            return
        changed = False
        for block in home.body:
            lists = HOME_LISTS.get(block.block_type)
            if not lists or not isinstance(block.value, dict) or "projects" not in block.value:
                continue
            old, new = lists
            if [p.slug if p else None for p in block.value["projects"]] != old:
                continue
            by_slug = {
                p.slug: p for p in ProjectPage.objects.filter(locale_id=default_locale_id()).live().filter(slug__in=new)
            }
            if len(by_slug) != len(new):
                continue
            block.value["projects"] = [by_slug[s] for s in new]
            changed = True
        if changed:
            home.save_revision().publish()

    def _home(self, projects):
        home = HomePage.objects.filter(locale_id=default_locale_id()).first()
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
        page = FlexPage.objects.filter(locale_id=default_locale_id()).filter(slug="hakkimizda").first()
        if page is None:
            return
        fresh = {b[1]["anchor"]: b for b in ABOUT["body"] if b[1].get("anchor")}
        stream_block = page.body.stream_block
        raw, changed = page.body.get_prep_value(), False
        for item in raw:
            value = item.get("value")
            anchor = value.get("anchor") if isinstance(value, dict) else None
            markers = ABOUT_STALE.get(anchor) or ()
            markers = (markers,) if isinstance(markers, str) else markers
            if any(m in str(value) for m in markers) and anchor in fresh:
                block_type, native = fresh[anchor]
                child = stream_block.child_blocks[block_type]
                item.update(type=block_type, value=child.get_prep_value(child.to_python(native)))
                changed = True
        if changed:
            page.body = StreamValue(stream_block, raw, is_lazy=True)
            page.save_revision().publish()
