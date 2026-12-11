import shutil
import tempfile

from django.core.management import CommandError, call_command
from django.test import TestCase, override_settings

from apps.pages.models import HomePage, ProjectPage

MEDIA = tempfile.mkdtemp(prefix="ykm-test-media-")


@override_settings(DEBUG=True, MEDIA_ROOT=MEDIA)
class DemoContentTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("bootstrap_site", "--dev", verbosity=0)
        call_command("seed_demo_content", verbosity=0)

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)

    def test_projects_are_marked_demo_and_noindex(self):
        projects = ProjectPage.objects.live()
        self.assertEqual(projects.count(), 6)
        self.assertTrue(all(p.is_demo and p.noindex for p in projects))
        self.assertEqual({p.status for p in projects}, {"ongoing", "completed", "planned"})

    def test_idempotent(self):
        call_command("seed_demo_content", verbosity=0)
        self.assertEqual(ProjectPage.objects.count(), 6)

    def test_home_has_hero_and_featured_projects(self):
        r = self.client.get("/api/v2/pages/find/", {"html_path": "/"}, follow=True)
        body = r.json()["body"]
        types = [b["type"] for b in body]
        self.assertEqual(types[0], "hero")
        self.assertNotIn("show_3d_scene", body[0]["value"])  # 3D sahne kaldırıldı
        self.assertIn("services", types)
        featured = next(b for b in body if b["type"] == "featured_projects")["value"]["projects"]
        self.assertEqual(len(featured), 3)
        self.assertTrue(all(p["is_demo"] for p in featured))

    def test_demo_projects_excluded_from_index_listing(self):
        r = self.client.get("/api/v1/pages/index/")
        demo = [p for p in r.json() if p["type"] == "ProjectPage"]
        self.assertTrue(demo and all(p["noindex"] for p in demo))

    def test_editor_content_not_overwritten(self):
        home = HomePage.objects.get()
        home.body = [("rich_text", {"heading": "Editör", "body": "<p>x</p>", "is_active": True, "anchor": ""})]
        home.save_revision().publish()
        call_command("seed_demo_content", verbosity=0)
        home.refresh_from_db()
        self.assertEqual(home.body[0].value["heading"], "Editör")

    @override_settings(DEBUG=False)
    def test_refuses_without_debug(self):
        with self.assertRaises(CommandError):
            call_command("seed_demo_content", verbosity=0)

    def test_organization_filled_from_firm_site_and_no_fake_stats(self):
        from apps.core.models import OrganizationSettings

        org = OrganizationSettings.load()
        self.assertEqual(org.phone, "+902128541790")
        self.assertEqual(org.as_dict()["address"]["city"], "İstanbul")
        self.assertIsNone(org.founding_year)
        r = self.client.get("/api/v2/pages/find/", {"html_path": "/"}, follow=True)
        self.assertNotIn("stats", [b["type"] for b in r.json()["body"]])

    def test_organization_editor_values_kept(self):
        from apps.core.models import OrganizationSettings

        org = OrganizationSettings.load()
        org.phone = "+905550000000"
        org.save()
        call_command("seed_demo_content", verbosity=0)
        self.assertEqual(OrganizationSettings.load().phone, "+905550000000")
