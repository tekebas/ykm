from django.core.management import call_command
from django.test import TestCase
from wagtail.models import Locale, Page

from apps.pages.content import guides as C
from apps.pages.content.i18n.districts import district_segments
from apps.pages.i18n_sync import load_dictionary, segment_id
from apps.pages.models import DistrictGuidePage


class TranslationDictionaryTests(TestCase):
    def test_district_segments_cover_both_languages(self):
        en, ar = district_segments("en"), district_segments("ar")
        self.assertEqual(set(en), set(ar))
        self.assertGreater(len(en), 39 * 10)
        for text in list(en.values())[:50] + list(ar.values())[:50]:
            self.assertTrue(text.strip())

    def test_slugs_are_ascii_and_shared(self):
        data = load_dictionary("ar")
        self.assertEqual(data["slugs"]["/kentsel-donusum/"], "urban-transformation")
        for path, slug in data["slugs"].items():
            self.assertRegex(slug, r"^[a-z0-9-]+$", path)

    def test_segment_id_ignores_outer_whitespace(self):
        self.assertEqual(segment_id(" Kentsel dönüşüm "), segment_id("Kentsel dönüşüm"))


class SyncTranslationsTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("bootstrap_site", "--dev", verbosity=0)
        call_command("seed_guide_content", "--publish", verbosity=0)
        call_command("sync_translations", verbosity=0, stdout=open("/dev/null", "w"))

    def test_guides_translated_with_english_slugs(self):
        for lang in ("en", "ar"):
            locale = Locale.objects.get(language_code=lang)
            guides = DistrictGuidePage.objects.filter(locale=locale)
            self.assertEqual(guides.count(), len(C.DISTRICTS), lang)
            bakirkoy = guides.get(slug="bakirkoy")
            self.assertTrue(bakirkoy.live, lang)
            self.assertTrue(bakirkoy.url_path.endswith("/urban-transformation/istanbul/bakirkoy/"), bakirkoy.url_path)
            self.assertNotIn("salt çoğunluk", bakirkoy.answer_summary)

    def test_arabic_title_is_arabic(self):
        page = DistrictGuidePage.objects.get(locale__language_code="ar", slug="kadikoy")
        self.assertRegex(page.title, r"[\u0600-\u06FF]")

    def test_rerun_is_idempotent(self):
        before = Page.objects.count()
        call_command("sync_translations", verbosity=0, stdout=open("/dev/null", "w"))
        self.assertEqual(Page.objects.count(), before)
