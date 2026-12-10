import shutil
import tempfile

from django.core.management import call_command
from django.test import TestCase, override_settings

from apps.pages.llm_text import html_to_markdown
from apps.pages.models import DistrictGuidePage, FlexPage, ProjectIndexPage, ProjectPage

MEDIA = tempfile.mkdtemp(prefix="ykm-test-media-")


@override_settings(DEBUG=True, MEDIA_ROOT=MEDIA)
class SeoGeoTests(TestCase):
    """Sitemap/llms.txt/llms-full.txt'nin dayandığı backend uçları."""

    @classmethod
    def setUpTestData(cls):
        call_command("bootstrap_site", "--dev", verbosity=0)
        call_command("seed_demo_content", verbosity=0)
        call_command("seed_guide_content", "--publish", verbosity=0)

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)

    def _index(self):
        return {p["path"]: p for p in self.client.get("/api/v1/pages/index/").json()}

    def test_project_index_noindex_while_only_demo_projects(self):
        idx = self._index()
        self.assertTrue(idx["/projeler/"]["noindex"])
        r = self.client.get("/api/v2/pages/find/", {"html_path": "/projeler/"}, follow=True)
        self.assertTrue(r.json()["noindex"])  # sayfanın <meta robots> kararı da aynı kaynaktan

    def test_project_index_indexable_once_real_project_published(self):
        index = ProjectIndexPage.objects.get()
        real = ProjectPage(title="Gerçek Proje", slug="gercek-proje", summary="Gerçek proje özeti.", is_demo=False)
        index.add_child(instance=real)
        real.save_revision().publish()
        self.assertFalse(ProjectIndexPage.objects.get().effective_noindex)
        idx = self._index()
        self.assertFalse(idx["/projeler/"]["noindex"])
        self.assertFalse(idx["/projeler/gercek-proje/"]["noindex"])

    def test_llms_full_contains_visible_content_only(self):
        pages = self.client.get("/api/v1/pages/llms-full/").json()
        paths = [p["path"] for p in pages]
        self.assertIn("/kentsel-donusum/istanbul/kadikoy/", paths)
        self.assertFalse(any(p.startswith("/projeler/") for p in paths))  # temsili + noindex liste
        kadikoy = next(p for p in pages if p["path"] == "/kentsel-donusum/istanbul/kadikoy/")
        guide = DistrictGuidePage.objects.get(slug="kadikoy")
        self.assertTrue(kadikoy["markdown"].startswith(guide.answer_summary[:40]))
        self.assertIn("## Kaynaklar", kadikoy["markdown"])
        self.assertIn("### ", kadikoy["markdown"])  # SSS soruları alt başlık

    def test_llms_full_skips_inactive_blocks(self):
        page = FlexPage.objects.get(slug="hakkimizda")
        page.body = [
            ("rich_text", {"heading": "Görünür bölüm", "body": "<p>a</p>", "is_active": True, "anchor": ""}),
            ("rich_text", {"heading": "Gizli bölüm", "body": "<p>b</p>", "is_active": False, "anchor": ""}),
        ]
        page.save_revision().publish()
        about = next(p for p in self.client.get("/api/v1/pages/llms-full/").json() if p["path"] == "/hakkimizda/")
        self.assertIn("## Görünür bölüm", about["markdown"])
        self.assertNotIn("Gizli bölüm", about["markdown"])

    def test_noindex_page_excluded_from_llms_full(self):
        FlexPage.objects.filter(slug="sss").update(noindex=True)
        paths = [p["path"] for p in self.client.get("/api/v1/pages/llms-full/").json()]
        self.assertNotIn("/sss/", paths)
        self.assertTrue(self._index()["/sss/"]["noindex"])

    def test_site_info_exposes_logo_and_share_image_keys(self):
        org = self.client.get("/api/v1/site/").json()["organization"]
        self.assertIn("logo", org)
        self.assertIsNone(org["share_image"])


class HtmlToMarkdownTests(TestCase):
    def test_basic_rich_text(self):
        md = html_to_markdown(
            '<h2>Başlık</h2><p>Metin <b>kalın</b> ve <a href="/sss/">bağlantı</a>.</p><ul><li>bir</li><li>iki</li></ul>'
            "<ol><li>ilk</li><li>ikinci</li></ol>"
        )
        self.assertIn("### Başlık", md)
        self.assertIn("Metin **kalın** ve [bağlantı](/sss/).", md)
        self.assertIn("- bir\n- iki", md)
        self.assertIn("1. ilk\n2. ikinci", md)
