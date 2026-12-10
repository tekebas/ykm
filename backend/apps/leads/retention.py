"""KVKK saklama ve imha: süresi dolan talepleri anonimleştirir.

Kurallar (süreler ayarlardan; aydınlatma metninin 7. bölümüyle aynı tutulmalı):
* `spam` / `duplicate`: son işlemden LEADS_SPAM_RETENTION_DAYS (30) gün sonra,
* `won` dışındaki tüm talepler (açık kalmış olanlar dahil): son işlemden LEADS_RETENTION_DAYS (730) gün sonra,
* `won` (sözleşmeye dönüşen) talepler otomatik silinmez: sözleşme kayıtlarıyla birlikte mevzuattaki
  süre boyunca saklanır; süre bitince ya da ilgili kişinin silme talebinde `anonymize_lead` ile elle.

Silmek yerine anonimleştirme: talep satırı (ilçe, talep türü, yapı bilgisi, durum, kampanya kaynağı)
istatistik için kalır; kişiyi veya binayı belirleyebilecek her alan boşaltılır, ekler depodan silinir,
serbest metinler (not, aktivite, kapanış nedeni) temizlenir. Bu işlem geri alınamaz.
"""

import logging
from dataclasses import dataclass, field
from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from . import choices as c
from .models import Activity, Attachment, ConsentRecord, QuoteRequest, StatusEvent, UploadToken

log = logging.getLogger(__name__)

ANON_NAME = "Anonim"


class AttachmentDeleteFailed(RuntimeError):
    """Ek depodan silinemedi; talep anonimleştirilmeden bırakılır ve bir sonraki çalıştırmada denenir."""


@dataclass
class PurgeResult:
    anonymized: list[str] = field(default_factory=list)
    failed: list[str] = field(default_factory=list)


def expired_queryset(now=None):
    now = now or timezone.now()
    spam_cutoff = now - timedelta(days=settings.LEADS_SPAM_RETENTION_DAYS)
    cutoff = now - timedelta(days=settings.LEADS_RETENTION_DAYS)
    return (
        QuoteRequest.objects.filter(anonymized_at__isnull=True)
        .exclude(status=c.Status.WON)
        .filter(
            Q(status__in=[c.Status.SPAM, c.Status.DUPLICATE], updated_at__lt=spam_cutoff) | Q(updated_at__lt=cutoff)
        )
        .order_by("updated_at")
    )


def _delete_attachments(qr: QuoteRequest) -> None:
    from . import storage

    for att in Attachment.objects.filter(request=qr):
        try:
            storage.delete(att.storage_key)
        except storage.StorageNotConfigured:
            # Depo hiç yapılandırılmamışsa dosya da yoktur (yükleme 503 döner); yalnız kayıt silinir.
            pass
        except Exception as exc:
            raise AttachmentDeleteFailed(f"{qr.public_ref}: ek {att.pk} silinemedi") from exc
        att.delete()


def anonymize(qr: QuoteRequest, *, reason: str = "retention") -> None:
    """Tek talebi geri dönüşsüz anonimleştirir. Önce dosyalar silinir; biri silinemezse hiçbir alan değişmez."""
    _delete_attachments(qr)
    with transaction.atomic():
        qr = QuoteRequest.objects.select_for_update().get(pk=qr.pk)
        if qr.anonymized_at:
            return
        UploadToken.objects.filter(request=qr).delete()
        Activity.objects.filter(request=qr).delete()
        # Ön teklif rakamları kişisel veri değildir (iş kaydı olarak kalır); müşteri notu ve link kapatılır
        qr.prequotes.update(response_note="", internal_note="")
        StatusEvent.objects.filter(request=qr).update(note="")
        ConsentRecord.objects.filter(request=qr).update(ip_hash="")
        for name in ("phone", "email", "message", "address_text", "ada", "parsel", "closed_reason"):
            setattr(qr, name, "")
        for name in ("ip_hash", "user_agent", "gclid", "referrer", "landing_path"):
            setattr(qr, name, "")
        qr.full_name = ANON_NAME
        qr.neighbourhood = None  # ilçe kalır; mahalle + yapı bilgisi binayı belirleyebilir
        qr.marketing_consent = False
        qr.idempotency_key = f"anon-{qr.pk}"
        qr.anonymized_at = timezone.now()
        qr.save()
        StatusEvent.objects.create(
            request=qr, from_status=qr.status, to_status=qr.status, note=f"Kişisel veriler anonimleştirildi ({reason})"
        )
    log.info("Talep anonimleştirildi: %s (%s)", qr.public_ref, reason)


def purge_expired(*, now=None, dry_run: bool = False, limit: int = 500) -> PurgeResult:
    result = PurgeResult()
    for qr in expired_queryset(now)[:limit]:
        if dry_run:
            result.anonymized.append(qr.public_ref)
            continue
        try:
            anonymize(qr)
            result.anonymized.append(qr.public_ref)
        except AttachmentDeleteFailed:
            log.exception("Saklama süresi dolan talep anonimleştirilemedi")
            result.failed.append(qr.public_ref)
    return result
