from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from django.core.exceptions import PermissionDenied
from django.test import TestCase

from apps.leads import services
from apps.leads.choices import Status
from apps.leads.models import QuoteRequest, StatusEvent
from apps.locations.models import District


def make_request(**kw):
    d, _ = District.objects.get_or_create(name="Kadıköy", slug="kadikoy", defaults={"is_served": True})
    defaults = dict(
        public_ref=f"KNC-T-{QuoteRequest.objects.count() + 1}",
        primary_type="kat_karsiligi",
        district=d,
        building_type="apartman",
        construction_year="before_2000",
        risk_report_status="yok",
        applicant_role="malik",
        agreement_level="all",
        full_name="Test",
        phone="+905321234567",
        idempotency_key=f"key-{QuoteRequest.objects.count() + 1}" * 3,
    )
    defaults.update(kw)
    return QuoteRequest.objects.create(**defaults)


class TransitionTests(TestCase):
    def setUp(self):
        User = get_user_model()
        self.sales = User.objects.create_user("satis", password="x" * 12)
        self.manager = User.objects.create_user("yonetici", password="x" * 12)
        self.manager.user_permissions.add(Permission.objects.get(codename="reopen_quoterequest"))
        self.manager = User.objects.get(pk=self.manager.pk)

    def test_happy_path_and_first_response(self):
        qr = make_request()
        services.transition(qr, Status.CONTACTED, actor=self.sales)
        self.assertIsNotNone(qr.first_response_at)
        first = qr.first_response_at
        for s in (Status.QUALIFIED, Status.SITE_VISIT, Status.PROPOSAL, Status.WON):
            services.transition(qr, s, actor=self.sales)
        qr.refresh_from_db()
        self.assertEqual(qr.status, Status.WON)
        self.assertEqual(qr.first_response_at, first)
        self.assertEqual(StatusEvent.objects.filter(request=qr).count(), 5)

    def test_illegal_transition(self):
        qr = make_request()
        with self.assertRaises(services.TransitionError):
            services.transition(qr, Status.WON, actor=self.sales)

    def test_close_requires_reason(self):
        qr = make_request(status=Status.CONTACTED)
        with self.assertRaises(services.TransitionError):
            services.transition(qr, Status.DISQUALIFIED, actor=self.sales)
        services.transition(qr, Status.DISQUALIFIED, actor=self.sales, note="Hizmet bölgesi dışı")
        self.assertEqual(qr.closed_reason, "Hizmet bölgesi dışı")

    def test_reopen_needs_permission(self):
        qr = make_request(status=Status.LOST, closed_reason="fiyat")
        with self.assertRaises(PermissionDenied):
            services.transition(qr, Status.CONTACTED, actor=self.sales)
        services.transition(qr, Status.CONTACTED, actor=self.manager, note="Müşteri geri döndü")
        self.assertEqual(qr.status, Status.CONTACTED)

    def test_won_is_terminal(self):
        self.assertEqual(services.allowed_next(Status.WON), [])
