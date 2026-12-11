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
    for spec in portfolio.PROJECTS:
        for f in spec["images"]:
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

    def test_real_projects_published_without_unverified_facts(self):
        real = ProjectPage.objects.live().filter(is_demo=False)
        self.assertEqual({p.slug for p in real}, {s["slug"] for s in portfolio.PROJECTS})
        for p in real:
            self.assertFalse(p.noindex)
            self.assertEqual(p.status, "")
            self.assertIsNone(p.unit_count)
            self.assertIsNone(p.delivered_on)
            self.assertIsNotNone(p.cover_image)
        esenyurt = real.get(slug="istanbul-rezidans-esenyurt")
        self.assertEqual(esenyurt.district.name, "Esenyurt")
        gallery = esenyurt.gallery[0].value["images"]
        self.assertEqual(len(gallery), 3)

    def test_yenibosna_first_with_video_and_visualization_note(self):
        index = ProjectIndexPage.objects.get()
        first = index.get_children().live().first().specific
        self.assertEqual(first.slug, "yenibosna-kentsel-donusum-projesi")
        self.assertTrue(first.is_visualization)
        self.assertEqual(first.video_url, "/video/yenibosna-kentsel-donusum.mp4")
        self.assertIsNone(first.district)
        captions = {i["caption"] for i in first.gallery[0].value["images"]}
        self.assertEqual(captions, {"Görselleştirme"})
        # Liste API'si (order verilmeden) ağaç sırasını izler → Yenibosna başta
        r = self.client.get("/api/v2/pages/", {"type": "pages.ProjectPage", "fields": "video_url"})
        self.assertEqual(r.json()["items"][0]["meta"]["slug"], first.slug)
        home = HomePage.objects.get()
        featured = next(b for b in home.body if b.block_type == "featured_projects")
        self.assertEqual(featured.value["projects"][0].pk, first.pk)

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
        self.assertEqual(data["status"], "")
        self.assertEqual(data["photo_count"], 3)

    def test_listing_has_wide_cover_and_photo_count(self):
        r = self.client.get(
            "/api/v2/pages/", {"type": "pages.ProjectPage", "fields": "cover_wide,photo_count", "order": "title"}
        )
        items = {i["title"]: i for i in r.json()["items"]}
        self.assertEqual(items["Elmas İstanbul Konakları"]["photo_count"], 4)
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
