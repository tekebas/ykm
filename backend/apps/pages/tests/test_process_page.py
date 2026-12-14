import shutil
import tempfile
from io import StringIO
from pathlib import Path
from unittest import mock

from django.core.management import call_command
from django.test import TestCase, override_settings
from PIL import Image as PILImage

from apps.pages.content import portfolio
from apps.pages.models import FlexPage, HomePage

MEDIA = tempfile.mkdtemp(prefix="ykm-test-media-")
IMAGES = Path(tempfile.mkdtemp(prefix="ykm-test-process-"))


def _fake_images():
    IMAGES.mkdir(parents=True, exist_ok=True)  # önceki sınıfın tearDown'ı silmiş olabilir
    for spec in portfolio.PROJECTS:
        for f in spec["images"] + [pl["image"] for pl in spec.get("floor_plans", [])]:
            PILImage.new("RGB", (160, 120), (120, 110, 100)).save(IMAGES / f, "WEBP")


@override_settings(DEBUG=True, MEDIA_ROOT=MEDIA)
class UpgradeProcessPageTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        _fake_images()
        call_command("bootstrap_site", "--dev", verbosity=0)
        call_command("seed_districts", verbosity=0)
        call_command("seed_demo_content", verbosity=0)
        with mock.patch("apps.pages.management.commands.import_portfolio.IMAGES_DIR", IMAGES):
            call_command("import_portfolio", verbosity=0)
        call_command("seed_guide_content", "--publish", verbosity=0)
        call_command("upgrade_process_page", stdout=StringIO())

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)
        shutil.rmtree(IMAGES, ignore_errors=True)

    def test_blocks_added_and_reviewed_text_kept(self):
        page = FlexPage.objects.get(slug="kentsel-donusum")
        types = [b.block_type for b in page.body]
        self.assertEqual(
            types,
            [
                "rich_text",
                "services",
                "process_steps",
                "featured_projects",
                "faq",
                "district_links",
                "rich_text",
                "cta_banner",
            ],
        )
        self.assertIsNotNone(page.hero_image)
        projects = next(b for b in page.body if b.block_type == "featured_projects").value["projects"]
        self.assertTrue(projects and all(not p.specific.is_demo for p in projects))

    def test_idempotent(self):
        out = StringIO()
        call_command("upgrade_process_page", stdout=out)
        self.assertIn("zaten güncel", out.getvalue())

    def test_api_groups_districts_by_side(self):
        r = self.client.get("/api/v2/pages/find/", {"html_path": "/kentsel-donusum/"}, follow=True)
        data = r.json()
        self.assertIn("fill-1920x900", data["hero_image"]["url"])
        block = next(b for b in data["body"] if b["type"] == "district_links")
        sides = {g["key"]: g["items"] for g in block["value"]["groups"]}
        self.assertEqual(len(sides["avrupa"]) + len(sides["anadolu"]), 39)
        self.assertIn("Kadıköy", [d["name"] for d in sides["anadolu"]])
        self.assertIn("Esenyurt", [d["name"] for d in sides["avrupa"]])


class UpgradeHomePageTests(UpgradeProcessPageTests):
    """Aynı kurulum; ana sayfa projelerle açılır."""

    @classmethod
    def setUpTestData(cls):
        super().setUpTestData()
        call_command("upgrade_home_page", stdout=StringIO())

    def test_home_opens_with_projects(self):
        home = HomePage.objects.first()
        types = [b.block_type for b in home.body]
        self.assertEqual(types[:2], ["hero", "featured_projects"])
        hero = home.body[0].value
        self.assertTrue(hero["projects"] and all(not p.specific.is_demo for p in hero["projects"]))
        out = StringIO()
        call_command("upgrade_home_page", stdout=out)
        self.assertIn("zaten güncel", out.getvalue())

    def test_api_hero_has_project_covers(self):
        r = self.client.get("/api/v2/pages/find/", {"html_path": "/"}, follow=True)
        hero = r.json()["body"][0]["value"]
        self.assertNotIn("show_3d_scene", hero)
        self.assertTrue(all("fill-1600x1000" in p["cover"]["url"] for p in hero["projects"]))
