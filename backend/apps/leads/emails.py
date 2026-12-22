"""Ön analiz talebi e-postaları: sitenin lacivert + fildişi + altın kimliğinde HTML + düz metin yedeği.

İki ileti gider: ekibe (tüm form bilgileri + panel bağlantısı, Reply-To başvuru sahibi) ve başvuru sahibine
(e-posta verdiyse; kendi bilgilerinin özeti, formu doldurduğu dilde: metinler emails_i18n.py). Başvuru sahibi
nüshasına serbest metin (mesaj) konmaz: formu başkasının adresiyle dolduran biri sitemizi istenmeyen e-posta
aracı olarak kullanamasın.
"""

from __future__ import annotations

from dataclasses import dataclass

from django.conf import settings
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from django.utils import timezone, translation

from . import choices as c
from . import emails_i18n as i18n
from .models import QuoteRequest


@dataclass
class Row:
    label: str
    value: str


def _phone(e164: str, *, intl: bool = False) -> str:
    d = e164.removeprefix("+90")
    if len(d) == 10 and d.isdigit():
        if intl:
            return f"+90 {d[:3]} {d[3:6]} {d[6:8]} {d[8:]}"
        return f"0{d[:3]} {d[3:6]} {d[6:8]} {d[8:]}"
    return e164


def _upper_tr(text: str) -> str:
    """Türkçe büyük harf: i → İ, ı → I (str.upper "İLETIŞIM" üretir)."""
    return text.replace("i", "İ").replace("ı", "I").upper()


def _yes_no(v: bool | None) -> str:
    return "" if v is None else ("Var" if v else "Yok")


def _sections(qr: QuoteRequest, *, for_team: bool) -> list[tuple[str, list[Row]]]:
    extra = [str(c.RequestType(x).label) for x in qr.extra_types or [] if x in c.RequestType.values]
    lang = "tr" if for_team else qr.language
    ada, parsel = i18n.PARCEL[lang]
    parcel = " / ".join(x for x in [qr.ada and f"{ada} {qr.ada}", qr.parsel and f"{parsel} {qr.parsel}"] if x)
    # Kısa form (12/2026): konum + iletişim. Yapı ve malik soruları formdan kalktı; eski kayıtlarda doluysa
    # tek bölümde gösterilir, boş bölüm e-postaya girmez.
    sections = [
        (
            "Binanın konumu",
            [
                Row("İlçe", f"{qr.district.name} / İstanbul"),
                Row("Mahalle", qr.neighbourhood.name if qr.neighbourhood else ""),
                Row("Ada / parsel", parcel),
                Row("Adres", qr.address_text),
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
        (
            "Talep",
            [
                Row("Talep türü", qr.get_primary_type_display()),
                Row("Ek talepler", ", ".join(extra)),
            ],
        ),
        (
            "Yapı ve malikler",
            [
                Row("Yapı tipi", qr.get_building_type_display()),
                Row("Yapım yılı", qr.get_construction_year_display()),
                Row("Kat sayısı", str(qr.floor_count or "")),
                Row("Bağımsız bölüm", str(qr.unit_count or "")),
                Row("Riskli yapı raporu", qr.get_risk_report_status_display()),
                Row("İskân", qr.get_occupancy_permit_display() if qr.occupancy_permit else ""),
                Row("Başvuran", qr.get_applicant_role_display()),
                Row("Malik sayısı", str(qr.owner_count or "")),
                Row("Anlaşma durumu", qr.get_agreement_level_display()),
                Row("Başka müteahhit teklifi", _yes_no(qr.has_contractor_offer)),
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
                    Row("Form dili", {"en": "İngilizce", "ar": "Arapça"}.get(qr.language, "")),
                    Row("Öncelik puanı", str(qr.lead_score)),
                ],
            )
        )
    filled = [(title, [r for r in rows if r.value and r.value.strip(" /")]) for title, rows in sections]
    if lang == "tr":
        return [(_upper_tr(title), rows) for title, rows in filled]
    return _translated(filled, lang)


def _translated(sections: list[tuple[str, list[Row]]], lang: str) -> list[tuple[str, list[Row]]]:
    labels, choices = i18n.LABELS[lang], i18n.CHOICES[lang]
    out = []
    for title, rows in sections:
        if title not in labels:
            continue
        new = []
        for r in rows:
            value = r.value
            if r.label in ("Talep türü", "Ek talepler", "Tercih edilen kanal", "Uygun zaman"):
                value = ", ".join(choices.get(x, x) for x in value.split(", "))
            elif lang == "ar" and r.label in ("Telefon", "E-posta"):
                value = f"\u2066{value}\u2069"  # sağdan sola metinde soldan sağa kalsın
            new.append(Row(labels[r.label], value))
        out.append((labels[title].upper(), new))
    return out


def _org():
    from apps.core.models import OrganizationSettings

    return OrganizationSettings.load()


def _context(qr: QuoteRequest, *, for_team: bool) -> dict:
    org = _org()
    site = settings.FRONTEND_URL
    lang = "tr" if for_team else qr.language
    texts = {k: v.format(name=qr.full_name, ref=qr.public_ref) for k, v in i18n.TEXTS[lang].items()}
    home = f"{site}/" if lang == "tr" else f"{site}/{lang}/"
    return {
        "lang": lang,
        "rtl": lang == "ar",
        "t": texts,
        "home_url": home,
        "privacy_url": f"{home}{'kvkk' if lang == 'tr' else 'privacy-notice'}/",
        "qr": qr,
        "for_team": for_team,
        "sections": _sections(qr, for_team=for_team),
        "created": timezone.localtime(qr.created_at),
        "org": org,
        "org_phone": _phone(org.phone, intl=lang != "tr") if org.phone else "",
        "site_url": site,
        "site_host": site.split("://", 1)[-1],
        "logo_url": f"{site}/brand/logo-on-dark.png?v=4",  # lacivert üst bant; ?v logo değişince artar
        "panel_url": f"{settings.WAGTAILADMIN_BASE_URL}/cms/leads/quoterequest/inspect/{qr.pk}/",
    }


def _render(ctx: dict) -> tuple[str, str]:
    """(düz metin, HTML). Tarih de iletinin dilinde yazılır."""
    with translation.override(ctx["lang"]):
        return (
            render_to_string("leads/email/lead_letter.txt", ctx),
            render_to_string("leads/email/lead_letter.html", ctx),
        )


def build_messages(qr: QuoteRequest) -> list[EmailMultiAlternatives]:
    msgs = []
    team = settings.LEADS_NOTIFY_EMAILS
    if team:
        text, html = _render(_context(qr, for_team=True))
        m = EmailMultiAlternatives(
            subject=f"Yeni ön analiz talebi {qr.public_ref} · {qr.district.name} · {qr.full_name}",
            body=text,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=team,
            reply_to=[qr.email] if qr.email else None,
        )
        m.attach_alternative(html, "text/html")
        msgs.append(m)
    if qr.email:
        ctx = _context(qr, for_team=False)
        text, html = _render(ctx)
        m = EmailMultiAlternatives(
            subject=f"{ctx['t']['subject']} · {qr.public_ref} · {ctx['org'].brand_name}",
            body=text,
            from_email=settings.DEFAULT_FROM_EMAIL,
            to=[qr.email],
            reply_to=team[:1] or None,
        )
        m.attach_alternative(html, "text/html")
        msgs.append(m)
    return msgs
