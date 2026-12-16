"""Ön analiz talebi e-postaları: antetli kağıt görünümlü HTML + düz metin yedeği.

İki ileti gider: ekibe (tüm form bilgileri + panel bağlantısı, Reply-To başvuru sahibi) ve başvuru sahibine
(e-posta verdiyse; kendi bilgilerinin özeti). Başvuru sahibi nüshasına serbest metin (mesaj) konmaz: formu
başkasının adresiyle dolduran biri sitemizi istenmeyen e-posta aracı olarak kullanamasın.
"""

from __future__ import annotations

from dataclasses import dataclass

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from django.utils import timezone

from . import choices as c
from .models import QuoteRequest


@dataclass
class Row:
    label: str
    value: str


def _phone(e164: str) -> str:
    d = e164.removeprefix("+90")
    if len(d) == 10 and d.isdigit():
        return f"0{d[:3]} {d[3:6]} {d[6:8]} {d[8:]}"
    return e164


def _yes_no(v: bool | None) -> str:
    return "" if v is None else ("Var" if v else "Yok")


def _sections(qr: QuoteRequest, *, for_team: bool) -> list[tuple[str, list[Row]]]:
    extra = [str(c.RequestType(x).label) for x in qr.extra_types or [] if x in c.RequestType.values]
    location = ", ".join(x for x in [qr.neighbourhood.name if qr.neighbourhood else "", qr.district.name] if x)
    parcel = " / ".join(x for x in [qr.ada and f"Ada {qr.ada}", qr.parsel and f"Parsel {qr.parsel}"] if x)
    sections = [
        (
            "Talep",
            [
                Row("Talep türü", qr.get_primary_type_display()),
                Row("Ek talepler", ", ".join(extra)),
            ],
        ),
        (
            "Konum",
            [
                Row("Mahalle / ilçe", f"{location} / İstanbul"),
                Row("Ada / parsel", parcel),
                Row("Adres", qr.address_text),
            ],
        ),
        (
            "Yapı",
            [
                Row("Yapı tipi", qr.get_building_type_display()),
                Row("Yapım yılı", qr.get_construction_year_display()),
                Row("Kat sayısı", str(qr.floor_count or "")),
                Row("Bağımsız bölüm", str(qr.unit_count or "")),
                Row("Riskli yapı raporu", qr.get_risk_report_status_display()),
                Row("İskân", qr.get_occupancy_permit_display() if qr.occupancy_permit else ""),
            ],
        ),
        (
            "Malikler",
            [
                Row("Başvuran", qr.get_applicant_role_display()),
                Row("Malik sayısı", str(qr.owner_count or "")),
                Row("Anlaşma durumu", qr.get_agreement_level_display()),
                Row("Başka müteahhit teklifi", _yes_no(qr.has_contractor_offer)),
            ],
        ),
        (
            "İletişim",
            [
                Row("Ad soyad", qr.full_name),
                Row("Telefon", _phone(qr.phone)),
                Row("E-posta", qr.email),
                Row("Tercih edilen kanal", qr.get_preferred_channel_display() if qr.preferred_channel else ""),
                Row("Uygun zaman", qr.get_preferred_time_display() if qr.preferred_time else ""),
            ],
        ),
    ]
    if for_team:
        n = qr.attachments.filter(uploaded_at__isnull=False).count()
        sections.append(
            (
                "Ek bilgiler",
                [
                    Row("Mesaj", qr.message),
                    Row("Yüklenen belge", f"{n} dosya" if n else ""),
                    Row("Ticari ileti onayı", "Verdi" if qr.marketing_consent else "Vermedi"),
                    Row("Kaynak", " / ".join(x for x in [qr.utm_source, qr.utm_medium, qr.utm_campaign] if x)),
                    Row("Giriş sayfası", qr.landing_path),
                    Row("Öncelik puanı", str(qr.lead_score)),
                ],
            )
        )
    return [(title, [r for r in rows if r.value and r.value.strip(" /")]) for title, rows in sections]


def _org():
    from apps.core.models import OrganizationSettings

    return OrganizationSettings.load()


def _context(qr: QuoteRequest, *, for_team: bool) -> dict:
    org = _org()
    site = settings.FRONTEND_URL
    return {
        "qr": qr,
        "for_team": for_team,
        "sections": _sections(qr, for_team=for_team),
        "created": timezone.localtime(qr.created_at),
        "org": org,
        "org_phone": _phone(org.phone) if org.phone else "",
        "site_url": site,
        "site_host": site.split("://", 1)[-1],
        "logo_url": f"{site}/brand/logo-on-light.png",
        "panel_url": f"{settings.WAGTAILADMIN_BASE_URL}/cms/leads/quoterequest/inspect/{qr.pk}/",
    }


def build_messages(qr: QuoteRequest) -> list[EmailMultiAlternatives]:
    msgs = []
    team = settings.LEADS_NOTIFY_EMAILS
    if team:
        ctx = _context(qr, for_team=True)
        m = EmailMultiAlternatives(
            subject=f"Yeni ön analiz talebi {qr.public_ref} · {qr.district.name} · {qr.full_name}",
            body=render_to_string("leads/email/lead_letter.txt", ctx),
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=team,
            reply_to=[qr.email] if qr.email else None,
        )
        m.attach_alternative(render_to_string("leads/email/lead_letter.html", ctx), "text/html")
        msgs.append(m)
    if qr.email:
        ctx = _context(qr, for_team=False)
        m = EmailMultiAlternatives(
            subject=f"Ön analiz talebiniz alındı · {qr.public_ref} · {ctx['org'].brand_name}",
            body=render_to_string("leads/email/lead_letter.txt", ctx),
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[qr.email],
            reply_to=team[:1] or None,
        )
        m.attach_alternative(render_to_string("leads/email/lead_letter.html", ctx), "text/html")
        msgs.append(m)
    return msgs
