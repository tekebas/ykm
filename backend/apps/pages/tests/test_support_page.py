from django.core.management import call_command
from django.test import TestCase

from apps.pages.models import FlexPage


class SupportPageTests(TestCase):
    def setUp(self):
        call_command("bootstrap_site", "--dev", verbosity=0)

    def test_creates_once_and_keeps_editor_content(self):
        call_command("seed_support_page", verbosity=0)
        page = FlexPage.objects.get(slug="devlet-destekleri")
        self.assertTrue(page.live)
        self.assertIn("8.000 TL", str(page.body))
        page.intro = "Editör metni"
        page.save_revision().publish()
        call_command("seed_support_page", verbosity=0)
        page.refresh_from_db()
        self.assertEqual(page.intro, "Editör metni")
        self.assertEqual(FlexPage.objects.filter(slug="devlet-destekleri").count(), 1)
