from django.core.management import call_command
from django.test import TestCase

from apps.pages.models import FlexPage


class PagesApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("bootstrap_site", "--dev", verbosity=0)

    def test_find_by_path_and_inactive_blocks_hidden(self):
        page = FlexPage.objects.get(slug="hakkimizda")
        page.body = [
            ("rich_text", {"heading": "Görünür", "body": "<p>a</p>", "is_active": True, "anchor": ""}),
            ("rich_text", {"heading": "Gizli", "body": "<p>b</p>", "is_active": False, "anchor": ""}),
        ]
        page.save_revision().publish()
        r = self.client.get("/api/v2/pages/find/", {"html_path": "/hakkimizda/"}, follow=True)
        self.assertEqual(r.status_code, 200)
        body = r.json()["body"]
        self.assertEqual([b["value"]["heading"] for b in body], ["Görünür"])
        self.assertEqual(r.json()["schema_type"], "AboutPage")

    def test_draft_district_guides_not_public(self):
        r = self.client.get("/api/v2/pages/", {"type": "pages.DistrictGuidePage"})
        self.assertEqual(r.json()["meta"]["total_count"], 0)

    def test_site_info(self):
        r = self.client.get("/api/v1/site/")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(len(r.json()["served_districts"]), 39)  # karar: İstanbul'un tamamı
        self.assertTrue(r.json()["serves_all_istanbul"])

    def test_page_index_excludes_drafts(self):
        r = self.client.get("/api/v1/pages/index/")
        paths = [p["path"] for p in r.json()]
        self.assertIn("/", paths)
        self.assertIn("/kentsel-donusum/istanbul/", paths)
        self.assertFalse(any(p.startswith("/kentsel-donusum/istanbul/kadikoy") for p in paths))
