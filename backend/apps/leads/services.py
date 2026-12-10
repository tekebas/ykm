"""İş kuralları. Durum yalnız transition() ile değişir; view/admin doğrudan status yazmaz."""

import hashlib
import hmac
import secrets
from datetime import timedelta

from django.conf import settings
from django.core.exceptions import PermissionDenied, ValidationError
from django.db import transaction
from django.utils import timezone

from . import choices as c
from .legal import LegalTextChanged
from .models import ConsentRecord, LegalTextVersion, QuoteRequest, RefCounter, StatusEvent, UploadToken

S = c.Status

ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    S.NEW: {S.CONTACTED, S.SPAM, S.DUPLICATE},
    # Ön teklif saha ziyaretinden önce de gönderilebilir (apps.leads.prequote.send)
    S.CONTACTED: {S.QUALIFIED, S.PROPOSAL, S.DISQUALIFIED},
    S.QUALIFIED: {S.SITE_VISIT, S.PROPOSAL, S.DISQUALIFIED},
    S.SITE_VISIT: {S.PROPOSAL, S.DISQUALIFIED},
    S.PROPOSAL: {S.WON, S.LOST},
    S.WON: set(),
    S.LOST: {S.CONTACTED},  # yeniden açma: yetkili rol
    S.DISQUALIFIED: {S.CONTACTED},  # yeniden açma: yetkili rol
    S.SPAM: {S.NEW},  # geri alma
    S.DUPLICATE: {S.NEW},
}
REOPEN_FROM = {S.LOST, S.DISQUALIFIED}
NEEDS_REASON = {S.LOST, S.DISQUALIFIED}

UPLOAD_TOKEN_TTL = timedelta(hours=24)
MAX_FILES_PER_REQUEST = 10


class TransitionError(ValidationError):
    pass


def allowed_next(status: str) -> list[str]:
    return sorted(ALLOWED_TRANSITIONS.get(status, set()))


@transaction.atomic
def transition(request: QuoteRequest, to: str, actor=None, note: str = "") -> QuoteRequest:
    qr = QuoteRequest.objects.select_for_update().get(pk=request.pk)
    frm = qr.status
    if to not in ALLOWED_TRANSITIONS.get(frm, set()):
        raise TransitionError(f"{frm} → {to} geçişine izin yok")
    if frm in REOPEN_FROM and (actor is None or not actor.has_perm("leads.reopen_quoterequest")):
        raise PermissionDenied("Kapalı talebi yeniden açma yetkiniz yok")
    if to in NEEDS_REASON:
        if not note.strip():
            raise TransitionError("Kapatma nedeni zorunlu")
        qr.closed_reason = note.strip()[:200]
    qr.status = to
    if to == S.CONTACTED and qr.first_response_at is None:
        qr.first_response_at = timezone.now()
    qr.save(update_fields=["status", "closed_reason", "first_response_at", "updated_at"])
    StatusEvent.objects.create(request=qr, from_status=frm, to_status=to, actor=actor, note=note[:500])
    request.status, request.closed_reason, request.first_response_at = qr.status, qr.closed_reason, qr.first_response_at
    return qr


def hash_ip(ip: str) -> str:
    if not ip:
        return ""
    return hmac.new(settings.IP_HASH_SALT.encode(), ip.encode(), hashlib.sha256).hexdigest()


def hash_token(raw: str) -> str:
    return hashlib.sha256(raw.encode()).hexdigest()


def score(qr: QuoteRequest) -> int:
    """Basit kural tabanlı öncelik puanı (0-100). Satış ekibiyle kalibre edilecek [VARSAYIM]."""
    pts = 0
    pts += {c.AgreementLevel.ALL: 35, c.AgreementLevel.MORE_HALF: 25, c.AgreementLevel.LESS_HALF: 10}.get(
        qr.agreement_level, 0
    )
    pts += {c.ConstructionYear.BEFORE_2000: 20, c.ConstructionYear.Y2000_2007: 10}.get(qr.construction_year, 0)
    pts += {c.RiskReportStatus.VAR: 20, c.RiskReportStatus.BASVURULDU: 10}.get(qr.risk_report_status, 0)
    if qr.applicant_role in {c.ApplicantRole.MALIK, c.ApplicantRole.YONETICI}:
        pts += 10
    if qr.unit_count and qr.unit_count >= 8:
        pts += 10
    if qr.primary_type in {c.RequestType.KAT_KARSILIGI, c.RequestType.ANAHTAR_TESLIM}:
        pts += 5
    return min(pts, 100)


@transaction.atomic
def create_quote_request(*, data: dict, idempotency_key: str, client_ip: str, user_agent: str):
    """Tek seferde talep + onay kayıtları + yükleme belirteci. Aynı anahtar tekrar gelirse aynı talebi döner.

    `data` içindeki `kvkk_notice_hash` / `marketing_text_hash`, kullanıcının gördüğü metnin parmak izidir;
    yayındaki sürümle uyuşmazsa `LegalTextChanged` fırlatılır (kullanıcı güncel metni görüp yeniden onaylar).
    """
    data = dict(data)
    notice_hash = data.pop("kvkk_notice_hash", "")
    marketing_hash = data.pop("marketing_text_hash", "")

    existing = QuoteRequest.objects.filter(idempotency_key=idempotency_key).first()
    if existing:
        return existing, None, False

    notice = LegalTextVersion.current(c.LegalTextKind.AYDINLATMA)
    if notice is None:
        raise ValidationError("Yayında aydınlatma metni yok; talep alınamaz.")
    if notice_hash != notice.content_hash:
        raise LegalTextChanged(c.LegalTextKind.AYDINLATMA)
    marketing_text = LegalTextVersion.current(c.LegalTextKind.ACIK_RIZA_PAZARLAMA)
    if data.get("marketing_consent"):
        if marketing_text is None:
            data["marketing_consent"] = False  # onay metni yayında değilse rıza alınmış sayılmaz
        elif marketing_hash != marketing_text.content_hash:
            raise LegalTextChanged(c.LegalTextKind.ACIK_RIZA_PAZARLAMA)

    ip_h = hash_ip(client_ip)
    qr = QuoteRequest(
        **data,
        public_ref=RefCounter.next_ref(),
        idempotency_key=idempotency_key,
        ip_hash=ip_h,
        user_agent=(user_agent or "")[:200],
    )
    qr.lead_score = score(qr)
    qr.save()

    StatusEvent.objects.create(request=qr, from_status="", to_status=S.NEW, note="Web sihirbazı")
    ConsentRecord.objects.create(
        request=qr, text_version=notice, text_hash=notice.content_hash, granted=True, ip_hash=ip_h
    )
    if qr.marketing_consent and marketing_text:
        ConsentRecord.objects.create(
            request=qr, text_version=marketing_text, text_hash=marketing_text.content_hash, granted=True, ip_hash=ip_h
        )

    raw_token = secrets.token_urlsafe(32)
    UploadToken.objects.create(
        request=qr,
        token_hash=hash_token(raw_token),
        expires_at=timezone.now() + UPLOAD_TOKEN_TTL,
        remaining_files=MAX_FILES_PER_REQUEST,
    )

    from .tasks import flag_possible_duplicate, notify_new_lead

    transaction.on_commit(lambda: notify_new_lead(str(qr.pk)))
    transaction.on_commit(lambda: flag_possible_duplicate(str(qr.pk)))
    return qr, raw_token, True


def get_valid_upload_token(qr: QuoteRequest, raw: str) -> UploadToken | None:
    tok = UploadToken.objects.filter(request=qr).first()
    if tok and hmac.compare_digest(tok.token_hash, hash_token(raw or "")) and tok.is_valid():
        return tok
    return None
