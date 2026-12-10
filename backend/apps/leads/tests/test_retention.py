from datetime import timedelta
from unittest import mock

import boto3
from django.core.management import call_command
from django.test import TestCase, override_settings
from django.utils import timezone
from moto import mock_aws

from apps.leads import storage
from apps.leads.choices import ActivityType, AttachmentKind, LegalTextKind, Status
from apps.leads.models import Activity, Attachment, ConsentRecord, LegalTextVersion, QuoteRequest, StatusEvent
from apps.leads.retention import ANON_NAME, anonymize, purge_expired
from apps.leads.tasks import purge_expired_leads

from .test_attachments import BUCKET, S3_SETTINGS
from .test_transitions import make_request


def age(qr: QuoteRequest, days: int) -> QuoteRequest:
    """updated_at auto_now olduğu için doğrudan UPDATE ile yaşlandırılır."""
    QuoteRequest.objects.filter(pk=qr.pk).update(updated_at=timezone.now() - timedelta(days=days))
    qr.refresh_from_db()
    return qr


@override_settings(LEADS_RETENTION_DAYS=730, LEADS_SPAM_RETENTION_DAYS=30)
class RetentionRuleTests(TestCase):
    def test_selects_by_status_and_age(self):
        fresh = make_request()
        old_open = age(make_request(), 731)
        old_lost = age(make_request(status=Status.LOST, closed_reason="Fiyat; Ayşe Hanım aradı"), 800)
        old_won = age(make_request(status=Status.WON), 2000)
        spam_31 = age(make_request(status=Status.SPAM), 31)
        spam_10 = age(make_request(status=Status.SPAM), 10)
        dup_40 = age(make_request(status=Status.DUPLICATE), 40)

        result = purge_expired()

        self.assertCountEqual(
            result.anonymized, [old_open.public_ref, old_lost.public_ref, spam_31.public_ref, dup_40.public_ref]
        )
        for qr in (fresh, old_won, spam_10):
            qr.refresh_from_db()
            self.assertIsNone(qr.anonymized_at)
            self.assertNotEqual(qr.full_name, ANON_NAME)
        # İkinci çalıştırma aynı talebe dokunmaz
        self.assertEqual(purge_expired().anonymized, [])

    def test_dry_run_changes_nothing(self):
        qr = age(make_request(), 900)
        self.assertEqual(purge_expired(dry_run=True).anonymized, [qr.public_ref])
        qr.refresh_from_db()
        self.assertIsNone(qr.anonymized_at)

    def test_anonymize_clears_personal_fields_keeps_statistics(self):
        qr = make_request(
            email="a@example.com",
            message="Daire 5, Ayşe Yılmaz",
            address_text="Moda Cd. No 1",
            ada="123",
            parsel="45",
            ip_hash="h" * 64,
            user_agent="UA",
            gclid="g",
            referrer="https://ref",
            landing_path="/x/",
            utm_source="google",
            marketing_consent=True,
        )
        legal = LegalTextVersion.objects.create(kind=LegalTextKind.AYDINLATMA, version="1", body="x")
        ConsentRecord.objects.create(request=qr, text_version=legal, granted=True, ip_hash="h" * 64)
        Activity.objects.create(request=qr, type=ActivityType.NOTE, body="Ayşe Hanım'ın kızı aradı")
        StatusEvent.objects.create(request=qr, to_status=Status.NEW, note="Telefon 0532...")

        anonymize(qr)
        qr.refresh_from_db()

        self.assertEqual(qr.full_name, ANON_NAME)
        for name in ("phone", "email", "message", "address_text", "ada", "parsel", "ip_hash", "user_agent", "gclid"):
            self.assertEqual(getattr(qr, name), "", name)
        self.assertFalse(qr.marketing_consent)
        self.assertIsNotNone(qr.anonymized_at)
        self.assertEqual((qr.district.slug, qr.primary_type, qr.utm_source), ("kadikoy", "kat_karsiligi", "google"))
        self.assertFalse(Activity.objects.filter(request=qr).exists())
        self.assertFalse(StatusEvent.objects.filter(request=qr, note__contains="0532").exists())
        self.assertTrue(StatusEvent.objects.filter(request=qr, note__startswith="Kişisel veriler").exists())
        self.assertEqual(ConsentRecord.objects.get(request=qr).ip_hash, "")

    def test_periodic_task_runs(self):
        qr = age(make_request(status=Status.SPAM), 45)
        purge_expired_leads.call_local()
        qr.refresh_from_db()
        self.assertIsNotNone(qr.anonymized_at)

    def test_anonymize_lead_command(self):
        qr = make_request(status=Status.WON)
        call_command("anonymize_lead", qr.public_ref, "--yes")
        qr.refresh_from_db()
        self.assertEqual(qr.full_name, ANON_NAME)


@mock_aws
@override_settings(**S3_SETTINGS, LEADS_RETENTION_DAYS=730)
class RetentionAttachmentTests(TestCase):
    def setUp(self):
        storage._client.cache_clear()
        self.s3 = boto3.client("s3", region_name="eu-central-1")
        self.s3.create_bucket(Bucket=BUCKET, CreateBucketConfiguration={"LocationConstraint": "eu-central-1"})

    def tearDown(self):
        storage._client.cache_clear()

    def _attach(self, qr, key):
        self.s3.put_object(Bucket=BUCKET, Key=key, Body=b"%PDF-1.4")
        return Attachment.objects.create(
            request=qr,
            kind=AttachmentKind.TAPU,
            storage_key=key,
            original_name="tapu.pdf",
            declared_mime="application/pdf",
        )

    def test_files_are_deleted_from_bucket(self):
        qr = age(make_request(), 900)
        self._attach(qr, "leads/a/tapu.pdf")
        purge_expired()
        self.assertEqual(self.s3.list_objects_v2(Bucket=BUCKET).get("KeyCount"), 0)
        self.assertFalse(Attachment.objects.filter(request=qr).exists())

    def test_storage_failure_leaves_lead_untouched(self):
        qr = age(make_request(), 900)
        self._attach(qr, "leads/b/tapu.pdf")
        with mock.patch.object(storage, "delete", side_effect=OSError("bağlantı yok")):
            result = purge_expired()
        self.assertEqual(result.failed, [qr.public_ref])
        qr.refresh_from_db()
        self.assertIsNone(qr.anonymized_at)
        self.assertNotEqual(qr.full_name, ANON_NAME)
