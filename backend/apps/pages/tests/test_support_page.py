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

    def test_refresh_skips_editor_edited_page(self):
        from django.contrib.auth import get_user_model

        call_command("seed_support_page", verbosity=0)
        call_command("seed_support_page", "--refresh", verbosity=0)  # seed sürümü: yenilenir
        page = FlexPage.objects.get(slug="devlet-destekleri")
        user = get_user_model().objects.create_user("editor", password="x")
        page.intro = "Editör metni"
        page.save_revision(user=user).publish()
        call_command("seed_support_page", "--refresh", verbosity=0)
        page.refresh_from_db()
        self.assertEqual(page.intro, "Editör metni")


class CalculatorsBlockTests(TestCase):
    def setUp(self):
        call_command("bootstrap_site", "--dev", verbosity=0)
        call_command("seed_guide_content", verbosity=0)

    def test_inserted_once_before_faq(self):
        call_command("add_calculators_block", verbosity=0)
        call_command("add_calculators_block", verbosity=0)
        page = FlexPage.objects.get(slug="kentsel-donusum")
        types = [b.block_type for b in page.body]
        self.assertEqual(types.count("calculators"), 1)
        if "faq" in types:
            self.assertLess(types.index("calculators"), types.index("faq"))
