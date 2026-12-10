"""Ön teklif iş kuralları: taslak üret, yeni sürüm, gönder, müşteri açtı/yanıtladı, geri çek, süre doldu.

Teklif durumu yalnız bu modüldeki fonksiyonlarla değişir. Gönderim, talebin durumunu da "Teklif sunuldu"ya taşır
(services.transition üzerinden, denetim kaydıyla).
"""

from __future__ import annotations

import logging
import uuid
from datetime import timedelta

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.mail import EmailMessage
from django.db import transaction
from django.utils import timezone

from . import choices as c
from . import services
from .estimate import build_estimate
from .models import Activity, DistrictQuoteParameter, PreQuote, PreQuoteLine, PreQuoteSettings, QuoteRequest

log = logging.getLogger(__name__)
P = c.PreQuoteStatus
S = c.Status

CLOSED_LEAD = {S.WON, S.LOST, S.DISQUALIFIED, S.SPAM, S.DUPLICATE}


class PreQuoteError(ValidationError):
    pass


def _next_version(qr: QuoteRequest) -> int:
    last = qr.prequotes.order_by("-version").values_list("version", flat=True).first()
    return (last or 0) + 1


def _log(qr, body, actor=None):
    Activity.objects.create(request=qr, type=c.ActivityType.PREQUOTE, body=body[:2000], actor=actor)


@transaction.atomic
def create_draft(qr: QuoteRequest, actor=None) -> PreQuote:
    """Talepten otomatik taslak. Parametre eksikse taslak yine oluşur; eksikler iç notta listelenir."""
    qr = QuoteRequest.objects.select_for_update().get(pk=qr.pk)
    if qr.anonymized_at:
        raise PreQuoteError("Anonimleştirilmiş talebe teklif hazırlanamaz.")
    general = PreQuoteSettings.load()
    dparam = DistrictQuoteParameter.objects.filter(district_id=qr.district_id).first()
    est = build_estimate(qr, general, dparam)

    version = _next_version(qr)
    months = est.params.get("construction_months")
    pq = PreQuote(
        request=qr,
        version=version,
        number=f"{qr.public_ref}-T{version}",
        kind=qr.primary_type if qr.primary_type != c.RequestType.EMIN_DEGIL else c.RequestType.KAT_KARSILIGI,
        existing_area_m2=est.existing_area,
        projected_area_m2=est.projected_area,
        owner_share_percent=est.owner_share_percent,
        owner_area_per_unit_m2=est.owner_area_per_unit,
        construction_months=months.value if months else None,
        rent_support_monthly=general.rent_support_monthly,
        rent_support_months=general.rent_support_months,
        valid_until=timezone.localdate() + timedelta(days=general.validity_days),
        assumptions="\n".join(est.assumptions),
        estimate_snapshot=est.snapshot(),
        created_by=actor,
    )
    notes = ["Otomatik taslak: rakamları kontrol edip düzeltin."]
    if est.missing:
        notes.append(
            "Eksik parametre: " + ", ".join(est.missing) + " (Talepler → Ön teklif parametreleri / İlçe parametreleri)."
        )
    if dparam and dparam.market_price_per_m2:
        notes.append(f"İlçe satış değeri (iç bilgi): {dparam.market_price_per_m2:,.0f} TL/m²".replace(",", "."))
    if dparam and dparam.note:
        notes.append(f"İlçe notu: {dparam.note}")
    pq.internal_note = "\n".join(notes)
    pq.save()
    for i, ld in enumerate(est.lines):
        PreQuoteLine.objects.create(
            prequote=pq,
            sort_order=i,
            label=ld.label,
            detail=ld.detail,
            quantity=ld.quantity,
            unit=ld.unit,
            unit_price=ld.unit_price,
        )
    _log(qr, f"{pq.number} taslağı oluşturuldu", actor)
    return pq


@transaction.atomic
def revise(pq: PreQuote, actor=None) -> PreQuote:
    """Gönderilmiş teklifi kopyalayıp yeni taslak sürüm açar; eskisi (açıksa) geri çekilir."""
    old = PreQuote.objects.select_for_update().get(pk=pq.pk)
    qr = QuoteRequest.objects.select_for_update().get(pk=old.request_id)
    version = _next_version(qr)
    lines = list(old.lines.all())
    new = PreQuote.objects.get(pk=old.pk)
    new.id = uuid.uuid4()
    new._state.adding = True
    for f in ("sent_at", "sent_by", "first_viewed_at", "responded_at"):
        setattr(new, f, None)
    new.sent_via = ""
    new.view_count = 0
    new.response_note = ""
    new.disclaimer = ""
    new.status = P.DRAFT
    new.version = version
    new.number = f"{qr.public_ref}-T{version}"
    new.created_by = actor
    new.access_key = PreQuote._meta.get_field("access_key").default()
    new.valid_until = max(old.valid_until, timezone.localdate() + timedelta(days=PreQuoteSettings.load().validity_days))
    new.save()
    for ln in lines:
        PreQuoteLine.objects.create(
            prequote=new,
            sort_order=ln.sort_order,
            label=ln.label,
            detail=ln.detail,
            quantity=ln.quantity,
            unit=ln.unit,
            unit_price=ln.unit_price,
        )
    if old.status in {P.SENT, P.VIEWED}:
        old.status = P.WITHDRAWN
        old.save(update_fields=["status", "updated_at"])
    _log(qr, f"{new.number} sürümü {old.number} üzerinden açıldı", actor)
    return new


def _advance_lead(qr: QuoteRequest, actor, number: str):
    if qr.status == S.NEW:
        services.transition(qr, S.CONTACTED, actor=actor, note=f"Ön teklif {number} gönderildi")
    if S.PROPOSAL in services.ALLOWED_TRANSITIONS.get(qr.status, set()):
        services.transition(qr, S.PROPOSAL, actor=actor, note=f"Ön teklif {number}")


def build_email(pq: PreQuote, to: str, message: str, attach_pdf: bool = True) -> EmailMessage:
    from .pdf import render_prequote_pdf

    body = (
        f"{message.strip()}\n\nÖn teklif: {pq.customer_url()}\nGeçerlilik: {pq.valid_until:%d.%m.%Y}\n\n{pq.disclaimer}"
    )
    mail = EmailMessage(
        subject=f"Ön teklifiniz · {pq.number}",
        body=body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[to],
        reply_to=settings.LEADS_NOTIFY_EMAILS[:1] or None,
    )
    if attach_pdf:
        mail.attach(f"on-teklif-{pq.number}.pdf", render_prequote_pdf(pq), "application/pdf")
    return mail


def send(pq: PreQuote, *, via: str, actor=None, email_to: str = "", message: str = "") -> PreQuote:
    """Taslağı kilitler ve gönderir. E-posta kanalında e-posta gönderilemezse hiçbir şey değişmez."""
    with transaction.atomic():
        pq = PreQuote.objects.select_for_update().select_related("request").get(pk=pq.pk)
        qr = pq.request
        if pq.status != P.DRAFT:
            raise PreQuoteError("Yalnız taslak gönderilebilir; değişiklik için yeni sürüm açın.")
        if qr.status in CLOSED_LEAD or qr.anonymized_at:
            raise PreQuoteError("Kapalı/anonim talebe teklif gönderilemez.")
        if not pq.lines.exists() and not pq.summary.strip():
            raise PreQuoteError("Boş teklif gönderilemez: özet veya en az bir kalem girin.")
        if pq.valid_until < timezone.localdate():
            raise PreQuoteError("Geçerlilik tarihi geçmiş.")
        if via == c.SendChannel.EMAIL and not email_to:
            raise PreQuoteError("E-posta adresi gerekli.")

        pq.disclaimer = PreQuoteSettings.load().disclaimer
        if via == c.SendChannel.EMAIL:
            # Önce e-posta: SMTP hatasında işlem geri alınır, teklif taslak kalır.
            build_email(pq, email_to, message).send(fail_silently=False)

        # Aynı talepte açık eski sürüm varsa geri çek (müşteri tek geçerli teklif görür)
        PreQuote.objects.filter(request=qr, status__in=[P.SENT, P.VIEWED]).exclude(pk=pq.pk).update(
            status=P.WITHDRAWN, updated_at=timezone.now()
        )
        pq.status = P.SENT
        pq.sent_at = timezone.now()
        pq.sent_by = actor
        pq.sent_via = via
        pq.save(update_fields=["status", "sent_at", "sent_by", "sent_via", "disclaimer", "updated_at"])
        _advance_lead(qr, actor, pq.number)
        _log(qr, f"{pq.number} gönderildi ({c.SendChannel(via).label})", actor)
    return pq


def withdraw(pq: PreQuote, actor=None) -> PreQuote:
    with transaction.atomic():
        pq = PreQuote.objects.select_for_update().get(pk=pq.pk)
        if pq.status not in {P.SENT, P.VIEWED, P.DRAFT}:
            raise PreQuoteError("Bu teklif geri çekilemez.")
        pq.status = P.WITHDRAWN
        pq.save(update_fields=["status", "updated_at"])
        _log(pq.request, f"{pq.number} geri çekildi", actor)
    return pq


def get_public(access_key: str) -> PreQuote | None:
    """Müşteri linki. Taslak ve geri çekilmiş teklif görünmez."""
    if not access_key or len(access_key) > 40:
        return None
    return (
        PreQuote.objects.select_related("request", "request__district", "request__neighbourhood")
        .prefetch_related("lines")
        .filter(access_key=access_key, request__anonymized_at__isnull=True)
        .exclude(status__in=[P.DRAFT, P.WITHDRAWN])
        .first()
    )


def record_view(pq: PreQuote) -> None:
    now = timezone.now()
    with transaction.atomic():
        pq = PreQuote.objects.select_for_update().get(pk=pq.pk)
        fields = ["view_count"]
        pq.view_count += 1
        if pq.first_viewed_at is None:
            pq.first_viewed_at = now
            fields.append("first_viewed_at")
            _log(pq.request, f"{pq.number} müşteri tarafından açıldı")
        if pq.status == P.SENT:
            pq.status = P.VIEWED
            fields.append("status")
        pq.save(update_fields=fields)


def respond(pq: PreQuote, *, accepted: bool, note: str = "") -> PreQuote:
    with transaction.atomic():
        pq = PreQuote.objects.select_for_update().select_related("request").get(pk=pq.pk)
        if not pq.is_open_for_response:
            raise PreQuoteError("Bu teklif artık yanıtlanamaz.")
        pq.status = P.ACCEPTED if accepted else P.REJECTED
        pq.responded_at = timezone.now()
        pq.response_note = (note or "").strip()[:1000]
        pq.save(update_fields=["status", "responded_at", "response_note", "updated_at"])
        _log(pq.request, f"{pq.number}: müşteri {'olumlu' if accepted else 'olumsuz'} yanıt verdi. {pq.response_note}")
        from .tasks import notify_prequote_response

        transaction.on_commit(lambda: notify_prequote_response(str(pq.pk)))
    return pq


def expire_overdue(today=None) -> int:
    today = today or timezone.localdate()
    return PreQuote.objects.filter(status__in=[P.SENT, P.VIEWED], valid_until__lt=today).update(
        status=P.EXPIRED, updated_at=timezone.now()
    )
