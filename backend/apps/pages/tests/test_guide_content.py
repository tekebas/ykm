import re

from django.core.management import call_command
from django.test import TestCase

from apps.pages.content import guides as C
from apps.pages.models import DistrictGuidePage, DistrictIndexPage, FlexPage


def find(client, path):
    return client.get("/api/v2/pages/find/", {"html_path": path}, follow=True)


class GuideContentDraftTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("bootstrap_site", "--dev", verbosity=0)
        call_command("seed_guide_content", verbosity=0)

    def test_default_is_draft_live_untouched(self):
        sss = FlexPage.objects.get(slug="sss")
        self.assertEqual(len(sss.body), 0)  # canlı sürüm boş kalır
        self.assertTrue(sss.has_unpublished_changes)
        self.assertEqual(len(sss.get_latest_revision_as_object().body), 6)
        self.assertFalse(DistrictGuidePage.objects.live().exists())

    def test_all_eight_guides_drafted(self):
        guides = DistrictGuidePage.objects.all()
        self.assertEqual(guides.count(), len(C.DISTRICTS))
        for g in guides:
            latest = g.get_latest_revision_as_object()
            self.assertFalse(latest.answer_summary.startswith("TASLAK"))


class GuideContentPublishTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("bootstrap_site", "--dev", verbosity=0)
        call_command("seed_guide_content", "--publish", verbosity=0)

    def test_guides_published_with_faq_and_sources(self):
        for spec in C.DISTRICTS:
            data = find(self.client, f"/kentsel-donusum/istanbul/{spec['slug']}/").json()
            self.assertEqual(data["district"]["slug"], spec["slug"])
            self.assertIn(spec["name"], data["answer_summary"])
            self.assertIn("salt çoğunluk", data["answer_summary"])
            faq = data["faq"][0]["value"]["items"]
            self.assertGreaterEqual(len(faq), 4)
            self.assertIn("mevzuat.gov.tr", data["sources"])
            self.assertLessEqual(len(data["meta"]["search_description"]), 160)

    def test_locative_suffix(self):
        self.assertEqual(C.locative("Kartal"), "Kartal'da")
        self.assertEqual(C.locative("Kadıköy"), "Kadıköy'de")
        self.assertEqual(C.locative("Bahçelievler"), "Bahçelievler'de")
        self.assertEqual(C.locative("Üsküdar"), "Üsküdar'da")

    def test_process_page_steps_and_faq(self):
        data = find(self.client, "/kentsel-donusum/").json()
        types = [b["type"] for b in data["body"]]
        self.assertIn("process_steps", types)
        self.assertIn("faq", types)
        self.assertEqual(data["schema_type"], "Service")

    def test_sss_page_is_faqpage(self):
        data = find(self.client, "/sss/").json()
        self.assertEqual(data["schema_type"], "FAQPage")
        self.assertEqual(sum(b["type"] == "faq" for b in data["body"]), 4)

    def test_no_invented_figures_or_outdated_majority(self):
        """Firma rakamı/uydurma süre yok; eski 'üçte iki' kuralı güncel kural gibi yazılmamış."""
        pages = [
            FlexPage.objects.get(slug="kentsel-donusum"),
            FlexPage.objects.get(slug="sss"),
            *DistrictGuidePage.objects.all(),
        ]
        for p in pages:
            text = str(p.body) + str(getattr(p, "faq", "")) + getattr(p, "answer_summary", "")
            self.assertNotRegex(text, r"\d+\s*-\s*\d+\s*(ay|hafta)")  # tipik süre aralığı vaat edilmez
            for m in re.finditer(r"üçte iki", text):
                self.assertIn("üçte ikiden", text[m.start() : m.end() + 3])  # yalnız "üçte ikiden ... indirildi"

    def test_index_listing_and_idempotent(self):
        self.assertTrue(DistrictIndexPage.objects.get().intro)
        r = self.client.get("/api/v1/pages/index/")
        guides = [p for p in r.json() if p["type"] == "DistrictGuidePage"]
        self.assertEqual(len(guides), len(C.DISTRICTS))
        self.assertTrue(all(not p["noindex"] for p in guides))
        call_command("seed_guide_content", "--publish", verbosity=0)
        self.assertEqual(DistrictGuidePage.objects.count(), len(C.DISTRICTS))

    def test_editor_content_not_overwritten(self):
        g = DistrictGuidePage.objects.get(slug="kadikoy")
        g.answer_summary = "Editör metni"
        g.save_revision().publish()
        call_command("seed_guide_content", "--publish", verbosity=0)
        g.refresh_from_db()
        self.assertEqual(g.answer_summary, "Editör metni")
