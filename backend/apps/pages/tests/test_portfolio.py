import shutil
import tempfile
from pathlib import Path
from unittest import mock

from django.core.management import call_command
from django.test import TestCase, override_settings
from PIL import Image as PILImage

from apps.pages.content import portfolio
from apps.pages.models import FlexPage, HomePage, ProjectIndexPage, ProjectPage

MEDIA = tempfile.mkdtemp(prefix="ykm-test-media-")
IMAGES = Path(tempfile.mkdtemp(prefix="ykm-test-portfolio-"))


def _fake_images():
    IMAGES.mkdir(parents=True, exist_ok=True)  # önceki test sınıfı tearDown'da silmiş olabilir
    for spec in portfolio.PROJECTS:
        for f in portfolio.all_files(spec):
            PILImage.new("RGB", (160, 120), (120, 110, 100)).save(IMAGES / f, "WEBP")


@override_settings(DEBUG=True, MEDIA_ROOT=MEDIA)
@mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES)
class PortfolioImportTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        _fake_images()
        call_command("bootstrap_site", "--dev", verbosity=0)
        call_command("seed_districts", verbosity=0)
        call_command("seed_demo_content", verbosity=0)
        with mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES):
            call_command("import_portfolio", verbosity=0)

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)
        shutil.rmtree(IMAGES, ignore_errors=True)

    def test_real_projects_published_only_with_sourced_facts(self):
        real = ProjectPage.objects.live().filter(is_demo=False)
        self.assertEqual({p.slug for p in real}, {s["slug"] for s in portfolio.PROJECTS})
        specs = {s["slug"]: s for s in portfolio.PROJECTS}
        for p in real:
            spec = specs[p.slug]
            self.assertFalse(p.noindex)
            self.assertEqual(p.status, spec.get("status", ""))
            self.assertEqual(p.unit_count, spec.get("unit_count"))
            self.assertEqual(p.floor_count, spec.get("floor_count"))
            self.assertEqual(p.delivered_on, spec.get("delivered_on"))  # yalnız Word notunda tarih olanlarda
            self.assertEqual(p.build_years, spec.get("build_years", ""))
            self.assertIsNotNone(p.cover_image)
            photos = len(spec.get("real_photos", [])) + len(spec.get("site_photos", []))
            self.assertEqual(len(p.gallery[0].value["images"]), len(spec["images"]) + photos)
        esenyurt = real.get(slug="istanbul-rezidans-esenyurt")
        self.assertEqual(esenyurt.district.name, "Esenyurt")
        self.assertEqual((esenyurt.status, esenyurt.unit_count), ("completed", 99))
        self.assertEqual(real.get(slug="elmas-istanbul-konaklari").status, "completed")
        self.assertEqual(real.get(slug="bagcilar-kirazli-konut-projesi").status, "planned")

    def test_neighbourhood_set_when_known(self):
        call_command("seed_neighbourhoods", verbosity=0)
        page = ProjectPage.objects.get(slug="hasankeyf-apartmani")
        page.neighbourhood = None
        page.save()
        with mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES):
            call_command("import_portfolio", verbosity=0)
        page.refresh_from_db()
        self.assertEqual((page.district.name, page.neighbourhood.name), ("Esenyurt", "Mehterçeşme"))

    def test_refresh_replaces_first_import_gallery_and_summary_only(self):
        from wagtail.images import get_image_model

        Image = get_image_model()
        spec = next(s for s in portfolio.PROJECTS if s["slug"] == "istanbul-rezidans-esenyurt")
        page = ProjectPage.objects.get(slug=spec["slug"])
        # İlk aktarımdaki (biristanbulyapi.com) hâli: durumsuz, eski özet, "— görsel N" galerisi
        legacy = [
            Image.objects.create(
                title=f"{spec['title']} — görsel {i}", file=page.cover_image.file.name, width=16, height=12
            )
            for i in (1, 2, 3)
        ]
        page.status, page.unit_count, page.summary = "", None, spec["replaces_summary"][0]
        page.cover_image = legacy[0]
        page.gallery = [
            (
                "gallery",
                {
                    "is_active": True,
                    "anchor": "galeri",
                    "heading": "x",
                    "images": [{"image": im, "caption": "", "alt": ""} for im in legacy],
                },
            )
        ]
        page.save_revision().publish()
        # Editör galerisini değiştirmiş başka proje: dokunulmamalı
        elmas = ProjectPage.objects.get(slug="elmas-istanbul-konaklari")
        own = Image.objects.create(title="Editörün görseli", file=elmas.cover_image.file.name, width=16, height=12)
        elmas.gallery = [
            (
                "gallery",
                {
                    "is_active": True,
                    "anchor": "galeri",
                    "heading": "x",
                    "images": [{"image": own, "caption": "", "alt": ""}],
                },
            )
        ]
        elmas.save_revision().publish()

        with mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES):
            call_command("import_portfolio", verbosity=0)
        page.refresh_from_db()
        elmas.refresh_from_db()
        self.assertEqual((page.status, page.unit_count, page.summary), ("completed", 99, spec["summary"]))
        titles = [i["image"].title for i in page.gallery[0].value["images"]]
        real = len(spec["real_photos"])
        self.assertEqual(len(titles), real + len(spec["images"]))
        self.assertTrue(all("— gerçek " in t for t in titles[:real]))
        self.assertTrue(all("— foto " in t for t in titles[real:]))
        self.assertEqual(page.cover_image.title, f"{spec['title']} — kapak")
        # editörün galerisi korunur; yalnız gerçek fotoğraflar başa eklenir
        elmas_imgs = [i["image"] for i in elmas.gallery[0].value["images"]]
        self.assertEqual(elmas_imgs[-1].pk, own.pk)
        self.assertEqual(len(elmas_imgs), len(portfolio.PROJECTS[3]["real_photos"]) + 1)

    def test_yenibosna_first_with_video_and_visualization_note(self):
        index = ProjectIndexPage.objects.get()
        first = index.get_children().live().first().specific
        self.assertEqual(first.slug, "yenibosna-kentsel-donusum-projesi")
        self.assertTrue(first.is_visualization)
        self.assertEqual(first.video_url, "/video/yenibosna-kentsel-donusum.mp4")
        self.assertEqual(first.district.name, "Bahçelievler")
        captions = {i["caption"] for i in first.gallery[0].value["images"]}
        self.assertEqual(captions, {""})  # fotoğraf altına "Görselleştirme" notu yazılmaz
        # Liste API'si (order verilmeden) ağaç sırasını izler → Yenibosna başta
        r = self.client.get("/api/v2/pages/", {"type": "pages.ProjectPage", "fields": "video_url"})
        self.assertEqual(r.json()["items"][0]["meta"]["slug"], first.slug)
        home = HomePage.objects.get()
        featured = next(b for b in home.body if b.block_type == "featured_projects")
        self.assertEqual(featured.value["projects"][0].pk, first.pk)

    def test_real_photos_lead_gallery_and_become_cover(self):
        from wagtail.images import get_image_model

        Image = get_image_model()
        specs = {s["slug"]: s for s in portfolio.PROJECTS}
        for slug in ("elmas-istanbul-konaklari", "istanbul-rezidans-esenyurt"):
            page = ProjectPage.objects.get(slug=slug)
            titles = [i["image"].title for i in page.gallery[0].value["images"]]
            n = len(specs[slug]["real_photos"])
            self.assertEqual(titles[:n], [f"{page.title} — gerçek {i}" for i in range(1, n + 1)])
            self.assertEqual(page.cover_image.title, f"{page.title} — kapak")
        bag = ProjectPage.objects.get(slug="bagcilar-kirazli-konut-projesi")
        titles = [i["image"].title for i in bag.gallery[0].value["images"]]
        self.assertEqual(titles[-3:], [f"{bag.title} — şantiye {i}" for i in (1, 2, 3)])
        self.assertNotIn("şantiye", bag.cover_image.title)  # planlanan projede kapak görselleştirme kalır
        bah = ProjectPage.objects.get(slug="bahcelievler-konut-projesi")
        self.assertEqual(bah.video_url, "/video/bahcelievler-konut-projesi.mp4")

        # Var olan sayfa (fotoğraflardan önceki aktarım): kapak aktarımın görseliyse değişir, editörünki kalır
        rez = ProjectPage.objects.get(slug="istanbul-rezidans-esenyurt")
        old = Image.objects.get(title=f"{rez.title} — foto 1")
        rez.cover_image = old
        rez.gallery = [
            (b.block_type, {**b.value, "images": [i for i in b.value["images"] if "gerçek" not in i["image"].title]})
            for b in rez.gallery
        ]
        rez.save_revision().publish()
        elmas = ProjectPage.objects.get(slug="elmas-istanbul-konaklari")
        own = Image.objects.create(title="Editörün kapağı", file=elmas.cover_image.file.name, width=16, height=12)
        elmas.cover_image = own
        elmas.save_revision().publish()
        with mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES):
            call_command("import_portfolio", verbosity=0)
            call_command("import_portfolio", verbosity=0)  # ikinci tur bir şey değiştirmez
        rez.refresh_from_db()
        elmas.refresh_from_db()
        self.assertEqual(rez.cover_image.title, f"{rez.title} — kapak")
        titles = [i["image"].title for i in rez.gallery[0].value["images"]]
        n = len(specs[rez.slug]["real_photos"])
        self.assertEqual(len(titles), n + len(specs[rez.slug]["images"]))
        self.assertTrue(all("— gerçek " in t for t in titles[:n]))
        self.assertEqual(elmas.cover_image_id, own.pk)

    def test_video_url_must_be_local_or_https(self):
        from django.core.exceptions import ValidationError

        page = ProjectPage.objects.get(slug="yenibosna-kentsel-donusum-projesi")
        for bad in ("http://ornek.com/a.mp4", "//ornek.com/a.mp4", "javascript:alert(1)"):
            page.video_url = bad
            with self.assertRaises(ValidationError):
                page.clean()
        page.video_url = "https://cdn.ornek.com/a.mp4"
        page.clean()

    def test_demo_projects_unpublished_not_deleted(self):
        demo = ProjectPage.objects.filter(is_demo=True)
        self.assertTrue(demo.exists())
        self.assertFalse(demo.filter(live=True).exists())

    def test_home_features_real_projects(self):
        home = HomePage.objects.get()
        block = next(b for b in home.body if b.block_type == "featured_projects")
        self.assertTrue(block.value["projects"])
        self.assertTrue(all(not p.specific.is_demo for p in block.value["projects"]))

    def test_index_and_about_texts_updated(self):
        index = ProjectIndexPage.objects.get()
        self.assertNotIn("iskâna", index.intro)
        self.assertFalse(index.effective_noindex)
        about = FlexPage.objects.get(slug="hakkimizda")
        self.assertNotIn("temsili", str(about.body.raw_data))
        self.assertIn("ön keşif", str(about.body.raw_data))

    def test_idempotent_and_demo_seed_does_not_return(self):
        with mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES):
            call_command("import_portfolio", verbosity=0)
        call_command("seed_demo_content", "--reset", verbosity=0)
        self.assertEqual(ProjectPage.objects.filter(is_demo=False).count(), len(portfolio.PROJECTS))
        self.assertFalse(ProjectPage.objects.filter(is_demo=True).exists())
        home = HomePage.objects.get()
        block = next(b for b in home.body if b.block_type == "featured_projects")
        self.assertTrue(all(not p.specific.is_demo for p in block.value["projects"]))

    def test_api_lists_real_project(self):
        r = self.client.get("/api/v2/pages/find/", {"html_path": "/projeler/istanbul-rezidans-esenyurt/"}, follow=True)
        self.assertEqual(r.status_code, 200)
        data = r.json()
        self.assertFalse(data["is_demo"])
        self.assertEqual(data["status"], "completed")
        self.assertEqual(data["photo_count"], 11 + 13)  # 11 görselleştirme + 13 gerçek fotoğraf

    def test_listing_has_wide_cover_and_photo_count(self):
        r = self.client.get(
            "/api/v2/pages/", {"type": "pages.ProjectPage", "fields": "cover_wide,photo_count", "order": "title"}
        )
        items = {i["title"]: i for i in r.json()["items"]}
        self.assertEqual(items["Elmas İstanbul Konakları"]["photo_count"], 34 + 28)
        self.assertIn("fill-1600x1000", items["İstanbul Rezidans Esenyurt"]["cover_wide"]["url"])

    def test_stale_about_blocks_replaced_but_editor_text_kept(self):
        about = FlexPage.objects.get(slug="hakkimizda")
        body = [(b.block_type, b.value) for b in about.body]
        stale = {"is_active": True, "anchor": "seffaflik", "heading": "Şeffaflık", "body": "<p>örnekler temsili</p>"}
        editor = {"is_active": True, "anchor": "ilkeler", "heading": "Editör", "body": "<p>temsili kelimesi</p>"}
        body = [b for b in body if b[1]["anchor"] not in ("seffaflik", "ilkeler")]
        block = about.body.stream_block.child_blocks["rich_text"]
        about.body = [*body, ("rich_text", block.to_python(stale)), ("rich_text", block.to_python(editor))]
        about.save_revision().publish()
        with mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES):
            call_command("import_portfolio", verbosity=0)
        about.refresh_from_db()
        by_anchor = {b.value["anchor"]: b for b in about.body}
        self.assertNotIn("temsili", str(by_anchor["seffaflik"].value["body"]))
        self.assertEqual(by_anchor["ilkeler"].value["heading"], "Editör")

    def test_home_showcase_replaces_first_automatic_choice_only(self):
        from io import StringIO

        from apps.pages.management.commands.upgrade_home_page import SHOWCASE, SHOWCASE_OLD

        home = HomePage.objects.get()

        def set_hero(slugs):
            body = [(b.block_type, b.value) for b in home.body]
            for t, v in body:
                if t == "hero":
                    v["projects"] = [ProjectPage.objects.get(slug=s) for s in slugs]
            home.body = body
            home.save_revision().publish()

        def hero_slugs():
            home.refresh_from_db()
            return [p.slug for b in home.body if b.block_type == "hero" for p in b.value["projects"]]

        set_hero(sorted(SHOWCASE_OLD))
        call_command("upgrade_home_page", stdout=StringIO())
        self.assertEqual(hero_slugs(), SHOWCASE)
        set_hero(["aktas-apartmani"])  # editörün seçimi korunur
        call_command("upgrade_home_page", stdout=StringIO())
        self.assertEqual(hero_slugs(), ["aktas-apartmani"])

    def test_mobile_hero_uses_first_gallery_photo_only_when_portrait(self):
        from types import SimpleNamespace as NS

        from apps.core.blocks import first_portrait

        tall, wide = NS(width=1800, height=2400), NS(width=2400, height=1350)

        def project(*images, active=True):
            value = {"is_active": active, "images": [{"image": i} for i in images]}
            return NS(gallery=[NS(block_type="gallery", value=value)])

        self.assertIs(first_portrait(project(tall, wide)), tall)
        self.assertIsNone(first_portrait(project(wide, tall)))  # sıradaki dikey görsel plan/detay olabilir
        self.assertIsNone(first_portrait(project(tall, active=False)))
        self.assertIsNone(first_portrait(NS(gallery=[])))

    def test_mobile_cover_imported_and_editor_choice_kept(self):
        page = ProjectPage.objects.get(slug="bahcelievler-konut-projesi")
        self.assertEqual(page.mobile_cover.title, f"{page.title} — mobil kapak")
        self.assertNotIn(page.mobile_cover, [i["image"] for i in page.gallery[0].value["images"]])
        page.mobile_cover = page.cover_image  # editör başka görsel seçti
        page.save_revision().publish()
        with mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES):
            call_command("import_portfolio", verbosity=0)
        page.refresh_from_db()
        self.assertEqual(page.mobile_cover, page.cover_image)

    def test_changed_repo_file_replaces_image_file(self):
        from wagtail.images import get_image_model

        page = ProjectPage.objects.get(slug="elmas-istanbul-konaklari")
        cover = get_image_model().objects.get(title=f"{page.title} — foto 1")
        before = cover.get_file_hash()
        spec = next(s for s in portfolio.PROJECTS if s["slug"] == page.slug)
        PILImage.new("RGB", (200, 100), (10, 120, 200)).save(IMAGES / spec["images"][0], "WEBP")
        with mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES):
            call_command("import_portfolio", verbosity=0)
            call_command("import_portfolio", verbosity=0)  # ikinci çalıştırma: değişiklik yok
        cover.refresh_from_db()
        self.assertNotEqual(cover.get_file_hash(), before)
        self.assertEqual((cover.width, cover.height), (200, 100))
        page.refresh_from_db()
        self.assertIn(cover.pk, {i["image"].pk for i in page.gallery[0].value["images"]})


@override_settings(DEBUG=True, MEDIA_ROOT=MEDIA)
@mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES)
class FloorPlanImportTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        _fake_images()
        call_command("bootstrap_site", "--dev", verbosity=0)
        call_command("seed_districts", verbosity=0)
        with mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES):
            call_command("import_portfolio", verbosity=0)

    def test_plans_imported_with_room_areas_and_in_api(self):
        page = ProjectPage.objects.get(slug="bagcilar-kirazli-konut-projesi")
        plans = [b.value for b in page.floor_plans]
        self.assertEqual(len(plans), 4)
        self.assertEqual(plans[1]["unit_type"], "3+1")
        self.assertEqual(str(plans[1]["net_area"]), "78.11")
        self.assertEqual(page.photo_count, 1 + 3)  # kesit + 3 yıkım fotoğrafı; kat planı planlar bölümünde
        res = self.client.get("/api/v2/pages/find/?html_path=/projeler/bagcilar-kirazli-konut-projesi/", follow=True)
        api = res.json()["floor_plans"]
        self.assertEqual(api[1]["value"]["rooms"][0], {"name": "Salon", "area": 20.32})
        self.assertIn("zoom", api[1]["value"]["image"])

    def test_editor_plans_kept_and_gallery_extended_only_if_untouched(self):
        page = ProjectPage.objects.get(slug="elmas-istanbul-konaklari")
        spec = portfolio.PROJECTS[[p["slug"] for p in portfolio.PROJECTS].index("elmas-istanbul-konaklari")]
        real = len(spec["real_photos"])
        self.assertEqual(page.photo_count, len(spec["images"]) + real)
        # galeri kısaltılmış (eski aktarım gibi) → yeniden çalışınca eksik görseller gerçek fotoğrafların ardına eklenir
        value = dict(page.gallery[0].value)
        value["images"] = list(value["images"])[: real + 17]
        page.gallery = [("gallery", value)]
        page.floor_plans = [("plan", page.floor_plans[0].value)]  # editör planları düzenlemiş
        page.save_revision().publish()
        with mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES):
            call_command("import_portfolio", verbosity=0)
        page.refresh_from_db()
        self.assertEqual(page.photo_count, 34 + real)
        titles = [i["image"].title for i in page.gallery[0].value["images"]]
        self.assertEqual(titles[real:], [f"{page.title} — foto {k}" for k in range(1, 35)])
        self.assertEqual(len(page.floor_plans), 1)


@override_settings(DEBUG=True, MEDIA_ROOT=MEDIA)
@mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES)
class SitemapAndLlmsDataTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        _fake_images()
        call_command("bootstrap_site", "--dev", verbosity=0)
        call_command("seed_districts", verbosity=0)
        with mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES):
            call_command("import_portfolio", verbosity=0)

    def test_index_lists_project_images_and_facts(self):
        rows = {r["path"]: r for r in self.client.get("/api/v1/pages/index/").json()}
        elmas = rows["/projeler/elmas-istanbul-konaklari/"]
        self.assertEqual(elmas["project"]["unit_count"], 80)
        self.assertEqual(elmas["project"]["plan_count"], 3)
        self.assertEqual(len(elmas["images"]), 1 + 28 + 34 + 3)  # yatay kapak + gerçek + görselleştirme + plan
        self.assertEqual(rows["/"]["images"], [])

    def test_index_lists_project_video(self):
        rows = {r["path"]: r for r in self.client.get("/api/v1/pages/index/").json()}
        row = rows["/projeler/bahcelievler-konut-projesi/"]
        self.assertEqual(row["video"]["url"], "/video/bahcelievler-konut-projesi.mp4")
        self.assertEqual(row["video"]["thumbnail"], row["images"][0])  # kapak
        self.assertTrue(row["video"]["description"])
        self.assertTrue(row["video"]["published"])
        self.assertIsNone(rows["/projeler/elmas-istanbul-konaklari/"]["video"])  # filmi yok
        self.assertIsNone(rows["/"]["video"])

    def test_llms_full_has_floor_plan_areas(self):
        rows = self.client.get("/api/v1/pages/llms-full/").json()
        md = next(r["markdown"] for r in rows if r["path"] == "/projeler/bagcilar-kirazli-konut-projesi/")
        self.assertIn("## Kat planları", md)
        self.assertIn("net 78,11 m² · brüt 91,39 m²", md)
        self.assertIn("Salon 20,32 m²", md)

    def test_legacy_visualization_captions_removed(self):
        page = ProjectPage.objects.get(slug="elmas-istanbul-konaklari")
        value = dict(page.gallery[0].value)
        value["images"] = [{"image": i["image"], "caption": "Görselleştirme", "alt": ""} for i in value["images"]]
        value["images"][0]["caption"] = "Havuz alanı"  # editörün yazdığı kalır
        page.gallery = [("gallery", value)]
        page.save_revision().publish()
        with mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES):
            call_command("import_portfolio", verbosity=0)
        page.refresh_from_db()
        captions = [i["caption"] for i in page.gallery[0].value["images"]]
        self.assertEqual(captions[0], "Havuz alanı")
        self.assertEqual(set(captions[1:]), {""})


@override_settings(DEBUG=True, MEDIA_ROOT=MEDIA)
@mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES)
class AdReviewFixesTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        _fake_images()
        call_command("bootstrap_site", "--dev", verbosity=0)
        call_command("seed_districts", verbosity=0)
        call_command("seed_demo_content", verbosity=0)
        with mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES):
            call_command("import_portfolio", verbosity=0)

    def _run(self):
        with mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES):
            call_command("import_portfolio", verbosity=0)

    def test_old_home_selection_reordered_editor_choice_kept(self):
        from apps.pages.management.commands.import_portfolio import HOME_LISTS

        home = HomePage.objects.get()
        old = HOME_LISTS["featured_projects"][0]
        pages = {p.slug: p for p in ProjectPage.objects.filter(slug__in=old)}
        body = [(b.block_type, b.value) for b in home.body]
        for _, v in body:
            if isinstance(v, dict) and "projects" in v and _ == "featured_projects":
                v["projects"] = [pages[s] for s in old]
        home.body = body
        home.save_revision().publish()
        self._run()
        home.refresh_from_db()
        featured = next(b for b in home.body if b.block_type == "featured_projects")
        self.assertEqual([p.slug for p in featured.value["projects"]], HOME_LISTS["featured_projects"][1])
        # editör değiştirirse (ör. tek proje) dokunulmaz
        featured.value["projects"] = [pages[old[0]]]
        home.save_revision().publish()
        self._run()
        home.refresh_from_db()
        featured = next(b for b in home.body if b.block_type == "featured_projects")
        self.assertEqual([p.slug for p in featured.value["projects"]], [old[0]])

    def test_featured_block_has_live_portfolio_stats(self):
        res = self.client.get("/api/v2/pages/find/?html_path=/", follow=True).json()
        block = next(b for b in res["body"] if b["type"] == "featured_projects")
        stats = block["value"]["stats"]
        self.assertEqual(stats["projects"], ProjectPage.objects.live().filter(is_demo=False).count())
        self.assertGreater(stats["completed"], 0)

    def test_about_transparency_note_replaced(self):
        about = FlexPage.objects.get(slug="hakkimizda")
        body = [(b.block_type, b.value) for b in about.body]
        block = about.body.stream_block.child_blocks["rich_text"]
        stale = {
            "is_active": True,
            "anchor": "seffaflik",
            "heading": "Şeffaflık notu",
            "body": "<p>doğrulanmamış referans</p>",
        }
        body = [b for b in body if b[1]["anchor"] != "seffaflik"] + [("rich_text", block.to_python(stale))]
        about.body = body
        about.save_revision().publish()
        self._run()
        about.refresh_from_db()
        text = str(about.body.raw_data)
        self.assertNotIn("doğrulanmamış referans", text)
        self.assertIn("kat planlarıyla", text)

    def test_project_share_image_is_cover(self):
        res = self.client.get("/api/v2/pages/find/?html_path=/projeler/elmas-istanbul-konaklari/", follow=True).json()
        self.assertIn("fill-1200x630", res["cover_share"]["url"])


@override_settings(DEBUG=True, MEDIA_ROOT=MEDIA)
@mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES)
class PortfolioKunyeTests(TestCase):
    """KANCA İNŞAAT klasörü (2026-12-19): Word notlarındaki künye ve yeni planlar var olan sayfalara işlenir."""

    @classmethod
    def setUpTestData(cls):
        _fake_images()
        call_command("bootstrap_site", "--dev", verbosity=0)
        call_command("seed_districts", verbosity=0)
        with mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES):
            call_command("import_portfolio", verbosity=0)

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(IMAGES, ignore_errors=True)

    def _rerun(self):
        with mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES):
            call_command("import_portfolio", verbosity=0)

    def test_empty_kunye_and_previous_summary_refreshed_editor_values_kept(self):
        spec = next(s for s in portfolio.PROJECTS if s["slug"] == "elmas-istanbul-konaklari")
        page = ProjectPage.objects.get(slug=spec["slug"])
        # Önceki sürümdeki hâli: künye boş, özet önceki metin, editör blok sayısını kendisi girmiş
        page.unit_mix, page.parking_floors, page.started_on, page.block_count = "", None, None, 9
        page.summary = spec["replaces_summary"][1]
        page.save_revision().publish()
        self._rerun()
        page.refresh_from_db()
        self.assertEqual((page.unit_mix, page.parking_floors), ("2+1, 3+1, 4+1, 5+2", 1))
        self.assertEqual(str(page.started_on), "2018-08-10")
        self.assertEqual(page.block_count, 9)  # editörün değeri korunur
        self.assertEqual(page.summary, spec["summary"])

    def test_new_floor_plans_and_gallery_photos(self):
        bah = ProjectPage.objects.get(slug="bahcelievler-konut-projesi")
        self.assertEqual(len(bah.floor_plans), 8)
        rez = ProjectPage.objects.get(slug="istanbul-rezidans-esenyurt")
        tips = [b.value["title"] for b in rez.floor_plans]
        self.assertEqual(tips[0], "Tip 01")
        self.assertEqual(len(tips), 8)
        self.assertEqual(rez.floor_plans[0].value["net_area"], 88)
        self.assertEqual((rez.floors_label, rez.commercial_area, rez.build_years), ("Zemin + 11", 1400, "2017–2019"))
        sen = ProjectPage.objects.get(slug="sen-apartmani")
        self.assertEqual((sen.unit_count, sen.shop_count, sen.build_years), (4, 2, "2013–2014"))

    def test_previous_import_kunye_value_replaced_but_editor_value_kept(self):
        bah = ProjectPage.objects.get(slug="bahcelievler-konut-projesi")
        bah.floors_label = "7 ve 8 kat"  # önceki aktarımın değeri
        bah.save_revision().publish()
        self._rerun()
        bah.refresh_from_db()
        self.assertEqual(bah.floors_label, "2 blok 8, 2 blok 7 kat")
        bah.floors_label = "Editörün yazdığı"
        bah.save_revision().publish()
        self._rerun()
        bah.refresh_from_db()
        self.assertEqual(bah.floors_label, "Editörün yazdığı")
