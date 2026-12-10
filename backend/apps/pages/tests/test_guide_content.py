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

    def test_all_guides_drafted(self):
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
        self.assertEqual(C.locative("Fatih"), "Fatih'te")
        self.assertEqual(C.locative("Beşiktaş"), "Beşiktaş'ta")
        self.assertEqual(C.locative("Pendik"), "Pendik'te")
        self.assertEqual(C.locative("Esenyurt"), "Esenyurt'ta")
        self.assertEqual(C.locative("Beyoğlu"), "Beyoğlu'nda")
        self.assertEqual(C.locative("Şile"), "Şile'de")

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


class AllIstanbulCoverageTests(TestCase):
    """Firma İstanbul'un tamamında çalışıyor: 39 ilçenin her biri için özgün rehber."""

    def test_every_istanbul_district_has_a_unique_guide(self):
        from apps.locations.management.commands.seed_districts import ISTANBUL_DISTRICTS, tr_slug

        slugs = [d["slug"] for d in C.DISTRICTS]
        self.assertEqual(len(slugs), len(set(slugs)))
        self.assertEqual(sorted(slugs), sorted(tr_slug(n) for n in ISTANBUL_DISTRICTS))
        for field in ("summary", "focus"):
            values = [d[field] for d in C.DISTRICTS]
            self.assertEqual(len(values), len(set(values)), field)
        notes = [n for d in C.DISTRICTS for n in d["notes"]]
        self.assertEqual(len(notes), len(set(notes)))
        for d in C.DISTRICTS:
            self.assertIn(d["name"], d["summary"])
            self.assertIn("salt çoğunluk", d["summary"])
            self.assertGreaterEqual(len(d["notes"]), 3)
            self.assertGreaterEqual(len(d["extra_faq"]), 1)
            self.assertTrue(d["municipality"][1].startswith("https://"))
            self.assertLessEqual(len(C.district_search_description(d)), 160, d["slug"])

    def test_neighbours_are_valid_and_every_district_has_some(self):
        slugs = {d["slug"] for d in C.DISTRICTS}
        for slug, ns in C.NEIGHBOURS.items():
            self.assertIn(slug, slugs)
            self.assertTrue(set(ns) <= slugs, slug)
            self.assertNotIn(slug, ns)
        for slug in slugs:
            self.assertTrue(C.nearby_slugs(slug), slug)
        self.assertIn("kadikoy", C.nearby_slugs("atasehir"))
        self.assertIn("atasehir", C.nearby_slugs("kadikoy"))  # simetrik

    def test_no_invented_figures_in_wave2(self):
        for d in C.DISTRICTS:
            text = d["summary"] + "".join(d["notes"]) + "".join(a for _, a in d["extra_faq"])
            self.assertNotRegex(text, r"\d+\s*(TL|lira|%|yüzde)", d["slug"])
            self.assertNotIn("üçte iki", text)


class NearbyGuidesApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("bootstrap_site", "--dev", verbosity=0)
        call_command("seed_guide_content", "--publish", verbosity=0)

    def test_nearby_guides_link_only_live_guides(self):
        data = find(self.client, "/kentsel-donusum/istanbul/kadikoy/").json()
        nearby = {g["slug"]: g for g in data["nearby_guides"]}
        self.assertIn("atasehir", nearby)
        self.assertEqual(nearby["atasehir"]["path"], "/kentsel-donusum/istanbul/atasehir/")
        DistrictGuidePage.objects.get(slug="atasehir").unpublish()
        data = find(self.client, "/kentsel-donusum/istanbul/kadikoy/").json()
        self.assertNotIn("atasehir", {g["slug"] for g in data["nearby_guides"]})


class ApproveReviewedContentTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("bootstrap_site", "--dev", verbosity=0)
        call_command("seed_guide_content", verbosity=0)  # taslak

    def test_publishes_guides_and_marks_legal_reviewed_without_new_text_version(self):
        from apps.leads.models import LegalTextVersion
        from apps.pages.models import LegalPage

        versions = list(LegalTextVersion.objects.values_list("kind", "version"))
        call_command("approve_reviewed_content", "--reviewed-on", "2026-12-10", verbosity=0)
        self.assertEqual(DistrictGuidePage.objects.live().count(), len(C.DISTRICTS))
        for g in DistrictGuidePage.objects.all():
            self.assertEqual(str(g.last_reviewed), "2026-12-10")
            self.assertFalse(g.has_unpublished_changes)
        sss = FlexPage.objects.get(slug="sss")
        self.assertEqual(len(sss.body), 6)
        for p in LegalPage.objects.all():
            self.assertEqual(p.review_status, "reviewed")
            self.assertEqual(str(p.last_reviewed), "2026-12-10")
        self.assertEqual(list(LegalTextVersion.objects.values_list("kind", "version")), versions)

    def test_legal_page_with_pending_draft_is_skipped(self):
        from apps.pages.models import LegalPage

        page = LegalPage.objects.get(legal_kind="cerez")
        page.body = page.body + "<p>Editör taslağı</p>"
        page.save_revision()
        call_command("approve_reviewed_content", verbosity=0, stderr=__import__("io").StringIO())
        page.refresh_from_db()
        self.assertEqual(page.review_status, "pending")
