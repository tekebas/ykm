from datetime import timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core import mail
from django.core.cache import cache
from django.core.management import call_command
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from apps.leads import prequote
from apps.leads.choices import PreQuoteStatus as P
from apps.leads.choices import SendChannel, Status
from apps.leads.estimate import build_estimate
from apps.leads.models import DistrictQuoteParameter, PreQuote, PreQuoteLine, PreQuoteSettings
from apps.leads.retention import anonymize
from apps.locations.models import District

from .test_transitions import make_request

TOKEN = "test-service-token"


def configure_general(**kw):
    s = PreQuoteSettings.load()
    values = dict(
        construction_cost_per_m2=Decimal("30000"),
        soft_cost_percent=Decimal("10"),
        avg_gross_area_per_unit=Decimal("100"),
        area_gain_percent=Decimal("50"),
        owner_share_percent=Decimal("45"),
        construction_months=24,
        rent_support_monthly=Decimal("20000"),
        rent_support_months=24,
    )
    values.update(kw)
    for k, v in values.items():
        setattr(s, k, v)
    s.save()
    return s


class EstimateTests(TestCase):
    def test_no_parameters_means_no_numbers(self):
        qr = make_request(unit_count=10)
        est = build_estimate(qr, PreQuoteSettings.load(), None)
        self.assertIsNone(est.projected_area)
        self.assertIsNone(est.build_cost)
        self.assertIn("İnşaat birim maliyeti", est.missing)
        self.assertIn("Maliklere kalan pay (%)", est.missing)

    def test_kat_karsiligi_uses_district_override(self):
        qr = make_request(unit_count=10)
        general = configure_general()
        dparam = DistrictQuoteParameter.objects.get(district=qr.district)
        dparam.owner_share_percent = Decimal("50")
        dparam.save()
        est = build_estimate(qr, general, dparam)
        self.assertEqual(est.existing_area, Decimal("1000"))
        self.assertEqual(est.projected_area, Decimal("1500"))
        self.assertEqual(est.owner_share_percent, Decimal("50"))
        self.assertEqual(est.owner_area_per_unit, Decimal("75"))
        self.assertEqual(est.params["owner_share_percent"].source, "ilçe")
        self.assertEqual(est.params["area_gain_percent"].source, "genel")
        self.assertEqual(est.build_cost, Decimal("49500000"))  # 1500 × 30000 × 1.10

    def test_applicant_area_beats_default(self):
        qr = make_request(unit_count=4, avg_unit_area_m2=150, primary_type="anahtar_teslim")
        est = build_estimate(qr, configure_general(), None)
        self.assertEqual(est.existing_area, Decimal("600"))
        priced = [ln for ln in est.lines if ln.unit_price is not None]
        self.assertEqual(priced[0].unit_price, Decimal("7425000"))  # 900 × 30000 × 1.1 / 4

    def test_risk_assessment_has_no_auto_price(self):
        qr = make_request(primary_type="riskli_yapi_tespiti", unit_count=6)
        est = build_estimate(qr, configure_general(), None)
        self.assertTrue(all(ln.unit_price is None for ln in est.lines))


class DistrictParameterTests(TestCase):
    def test_seed_creates_one_row_per_district(self):
        call_command("seed_districts")
        call_command("seed_prequote_parameters")
        self.assertEqual(DistrictQuoteParameter.objects.count(), District.objects.count())
        self.assertEqual(District.objects.count(), 39)
        call_command("seed_prequote_parameters")  # idempotent
        self.assertEqual(DistrictQuoteParameter.objects.count(), 39)
        self.assertFalse(DistrictQuoteParameter.objects.filter(owner_share_percent__isnull=False).exists())


def _ensure_param_rows():
    call_command("seed_prequote_parameters", verbosity=0)


@override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend", LEADS_NOTIFY_EMAILS=[])
class PreQuoteFlowTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_superuser("satis", "s@example.com", "x" * 12)
        self.qr = make_request(unit_count=10, email="musteri@example.com")
        _ensure_param_rows()
        configure_general()

    def test_draft_send_locks_and_moves_lead_to_proposal(self):
        pq = prequote.create_draft(self.qr, actor=self.user)
        self.assertEqual(pq.number, f"{self.qr.public_ref}-T1")
        self.assertEqual(pq.status, P.DRAFT)
        self.assertEqual(pq.owner_share_percent, Decimal("45"))
        self.assertTrue(pq.lines.exists())
        prequote.send(pq, via=SendChannel.EMAIL, actor=self.user, email_to="musteri@example.com", message="Merhaba")
        pq.refresh_from_db()
        self.qr.refresh_from_db()
        self.assertEqual(pq.status, P.SENT)
        self.assertIn("bağlayıcı değildir", pq.disclaimer)
        self.assertEqual(self.qr.status, Status.PROPOSAL)
        self.assertIsNotNone(self.qr.first_response_at)
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].attachments[0][2], "application/pdf")
        self.assertIn(pq.access_key, mail.outbox[0].body)
        with self.assertRaises(prequote.PreQuoteError):
            prequote.send(pq, via=SendChannel.WHATSAPP, actor=self.user)

    def test_smtp_failure_keeps_draft(self):
        pq = prequote.create_draft(self.qr, actor=self.user)
        with override_settings(EMAIL_BACKEND="apps.leads.tests.test_prequote.BrokenBackend"):
            with self.assertRaises(OSError):
                prequote.send(pq, via=SendChannel.EMAIL, actor=self.user, email_to="musteri@example.com")
        pq.refresh_from_db()
        self.qr.refresh_from_db()
        self.assertEqual(pq.status, P.DRAFT)
        self.assertEqual(self.qr.status, Status.NEW)

    def test_revise_withdraws_previous_and_copies_lines(self):
        pq = prequote.create_draft(self.qr, actor=self.user)
        prequote.send(pq, via=SendChannel.WHATSAPP, actor=self.user)
        new = prequote.revise(pq, actor=self.user)
        pq.refresh_from_db()
        self.assertEqual(pq.status, P.WITHDRAWN)
        self.assertEqual(new.version, 2)
        self.assertEqual(new.status, P.DRAFT)
        self.assertNotEqual(new.access_key, pq.access_key)
        self.assertEqual(new.lines.count(), pq.lines.count())
        self.assertIsNone(prequote.get_public(pq.access_key))

    def test_line_amount_and_total(self):
        pq = prequote.create_draft(self.qr, actor=self.user)
        pq.lines.all().delete()
        PreQuoteLine.objects.create(prequote=pq, label="Proje", quantity=Decimal("2"), unit_price=Decimal("1500.50"))
        PreQuoteLine.objects.create(prequote=pq, label="Bilgi")
        self.assertEqual(PreQuote.objects.get(pk=pq.pk).total, Decimal("3001.00"))

    def test_expire_overdue(self):
        pq = prequote.create_draft(self.qr, actor=self.user)
        prequote.send(pq, via=SendChannel.PHONE, actor=self.user)
        PreQuote.objects.filter(pk=pq.pk).update(valid_until=timezone.localdate() - timedelta(days=1))
        self.assertEqual(prequote.expire_overdue(), 1)
        self.assertEqual(PreQuote.objects.get(pk=pq.pk).status, P.EXPIRED)

    def test_anonymized_lead_hides_link(self):
        pq = prequote.create_draft(self.qr, actor=self.user)
        prequote.send(pq, via=SendChannel.WHATSAPP, actor=self.user)
        anonymize(self.qr)
        self.assertIsNone(prequote.get_public(pq.access_key))


class BrokenBackend:
    def __init__(self, *a, **kw):
        pass

    def send_messages(self, messages):
        raise OSError("SMTP kapalı")


@override_settings(LEADS_SERVICE_TOKEN=TOKEN, LEADS_NOTIFY_EMAILS=[])
class PreQuotePublicApiTests(TestCase):
    def setUp(self):
        cache.clear()
        self.user = get_user_model().objects.create_superuser("satis", "s@example.com", "x" * 12)
        self.qr = make_request(unit_count=10, full_name="Ayşe Yılmaz")
        _ensure_param_rows()
        configure_general()
        self.pq = prequote.create_draft(self.qr, actor=self.user)
        self.pq.internal_note = "GİZLİ NOT"
        self.pq.save()
        self.c = APIClient()
        self.c.credentials(HTTP_AUTHORIZATION=f"Service {TOKEN}", HTTP_X_CLIENT_IP="203.0.113.9")

    def url(self, suffix=""):
        return f"/api/v1/prequotes/{self.pq.access_key}/{suffix}"

    def test_draft_is_not_public(self):
        self.assertEqual(self.c.get(self.url()).status_code, 404)

    def test_requires_service_token(self):
        prequote.send(self.pq, via=SendChannel.WHATSAPP, actor=self.user)
        self.assertEqual(APIClient().get(self.url()).status_code, 403)

    def test_view_respond_pdf(self):
        prequote.send(self.pq, via=SendChannel.WHATSAPP, actor=self.user)
        r = self.c.get(self.url())
        self.assertEqual(r.status_code, 200)
        data = r.json()
        self.assertEqual(data["customer_first_name"], "Ayşe")
        self.assertTrue(data["can_respond"])
        self.assertNotIn("GİZLİ", r.content.decode())
        self.assertNotIn("estimate_snapshot", data)
        # GET görüntülenme saymaz (link önizleme botları)
        self.assertEqual(PreQuote.objects.get(pk=self.pq.pk).view_count, 0)
        self.assertEqual(self.c.post(self.url("viewed/")).status_code, 204)
        self.assertEqual(PreQuote.objects.get(pk=self.pq.pk).status, P.VIEWED)

        pdf = self.c.get(self.url("pdf/"))
        self.assertEqual(pdf.status_code, 200)
        self.assertTrue(pdf.content.startswith(b"%PDF-"))

        r = self.c.post(self.url("respond/"), {"accepted": True, "note": "Görüşelim"}, format="json")
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.json()["status"], P.ACCEPTED)
        self.assertFalse(r.json()["can_respond"])
        r = self.c.post(self.url("respond/"), {"accepted": False}, format="json")
        self.assertEqual(r.status_code, 409)

    def test_expired_cannot_respond(self):
        prequote.send(self.pq, via=SendChannel.WHATSAPP, actor=self.user)
        PreQuote.objects.filter(pk=self.pq.pk).update(valid_until=timezone.localdate() - timedelta(days=1))
        self.assertEqual(self.c.get(self.url()).json()["status"], "expired")
        r = self.c.post(self.url("respond/"), {"accepted": True}, format="json")
        self.assertEqual(r.status_code, 409)


@override_settings(
    EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend",
    STORAGES={
        "default": {"BACKEND": "django.core.files.storage.InMemoryStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
    },
)
class PreQuoteAdminTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_superuser("yonetici", "y@example.com", "x" * 12)
        self.client.force_login(self.user)
        self.qr = make_request(unit_count=8)
        _ensure_param_rows()

    def test_create_edit_send_from_panel(self):
        lead_page = self.client.get(f"/cms/leads/quoterequest/edit/{self.qr.pk}/")
        self.assertContains(lead_page, "Ön teklif hazırla")
        r = self.client.post(f"/cms/leads/prequote-actions/new/{self.qr.pk}/")
        pq = PreQuote.objects.get()
        self.assertRedirects(r, f"/cms/leads/prequote/edit/{pq.pk}/", fetch_redirect_response=False)
        edit = self.client.get(f"/cms/leads/prequote/edit/{pq.pk}/")
        self.assertContains(edit, "Eksik parametre")
        self.assertContains(edit, "Müşteriye gönder")
        self.assertEqual(self.client.get(f"/cms/leads/prequote-actions/{pq.pk}/pdf/").status_code, 200)
        send_page = self.client.get(f"/cms/leads/prequote-actions/{pq.pk}/send/")
        self.assertContains(send_page, "wa.me/905321234567")
        PreQuoteLine.objects.create(prequote=pq, label="Kalem")
        r = self.client.post(f"/cms/leads/prequote-actions/{pq.pk}/send/", {"via": "whatsapp", "message": ""})
        self.assertEqual(r.status_code, 302)
        pq.refresh_from_db()
        self.assertEqual(pq.status, P.SENT)
        self.assertContains(self.client.get(f"/cms/leads/prequote/edit/{pq.pk}/"), "Yeni sürüm aç")

    def test_district_parameters_and_settings_pages(self):
        r = self.client.get("/cms/leads/district-parameters/")
        self.assertEqual(r.status_code, 200)
        self.assertContains(r, self.qr.district.name)
        r = self.client.get("/cms/settings/leads/prequotesettings/", follow=True)
        self.assertContains(r, "İnşaat birim maliyeti")
