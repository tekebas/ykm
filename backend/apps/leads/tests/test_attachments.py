import socket
import struct
import threading
from datetime import timedelta
from io import BytesIO

import boto3
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.test import TestCase, override_settings
from django.utils import timezone
from moto import mock_aws
from PIL import Image
from rest_framework.test import APIClient

from apps.leads import storage
from apps.leads.choices import ActivityType, LegalTextKind, ScanStatus
from apps.leads.models import Activity, Attachment, LegalTextVersion, UploadToken
from apps.leads.scanning import clamav_scan, strip_image_metadata
from apps.leads.tasks import purge_abandoned_uploads
from apps.locations.models import District, Neighbourhood

from .test_api import NOTICE_BODY, TOKEN, payload

BUCKET = "ykm-test-private"
S3_SETTINGS = {
    "S3_PRIVATE_BUCKET": BUCKET,
    "STORAGES": {
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
        "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
        "leads_private": {
            "BACKEND": "storages.backends.s3.S3Storage",
            "OPTIONS": {
                "endpoint_url": None,
                "region_name": "eu-central-1",
                "access_key": "test",
                "secret_key": "test",
                "bucket_name": BUCKET,
            },
        },
    },
}

EICAR_MARKER = b"EICAR-TEST"


class FakeClamd:
    """clamd INSTREAM protokolünü konuşan küçük sunucu; içerikte EICAR_MARKER varsa 'FOUND' döner."""

    def __init__(self):
        self.sock = socket.socket()
        self.sock.bind(("127.0.0.1", 0))
        self.sock.listen()
        self.port = self.sock.getsockname()[1]
        self.thread = threading.Thread(target=self._serve, daemon=True)
        self.thread.start()

    def _recv_exact(self, conn, n):
        buf = b""
        while len(buf) < n:
            chunk = conn.recv(n - len(buf))
            if not chunk:
                raise ConnectionError
            buf += chunk
        return buf

    def _serve(self):
        while True:
            try:
                conn, _ = self.sock.accept()
            except OSError:
                return
            with conn:
                assert self._recv_exact(conn, 10) == b"zINSTREAM\0"
                data = b""
                while True:
                    (n,) = struct.unpack("!L", self._recv_exact(conn, 4))
                    if n == 0:
                        break
                    data += self._recv_exact(conn, n)
                reply = b"stream: Eicar-Test-Signature FOUND\0" if EICAR_MARKER in data else b"stream: OK\0"
                conn.sendall(reply)

    def close(self):
        self.sock.close()


def jpeg_with_gps() -> bytes:
    img = Image.new("RGB", (40, 30), "red")
    exif = Image.Exif()
    exif[0x010F] = "TelefonMarkasi"  # Make
    exif[0x8825] = {1: "N", 2: (41.0, 0.0, 0.0)}  # GPSInfo
    out = BytesIO()
    img.save(out, "JPEG", exif=exif)
    return out.getvalue()


@mock_aws
@override_settings(LEADS_SERVICE_TOKEN=TOKEN, **S3_SETTINGS)
class AttachmentFlowTests(TestCase):
    @classmethod
    def setUpClass(cls):
        super().setUpClass()
        cls.clamd = FakeClamd()

    @classmethod
    def tearDownClass(cls):
        cls.clamd.close()
        super().tearDownClass()

    @classmethod
    def setUpTestData(cls):
        d = District.objects.create(name="Kadıköy", slug="kadikoy", is_served=True)
        Neighbourhood.objects.create(district=d, name="Caferağa", slug="caferaga")
        LegalTextVersion.objects.create(
            kind=LegalTextKind.AYDINLATMA, version="1", body=NOTICE_BODY, published_at=timezone.now()
        )

    def setUp(self):
        cache.clear()
        storage._client.cache_clear()
        self.s3 = boto3.client("s3", region_name="eu-central-1")
        self.s3.create_bucket(Bucket=BUCKET, CreateBucketConfiguration={"LocationConstraint": "eu-central-1"})
        self.c = APIClient()
        self.c.credentials(HTTP_AUTHORIZATION=f"Service {TOKEN}", HTTP_X_CLIENT_IP="203.0.113.9")
        r = self.c.post("/api/v1/quote-requests/", payload(), format="json", HTTP_IDEMPOTENCY_KEY="a" * 20)
        self.assertEqual(r.status_code, 201, r.content)
        self.ref, self.token = r.json()["public_ref"], r.json()["upload_token"]

    def tearDown(self):
        storage._client.cache_clear()

    # --- yardımcılar ---
    def presign(self, content_type="image/jpeg", token=None, **over):
        body = {
            "upload_token": token or self.token,
            "kind": "photo",
            "file_name": "bina.jpg",
            "content_type": content_type,
            "size": 1000,
            **over,
        }
        return self.c.post(f"/api/v1/quote-requests/{self.ref}/attachments/presign/", body, format="json")

    def upload_and_complete(self, data: bytes, content_type="image/jpeg", stored_type=None):
        r = self.presign(content_type)
        self.assertEqual(r.status_code, 201, r.content)
        att_id = r.json()["attachment_id"]
        key = r.json()["upload"]["fields"]["key"]
        # Tarayıcının imzalı POST'unu taklit et
        self.s3.put_object(Bucket=BUCKET, Key=key, Body=data, ContentType=stored_type or content_type)
        with self.captureOnCommitCallbacks(execute=True):
            r = self.c.post(
                f"/api/v1/quote-requests/{self.ref}/attachments/{att_id}/complete/",
                {"upload_token": self.token},
                format="json",
            )
        return r, Attachment.objects.get(pk=att_id)

    def clamd_settings(self):
        return override_settings(CLAMAV_HOST="127.0.0.1", CLAMAV_PORT=self.clamd.port, CLAMAV_TIMEOUT=5)

    # --- testler ---
    def test_clean_image_is_scanned_and_exif_stripped(self):
        with self.clamd_settings():
            r, att = self.upload_and_complete(jpeg_with_gps())
        self.assertEqual(r.status_code, 200, r.content)
        att.refresh_from_db()
        self.assertEqual(att.scan_status, ScanStatus.CLEAN)
        self.assertEqual(att.scan_detail, "EXIF temizlendi")
        self.assertEqual(len(att.sha256), 64)
        stored = self.s3.get_object(Bucket=BUCKET, Key=att.storage_key)["Body"].read()
        with Image.open(BytesIO(stored)) as img:
            self.assertEqual(len(img.getexif()), 0)
        self.assertTrue(att.is_downloadable)

    def test_infected_file_is_deleted(self):
        with self.clamd_settings():
            _, att = self.upload_and_complete(b"%PDF-1.4 " + EICAR_MARKER, content_type="application/pdf")
        att.refresh_from_db()
        self.assertEqual(att.scan_status, ScanStatus.INFECTED)
        self.assertIn("Eicar", att.scan_detail)
        self.assertEqual(self.s3.list_objects_v2(Bucket=BUCKET).get("KeyCount"), 0)
        self.assertFalse(att.is_downloadable)

    def test_mime_mismatch_rejected(self):
        with self.clamd_settings():
            _, att = self.upload_and_complete(b"MZ\x90\x00 bu bir exe", content_type="image/png")
        att.refresh_from_db()
        self.assertEqual(att.scan_status, ScanStatus.REJECTED)
        self.assertEqual(att.detected_mime, "application/octet-stream")

    @override_settings(CLAMAV_HOST="")
    def test_without_scanner_stays_locked(self):
        _, att = self.upload_and_complete(b"%PDF-1.7 temiz", content_type="application/pdf")
        att.refresh_from_db()
        self.assertEqual(att.scan_status, ScanStatus.PENDING)
        self.assertFalse(att.is_downloadable)

    def test_complete_rejects_wrong_stored_type(self):
        r, att = self.upload_and_complete(b"%PDF-1.7", content_type="application/pdf", stored_type="text/html")
        self.assertEqual(r.status_code, 400)
        self.assertIsNone(Attachment.objects.get(pk=att.pk).uploaded_at)

    def test_expired_token_rejected(self):
        UploadToken.objects.update(expires_at=timezone.now() - timedelta(minutes=1))
        self.assertEqual(self.presign().status_code, 400)

    def test_wrong_token_rejected(self):
        self.assertEqual(self.presign(token="yanlis-token").status_code, 400)

    def test_disallowed_type_rejected(self):
        self.assertEqual(self.presign(content_type="text/html").status_code, 400)

    def test_file_limit(self):
        UploadToken.objects.update(remaining_files=1)
        self.assertEqual(self.presign().status_code, 201)
        self.assertEqual(self.presign().status_code, 400)

    def test_admin_download_only_when_clean(self):
        admin = get_user_model().objects.create_superuser("yonetici", "y@example.com", "x")
        self.client.force_login(admin)
        with self.clamd_settings():
            _, clean = self.upload_and_complete(b"%PDF-1.7 temiz", content_type="application/pdf")
        r = self.client.get(f"/cms/leads/attachments/{clean.pk}/download/")
        self.assertEqual(r.status_code, 302)
        self.assertIn(clean.storage_key, r["Location"])
        self.assertTrue(Activity.objects.filter(request=clean.request, type=ActivityType.DOWNLOAD).exists())

        Attachment.objects.filter(pk=clean.pk).update(scan_status=ScanStatus.PENDING)
        self.assertEqual(self.client.get(f"/cms/leads/attachments/{clean.pk}/download/").status_code, 404)

        # Panel sayfası belgeler bölümünü gösterir
        page = self.client.get(f"/cms/leads/quoterequest/edit/{clean.request.pk}/")
        self.assertContains(page, "Tarama bitmeden açılamaz")

    def test_purge_abandoned_uploads(self):
        r = self.presign()
        key = r.json()["upload"]["fields"]["key"]
        self.s3.put_object(Bucket=BUCKET, Key=key, Body=b"x")
        Attachment.objects.update(created_at=timezone.now() - timedelta(hours=3))
        purge_abandoned_uploads.call_local()
        self.assertFalse(Attachment.objects.exists())
        self.assertEqual(self.s3.list_objects_v2(Bucket=BUCKET).get("KeyCount"), 0)


class HelperTests(TestCase):
    def test_content_disposition_is_safe(self):
        cd = storage.content_disposition('tapu"\r\nX-Evil: 1;.pdf')
        self.assertNotIn("\r", cd)
        self.assertNotIn("\n", cd)
        self.assertEqual(cd.count('"'), 2)
        self.assertIn("filename*=UTF-8''", cd)

    def test_turkish_filename(self):
        self.assertIn("filename*=UTF-8''%C5%9Fi%C5%9Fli", storage.content_disposition("şişli.pdf"))

    def test_strip_png_keeps_pixels(self):
        out = BytesIO()
        Image.new("RGB", (5, 5), "blue").save(out, "PNG")
        cleaned = strip_image_metadata(out.getvalue(), "image/png")
        with Image.open(BytesIO(cleaned)) as img:
            self.assertEqual(img.size, (5, 5))

    @override_settings(CLAMAV_HOST="127.0.0.1", CLAMAV_PORT=1, CLAMAV_TIMEOUT=1)
    def test_scanner_unavailable_raises(self):
        from apps.leads.scanning import ScannerUnavailable

        with self.assertRaises(ScannerUnavailable):
            clamav_scan(b"x")
