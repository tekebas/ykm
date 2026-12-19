import hashlib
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


@db_task(retries=2, retry_delay=60)
def notify_new_lead(request_id: str):
    """Ekibe (LEADS_NOTIFY_EMAILS) ve e-posta verdiyse başvuru sahibine antetli bildirim (bkz. emails.py)."""
    from .emails import build_messages

    qr = QuoteRequest.objects.select_related("district", "neighbourhood").get(pk=request_id)
    msgs = build_messages(qr)
    if not msgs:
        log.info("Yeni talep %s (bildirim alıcısı tanımlı değil)", qr.public_ref)
        return
    for m in msgs:
        m.send()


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


@db_task(retries=5, retry_delay=120)
def scan_attachment(attachment_id: str):
    """Sihirli bayt → ClamAV → (görselse) EXIF/GPS temizliği → `clean`.

    Yalnız `clean` olan ek panelde indirilebilir. Tarayıcıya ulaşılamazsa görev yeniden denenir;
    denemeler biterse ek `pending` kalır ve `rescan_pending_attachments` tekrar kuyruğa alır.
    """
    from . import scanning, storage

    att = Attachment.objects.filter(pk=attachment_id, uploaded_at__isnull=False).first()
    if att is None or att.scan_status != c.ScanStatus.PENDING:
        return

    data = storage.get_bytes(att.storage_key)
    att.detected_mime = sniff_mime(data[:64])
    if att.detected_mime != att.declared_mime:
        _reject(att, c.ScanStatus.REJECTED, f"Dosya türü uyuşmuyor ({att.detected_mime})")
        return

    if not scanning.clamav_configured():
        log.warning("ClamAV yapılandırılmamış; ek %s taranamadı, panelde kilitli kalacak", att.pk)
        att.save(update_fields=["detected_mime"])
        return
    result = scanning.clamav_scan(data)  # ScannerUnavailable → Huey yeniden dener
    if not result.clean:
        log.warning("Zararlı ek silindi: %s (%s)", att.pk, result.signature)
        _reject(att, c.ScanStatus.INFECTED, result.signature)
        return

    detail = ""
    if att.detected_mime in scanning.STRIPPABLE:
        try:
            cleaned = scanning.strip_image_metadata(data, att.detected_mime)
        except scanning.ImageRejected:
            _reject(att, c.ScanStatus.REJECTED, "Görsel açılamadı")
            return
        storage.put_bytes(att.storage_key, cleaned, att.detected_mime)
        data = cleaned
        detail = "EXIF temizlendi"
    elif att.detected_mime == "image/heic":
        detail = "HEIC: konum bilgisi temizlenmedi"  # VARSAYIM: pillow-heif eklenene kadar

    att.size = len(data)
    att.sha256 = hashlib.sha256(data).hexdigest()
    att.scan_status = c.ScanStatus.CLEAN
    att.scan_detail = detail
    att.scanned_at = timezone.now()
    att.save(update_fields=["detected_mime", "size", "sha256", "scan_status", "scan_detail", "scanned_at"])


def _reject(att: Attachment, status: str, detail: str):
    """Reddedilen/zararlı dosya depoda tutulmaz (veri minimizasyonu); kayıt denetim için kalır."""
    from . import storage

    try:
        storage.delete(att.storage_key)
    except Exception:
        log.exception("Ek silinemedi: %s", att.pk)
    att.scan_status = status
    att.scan_detail = detail[:200]
    att.scanned_at = timezone.now()
    att.save(update_fields=["detected_mime", "scan_status", "scan_detail", "scanned_at"])


@db_periodic_task(crontab(minute="*/30"))
def rescan_pending_attachments():
    """clamd kesintisinden sonra takılı kalan ekleri yeniden kuyruğa al."""
    from .scanning import clamav_configured

    if not clamav_configured():
        return
    cutoff = timezone.now() - timedelta(minutes=15)
    ids = Attachment.objects.filter(
        scan_status=c.ScanStatus.PENDING, uploaded_at__isnull=False, uploaded_at__lt=cutoff
    ).values_list("pk", flat=True)[:200]
    for pk in ids:
        scan_attachment(str(pk))


@db_periodic_task(crontab(minute="7"))
def purge_abandoned_uploads():
    """İmza alınıp hiç tamamlanmayan yüklemeleri (yarım kalan dosyalar) depodan ve veritabanından sil."""
    from . import storage

    cutoff = timezone.now() - timedelta(hours=2)
    for att in Attachment.objects.filter(uploaded_at__isnull=True, created_at__lt=cutoff)[:500]:
        try:
            storage.delete(att.storage_key)
        except storage.StorageNotConfigured:
            return
        except Exception:
            log.exception("Yarım ek silinemedi: %s", att.pk)
            continue
        att.delete()


@db_periodic_task(crontab(minute="*/15"))
def sla_alert():
    """`new` durumunda SLA süresini aşan talepleri günlüğe yazar. E-posta GÖNDERMEZ (12/2026: her 15 dakikada
    aynı uyarının gelmesi istenmedi; yeni talep e-postası zaten anında gidiyor)."""
    limit = timezone.now() - timedelta(hours=settings.LEADS_SLA_HOURS)
    late = list(
        QuoteRequest.objects.filter(status=c.Status.NEW, created_at__lt=limit).values_list("public_ref", flat=True)[:50]
    )
    if late:
        log.info("SLA: %d talep yanıtsız: %s", len(late), ", ".join(late))


@db_periodic_task(crontab(hour="3", minute="20"))
def purge_expired_leads():
    """KVKK saklama/imha: süresi dolan talepleri her gece anonimleştir (bkz. apps.leads.retention)."""
    from .retention import purge_expired

    result = purge_expired()
    if result.anonymized or result.failed:
        log.info("Saklama süresi: %d anonimleştirildi, %d başarısız", len(result.anonymized), len(result.failed))

    # İmar sorguları (ad, telefon, e-posta): teklif talepleriyle aynı süre sonunda silinir
    from datetime import timedelta

    from django.conf import settings
    from django.utils import timezone

    from apps.zoning.models import ZoningQuery

    cutoff = timezone.now() - timedelta(days=settings.LEADS_RETENTION_DAYS)
    deleted, _ = ZoningQuery.objects.filter(created_at__lt=cutoff).delete()
    if deleted:
        log.info("Saklama süresi: %d imar sorgusu silindi", deleted)


@db_task(retries=2, retry_delay=30)
def notify_prequote_response(prequote_id: str):
    from .models import PreQuote

    pq = PreQuote.objects.select_related("request", "request__district").get(pk=prequote_id)
    if not settings.LEADS_NOTIFY_EMAILS:
        log.info("Ön teklif yanıtı %s: %s (bildirim alıcısı yok)", pq.number, pq.status)
        return
    # Kişisel veri ve müşteri notu e-postaya yazılmaz; panel linki gönderilir.
    send_mail(
        subject=f"Ön teklif yanıtı {pq.number} · {pq.get_status_display()} · {pq.request.district.name}",
        message=f"Panel: {settings.WAGTAILADMIN_BASE_URL}/cms/leads/prequote/edit/{pq.pk}/\n",
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=settings.LEADS_NOTIFY_EMAILS,
    )


@db_periodic_task(crontab(hour="0", minute="15"))
def expire_prequotes():
    """Geçerlilik tarihi geçen gönderilmiş ön teklifleri 'Süresi doldu' yap."""
    from .prequote import expire_overdue

    n = expire_overdue()
    if n:
        log.info("%d ön teklifin süresi doldu", n)
