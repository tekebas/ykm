from django.core.cache import cache
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from apps.leads.choices import LegalTextKind, Status
from apps.leads.models import ConsentRecord, LegalTextVersion, QuoteRequest, StatusEvent, legal_text_hash
from apps.locations.models import District, Neighbourhood

TOKEN = "test-service-token"
NOTICE_BODY = "<p>Aydınlatma metni</p>"
MARKETING_BODY = "<p>Ticari ileti açık rızası</p>"


def payload(**over):
    data = {
        "primary_type": "kat_karsiligi",
        "extra_types": ["riskli_yapi_tespiti", "kat_karsiligi"],
        "district": "kadikoy",
        "neighbourhood": "caferaga",
        "ada": "123",
        "parsel": "4",
        "email": "ayse@example.com",
        "building_type": "apartman",
        "construction_year": "before_2000",
        "floor_count": 5,
        "unit_count": 10,
        "risk_report_status": "yok",
        "applicant_role": "malik",
        "agreement_level": "more_half",
        "full_name": "  Ayşe   Yılmaz ",
        "phone": "0 (532) 123 45 67",
        "kvkk_notice_ack": True,
        "kvkk_notice_hash": legal_text_hash(NOTICE_BODY),
    }
    data.update(over)
    return data


@override_settings(LEADS_SERVICE_TOKEN=TOKEN)
class QuoteRequestApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.kadikoy = District.objects.create(name="Kadıköy", slug="kadikoy", is_served=True)
        cls.sisli = District.objects.create(name="Şişli", slug="sisli", is_served=False)
        cls.moda = Neighbourhood.objects.create(district=cls.kadikoy, name="Caferağa", slug="caferaga")
        LegalTextVersion.objects.create(
            kind=LegalTextKind.AYDINLATMA, version="1", body=NOTICE_BODY, published_at=timezone.now()
        )

    def setUp(self):
        cache.clear()
        self.c = APIClient()
        self.c.credentials(HTTP_AUTHORIZATION=f"Service {TOKEN}", HTTP_X_CLIENT_IP="203.0.113.5")

    def post(self, data, key="k" * 20):
        return self.c.post("/api/v1/quote-requests/", data, format="json", HTTP_IDEMPOTENCY_KEY=key)

    def test_neighbourhood_ada_parsel_email_required(self):
        r = self.post(payload(neighbourhood=None, ada=" ", parsel="", email=""))
        self.assertEqual(r.status_code, 400)
        for f in ("neighbourhood", "ada", "parsel", "email"):
            self.assertIn(f, r.json())

    def test_same_neighbourhood_slug_in_two_districts(self):
        """Canlı hata (12/2026): aynı adlı mahalle başka ilçede de varken MultipleObjectsReturned → 500."""
        other = District.objects.create(name="Üsküdar", slug="uskudar", is_served=True)
        Neighbourhood.objects.create(district=other, name="Caferağa", slug="caferaga")
        r = self.post(payload())
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(QuoteRequest.objects.get().neighbourhood.district, self.kadikoy)
        r = self.post(payload(district="kadikoy", neighbourhood="yok-boyle"), key="z" * 20)
        self.assertEqual(r.status_code, 400)

    def test_creates_request_with_consent_and_audit(self):
        r = self.post(payload())
        self.assertEqual(r.status_code, 201, r.content)
        self.assertRegex(r.json()["public_ref"], r"^KNC-\d{4}-00001$")
        self.assertTrue(r.json()["upload_token"])
        qr = QuoteRequest.objects.get()
        self.assertEqual(qr.phone, "+905321234567")
        self.assertEqual(qr.full_name, "Ayşe Yılmaz")
        self.assertEqual(qr.extra_types, ["riskli_yapi_tespiti"])
        self.assertEqual(qr.status, Status.NEW)
        self.assertGreater(qr.lead_score, 0)
        self.assertNotIn("203.0.113.5", qr.ip_hash)
        self.assertEqual(ConsentRecord.objects.count(), 1)
        self.assertEqual(StatusEvent.objects.filter(request=qr).count(), 1)

    def test_idempotent_retry_returns_same_request(self):
        r1 = self.post(payload())
        r2 = self.post(payload())
        self.assertEqual(r2.status_code, 200)
        self.assertEqual(r1.json()["public_ref"], r2.json()["public_ref"])
        self.assertIsNone(r2.json()["upload_token"])
        self.assertEqual(QuoteRequest.objects.count(), 1)

    def test_requires_service_token(self):
        self.c.credentials()
        self.assertEqual(self.post(payload()).status_code, 403)

    def test_requires_idempotency_key(self):
        self.assertEqual(self.post(payload(), key="").status_code, 400)

    def test_kvkk_ack_required(self):
        r = self.post(payload(kvkk_notice_ack=False))
        self.assertEqual(r.status_code, 400)
        self.assertIn("kvkk_notice_ack", r.json())

    def test_consent_record_stores_text_hash(self):
        self.assertEqual(self.post(payload()).status_code, 201)
        rec = ConsentRecord.objects.get()
        self.assertEqual(rec.text_hash, legal_text_hash(NOTICE_BODY))
        self.assertEqual(rec.text_version.content_hash, rec.text_hash)

    def test_notice_hash_required(self):
        data = payload()
        del data["kvkk_notice_hash"]
        r = self.post(data)
        self.assertEqual(r.status_code, 400)
        self.assertIn("kvkk_notice_hash", r.json())

    def test_stale_notice_returns_409_with_current_versions(self):
        LegalTextVersion.objects.create(
            kind=LegalTextKind.AYDINLATMA, version="2", body="<p>Yeni metin</p>", published_at=timezone.now()
        )
        r = self.post(payload())
        self.assertEqual(r.status_code, 409)
        body = r.json()
        self.assertEqual(body["code"], "legal_text_changed")
        self.assertEqual(body["legal"]["aydinlatma"]["version"], "2")
        self.assertEqual(body["legal"]["aydinlatma"]["content_hash"], legal_text_hash("<p>Yeni metin</p>"))
        self.assertFalse(QuoteRequest.objects.exists())

    def test_marketing_consent_recorded_with_matching_hash(self):
        LegalTextVersion.objects.create(
            kind=LegalTextKind.ACIK_RIZA_PAZARLAMA, version="1", body=MARKETING_BODY, published_at=timezone.now()
        )
        r = self.post(payload(marketing_consent=True, marketing_text_hash=legal_text_hash(MARKETING_BODY)))
        self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(ConsentRecord.objects.count(), 2)
        self.assertTrue(QuoteRequest.objects.get().marketing_consent)

    def test_marketing_consent_with_stale_hash_rejected(self):
        LegalTextVersion.objects.create(
            kind=LegalTextKind.ACIK_RIZA_PAZARLAMA, version="1", body=MARKETING_BODY, published_at=timezone.now()
        )
        r = self.post(payload(marketing_consent=True, marketing_text_hash="0" * 64))
        self.assertEqual(r.status_code, 409)

    def test_marketing_consent_ignored_without_published_text(self):
        r = self.post(payload(marketing_consent=True))
        self.assertEqual(r.status_code, 201, r.content)
        self.assertFalse(QuoteRequest.objects.get().marketing_consent)
        self.assertEqual(ConsentRecord.objects.count(), 1)

    def test_legal_current_endpoint_is_public(self):
        self.c.credentials()
        r = self.c.get("/api/v1/legal/current/")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()["aydinlatma"]["content_hash"], legal_text_hash(NOTICE_BODY))
        self.assertIsNone(r.json()["acik_riza_pazarlama"])

    def test_unserved_district_rejected(self):
        self.assertEqual(self.post(payload(district="sisli")).status_code, 400)

    def test_neighbourhood_must_match_district(self):
        other = District.objects.create(name="Kartal", slug="kartal", is_served=True)
        Neighbourhood.objects.create(district=other, name="Yakacık", slug="yakacik")
        self.assertEqual(self.post(payload(neighbourhood="yakacik")).status_code, 400)
        self.assertEqual(self.post(payload(neighbourhood="caferaga"), key="b" * 20).status_code, 201)

    def test_land_skips_floor_and_unit(self):
        r = self.post(payload(building_type="arsa", floor_count=None, unit_count=None))
        self.assertEqual(r.status_code, 201, r.content)

    def test_short_form_without_building_and_owner_fields(self):
        """Kısa form (12/2026): yapı ve malik alanları gönderilmez; talep yine oluşur, alanlar boş kalır."""
        data = payload()
        for f in (
            "building_type",
            "construction_year",
            "floor_count",
            "unit_count",
            "risk_report_status",
            "applicant_role",
            "agreement_level",
        ):
            data.pop(f, None)
        r = self.post(data)
        self.assertEqual(r.status_code, 201, r.content)
        qr = QuoteRequest.objects.get(public_ref=r.json()["public_ref"])
        self.assertEqual((qr.building_type, qr.agreement_level, qr.unit_count), ("", "", None))

    def test_short_form_still_requires_location(self):
        self.assertEqual(self.post(payload(ada="")).status_code, 400)

    def test_invalid_phone(self):
        self.assertEqual(self.post(payload(phone="12345")).status_code, 400)

    def test_honeypot(self):
        self.assertEqual(self.post(payload(website="http://spam")).status_code, 400)

    def test_no_published_notice_returns_503(self):
        LegalTextVersion.objects.all().delete()
        self.assertEqual(self.post(payload()).status_code, 503)

    def test_duplicate_phone_flagged(self):
        with self.captureOnCommitCallbacks(execute=True):
            self.post(payload())
        with self.captureOnCommitCallbacks(execute=True):
            self.post(payload(), key="c" * 20)
        second = QuoteRequest.objects.order_by("-created_at").first()
        self.assertIsNotNone(second.duplicate_of_id)
        self.assertEqual(second.status, Status.NEW)


class LocationsApiTests(TestCase):
    def test_lists_only_served(self):
        District.objects.create(name="Kadıköy", slug="kadikoy", is_served=True)
        District.objects.create(name="Şişli", slug="sisli", is_served=False)
        r = self.client.get("/api/v1/locations/districts/")
        self.assertEqual([d["slug"] for d in r.json()], ["kadikoy"])
        self.assertIn("max-age", r["Cache-Control"])
        self.assertEqual(r["X-Robots-Tag"], "noindex, nofollow")
