import logging
from datetime import timedelta

from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone
from huey import crontab
from huey.contrib.djhuey import db_periodic_task, db_task

from . import choices as c
from .models import Attachment, QuoteRequest

log = logging.getLogger(__name__)

MAGIC_SIGNATURES = {
    b"%PDF-": "application/pdf",
    b"\xff\xd8\xff": "image/jpeg",
    b"\x89PNG\r\n\x1a\n": "image/png",
}


def sniff_mime(head: bytes) -> str:
    for sig, mime in MAGIC_SIGNATURES.items():
        if head.startswith(sig):
            return mime
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return "image/webp"
    if head[4:12] in (b"ftypheic", b"ftypheix", b"ftypmif1", b"ftypmsf1"):
        return "image/heic"
    return "application/octet-stream"


@db_task(retries=2, retry_delay=30)
def notify_new_lead(request_id: str):
    qr = QuoteRequest.objects.select_related("district").get(pk=request_id)
    if not settings.LEADS_NOTIFY_EMAILS:
        log.info("Yeni talep %s (bildirim alıcısı tanımlı değil)", qr.public_ref)
        return
    # Kişisel veri e-postaya yazılmaz; panel linki gönderilir.
    send_mail(
        subject=f"Yeni teklif talebi {qr.public_ref} · {qr.district.name} · puan {qr.lead_score}",
        message=(
            f"{qr.get_primary_type_display()} — {qr.district.name}\n"
            f"Panel: {settings.WAGTAILADMIN_BASE_URL}/cms/leads/quoterequest/inspect/{qr.pk}/\n"
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=settings.LEADS_NOTIFY_EMAILS,
    )


@db_task()
def flag_possible_duplicate(request_id: str):
    qr = QuoteRequest.objects.get(pk=request_id)
    since = qr.created_at - timedelta(hours=24)
    prev = (
        QuoteRequest.objects.filter(phone=qr.phone, created_at__gte=since, created_at__lt=qr.created_at)
        .exclude(pk=qr.pk)
        .order_by("created_at")
        .first()
    )
    if prev and qr.duplicate_of_id is None:
        qr.duplicate_of = prev
        qr.save(update_fields=["duplicate_of"])  # durum değişmez; satış ekibi karar verir


@db_task(retries=3, retry_delay=60)
def scan_attachment(attachment_id: str):
    """Sihirli bayt kontrolü. TODO(v1.1): ClamAV (clamd) taraması + Pillow ile EXIF/GPS temizliği."""
    from .storage import read_head_bytes

    att = Attachment.objects.get(pk=attachment_id)
    detected = sniff_mime(read_head_bytes(att.storage_key))
    att.detected_mime = detected
    if detected != att.declared_mime:
        att.scan_status = c.ScanStatus.REJECTED
    else:
        att.scan_status = c.ScanStatus.PENDING  # ClamAV gelene kadar panelde indirilemez
    att.save(update_fields=["detected_mime", "scan_status"])


@db_periodic_task(crontab(minute="*/15"))
def sla_alert():
    """`new` durumunda SLA süresini aşan talepler için uyarı. VARSAYIM: iş saati takvimi yok, düz saat."""
    limit = timezone.now() - timedelta(hours=settings.LEADS_SLA_HOURS)
    late = QuoteRequest.objects.filter(status=c.Status.NEW, created_at__lt=limit).values_list("public_ref", flat=True)
    late = list(late[:50])
    if late and settings.LEADS_NOTIFY_EMAILS:
        send_mail(
            subject=f"SLA: {len(late)} talep yanıtsız",
            message="\n".join(late),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=settings.LEADS_NOTIFY_EMAILS,
        )
