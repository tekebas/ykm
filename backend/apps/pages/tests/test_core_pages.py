import re

from django.core.management import call_command
from django.test import TestCase
from wagtail.models import Page

from apps.leads.choices import LegalTextKind
from apps.leads.models import LegalTextVersion, legal_text_hash
from apps.leads.serializers import QuoteRequestCreateSerializer
from apps.pages.models import FlexPage, HomePage, LegalPage

FAKE_NUMBER_PATTERNS = [r"\d+\s*(yıl|proje|daire|konut|müşteri)", r"\d+\+"]


def find(client, path):
    return client.get("/api/v2/pages/find/", {"html_path": path}, follow=True).json()


class CorePagesTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("bootstrap_site", verbosity=0)

    def test_legal_pages_created_and_published(self):
        kinds = set(LegalPage.objects.live().values_list("legal_kind", flat=True))
        self.assertEqual(kinds, {"aydinlatma", "acik_riza_pazarlama", "cerez", "gizlilik"})
        self.assertTrue(all(p.review_status == "pending" for p in LegalPage.objects.all()))
        paths = {p.url_path for p in LegalPage.objects.all()}
        self.assertIn("/home/kvkk/", paths)

    def test_publishing_notice_creates_hashed_version_matching_displayed_text(self):
        page = LegalPage.objects.get(legal_kind="aydinlatma")
        v = LegalTextVersion.current(LegalTextKind.AYDINLATMA)
        self.assertEqual(v.version, "1")
        self.assertEqual(v.source_page_id, page.pk)
        data = find(self.client, "/kvkk/")
        self.assertEqual(legal_text_hash(data["body"]), v.content_hash)
        self.assertEqual(data["text_version"]["content_hash"], v.content_hash)
        self.assertEqual(data["text_version"]["path"], "/kvkk/")

    def test_republish_same_text_keeps_version_and_change_opens_new_one(self):
        page = LegalPage.objects.get(legal_kind="aydinlatma")
        page.save_revision().publish()
        self.assertEqual(LegalTextVersion.objects.filter(kind=LegalTextKind.AYDINLATMA).count(), 1)
        page.body += "<p>Ek madde.</p>"
        page.save_revision().publish()
        versions = LegalTextVersion.objects.filter(kind=LegalTextKind.AYDINLATMA)
        self.assertEqual(versions.count(), 2)
        self.assertEqual(LegalTextVersion.current(LegalTextKind.AYDINLATMA).version, "2")

    def test_cookie_and_privacy_pages_do_not_create_consent_versions(self):
        self.assertFalse(LegalTextVersion.objects.exclude(kind__in=["aydinlatma", "acik_riza_pazarlama"]).exists())
        self.assertIsNone(find(self.client, "/cerez-politikasi/")["text_version"])

    def test_notice_mentions_every_field_the_wizard_collects(self):
        """Aydınlatma metni sihirbazın gerçekten topladığı veri gruplarıyla uyumlu kalmalı."""
        body = LegalPage.objects.get(legal_kind="aydinlatma").body.lower()
        expected = {
            "full_name": "ad soyad",
            "phone": "telefon",
            "email": "e-posta",
            # Kısa formda (12/2026) sorulmayan alanlar: metin bunları "formun önceki sürümü" cümlesinde anar
            "preferred_channel": "iletişim tercihi",
            "preferred_time": "iletişim tercihi",
            "message": "mesaj",
            "district": "ilçe",
            "neighbourhood": "mahalle",
            "ada": "ada",
            "parsel": "parsel",
            "address_text": "iletişim tercihi, adres",
            "building_type": "yapı ve malik bilgileri",
            "construction_year": "yapı ve malik bilgileri",
            "floor_count": "yapı ve malik bilgileri",
            "unit_count": "yapı ve malik bilgileri",
            "risk_report_status": "yapı ve malik bilgileri",
            "occupancy_permit": "yapı ve malik bilgileri",
            "primary_type": "talep türü",
            "extra_types": "talep türü",
            "applicant_role": "yapı ve malik bilgileri",
            "owner_count": "yapı ve malik bilgileri",
            "agreement_level": "yapı ve malik bilgileri",
            "has_contractor_offer": "yapı ve malik bilgileri",
            "utm_source": "utm",
            "utm_medium": "utm",
            "utm_campaign": "utm",
            "gclid": "reklam tıklama kimliği",
            "landing_path": "forma ulaştığınız sayfa",
            "referrer": "yönlendiren sayfa",
            "entry_district": "forma ulaştığınız sayfa",
            "marketing_consent": "açık rıza",
            "kvkk_notice_ack": "onay",
            "kvkk_notice_hash": "parmak izi",
            "marketing_text_hash": "parmak izi",
            "website": None,  # bal küpü (bot tuzağı), kişisel veri değil
        }
        fields = set(QuoteRequestCreateSerializer.Meta.fields)
        self.assertEqual(fields - set(expected), set(), "Sihirbaza yeni alan eklendi: aydınlatma metnini güncelleyin")
        for field, phrase in expected.items():
            if phrase:
                self.assertIn(phrase, body, f"{field} için '{phrase}' aydınlatma metninde yok")
        for phrase in ("hash", "tarayıcı bilgisi", "turnstile", "gps", "tapu", "m. 11", "9. madde"):
            self.assertIn(phrase, body)

    def test_org_details_rendered_into_legal_text(self):
        body = LegalPage.objects.get(legal_kind="aydinlatma").body
        self.assertIn("0212 854 17 90", body)
        self.assertIn("Esenyurt/İstanbul", body)
        self.assertNotIn("{org_", body)

    def test_about_and_contact_filled_without_invented_numbers(self):
        for slug, schema in (("hakkimizda", "AboutPage"), ("iletisim", "ContactPage")):
            page = FlexPage.objects.get(slug=slug)
            self.assertEqual(page.schema_type, schema)
            self.assertTrue(len(page.body))
            self.assertTrue(page.live)
            # Kuruluş yılı (1992) firmanın verdiği bilgidir; uydurma rakam taramasının dışında tutulur
            text = (str(page.body.raw_data) + page.intro).replace("1992 yılında", "").replace("1992'den", "")
            for pat in FAKE_NUMBER_PATTERNS:
                self.assertIsNone(re.search(pat, text, re.I), f"{slug}: uydurma rakam şüphesi ({pat})")
        about = find(self.client, "/hakkimizda/")
        types = [b["type"] for b in about["body"]]
        self.assertIn("process_steps", types)
        self.assertIn("cta_banner", types)
        contact = find(self.client, "/iletisim/")
        self.assertIn("faq", [b["type"] for b in contact["body"]])

    def test_idempotent_and_keeps_editor_content(self):
        page = FlexPage.objects.get(slug="hakkimizda")
        page.body = [("rich_text", {"heading": "Editör", "body": "<p>x</p>", "is_active": True, "anchor": ""})]
        page.save_revision().publish()
        legal = LegalPage.objects.get(legal_kind="cerez")
        legal.body = "<p>Editörün metni</p>"
        legal.save_revision().publish()
        call_command("seed_core_pages", verbosity=0)
        page.refresh_from_db()
        legal.refresh_from_db()
        self.assertEqual(page.body[0].value["heading"], "Editör")
        self.assertEqual(legal.body, "<p>Editörün metni</p>")
        self.assertEqual(LegalPage.objects.count(), 4)
        self.assertEqual(LegalTextVersion.objects.filter(kind=LegalTextKind.AYDINLATMA).count(), 1)

    def test_old_empty_kvkk_flexpage_is_replaced(self):
        LegalPage.objects.get(legal_kind="aydinlatma").delete()
        home = HomePage.objects.get()
        home.add_child(instance=FlexPage(slug="kvkk", title="KVKK Aydınlatma Metni"))
        call_command("seed_core_pages", verbosity=0)
        kvkk = Page.objects.get(url_path="/home/kvkk/").specific
        self.assertIsInstance(kvkk, LegalPage)


class AnalyticsTextRefreshTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("bootstrap_site", verbosity=0)

    def test_old_no_analytics_text_replaced_editor_text_kept(self):
        cerez = LegalPage.objects.get(legal_kind="cerez")
        cerez.body = "<p>Sitemizde analiz (istatistik) çerezi kullanılmamaktadır.</p>"
        cerez.save_revision().publish()
        gizlilik = LegalPage.objects.get(legal_kind="gizlilik")
        gizlilik.body = "<p>Avukatımızın yazdığı metin.</p>"
        gizlilik.save_revision().publish()
        call_command("seed_core_pages", "--analytics", verbosity=0)
        cerez.refresh_from_db()
        gizlilik.refresh_from_db()
        self.assertIn("Google Analytics 4", cerez.body)
        self.assertIn("Çerez tercihleri", cerez.body)
        self.assertEqual(gizlilik.body, "<p>Avukatımızın yazdığı metin.</p>")
        # ikinci çalıştırma bir şey değiştirmez
        rev = cerez.latest_revision_id
        call_command("seed_core_pages", "--analytics", verbosity=0)
        cerez.refresh_from_db()
        self.assertEqual(cerez.latest_revision_id, rev)

    def test_pre_consent_mode_text_refreshed(self):
        """Canlıdaki 12/2026 metni (Consent Mode öncesi) yenilenir."""
        from apps.pages.content.legal import CEREZ, GIZLILIK

        old_cerez = (
            CEREZ.replace('<p>"Kabul et" derseniz, sitenin', "<p>Onay verirseniz, sitenin").split(
                "<p>Ziyaret istatistiği için"
            )[0]
            + "<p>Onay verirseniz, sitenin hangi sayfalarının okunduğunu</p>"
        )
        old_gizlilik = "<p>Ziyaret istatistiği (Google Analytics) yalnızca çerez bandında onay verirseniz çalışır;</p>"
        for kind, body in (("cerez", old_cerez), ("gizlilik", old_gizlilik)):
            page = LegalPage.objects.get(legal_kind=kind)
            page.body = body
            page.save_revision().publish()
        call_command("seed_core_pages", "--analytics", verbosity=0)
        self.assertIn("Google Consent Mode", LegalPage.objects.get(legal_kind="cerez").body)
        self.assertIn("çerezsiz, anonim", LegalPage.objects.get(legal_kind="gizlilik").body)
        self.assertTrue(GIZLILIK)
