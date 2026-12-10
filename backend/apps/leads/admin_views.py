import logging

from django import forms
from django.contrib import messages
from django.core.exceptions import PermissionDenied, ValidationError
from django.http import Http404, HttpResponse
from django.shortcuts import get_object_or_404, redirect
from django.template.response import TemplateResponse
from django.urls import reverse
from django.views.decorators.http import require_POST

from . import choices as c
from . import prequote as pq_service
from . import storage
from .models import Activity, Attachment, PreQuote, QuoteRequest

log = logging.getLogger(__name__)


def attachment_download(request, pk):
    """Yalnız taraması temiz çıkmış ek, talebi görme yetkisi olan kullanıcıya 5 dakikalık imzalı link ile açılır.
    Her indirme talebin aktivite geçmişine yazılır (KVKK erişim kaydı)."""
    user = request.user
    if not (user.has_perm("leads.change_quoterequest") or user.has_perm("leads.view_quoterequest")):
        raise PermissionDenied
    att = get_object_or_404(Attachment.objects.select_related("request"), pk=pk)
    if not att.is_downloadable:
        raise Http404("Tarama tamamlanmadan ek açılamaz.")
    try:
        url = storage.download_url(att.storage_key, att.original_name)
    except storage.StorageNotConfigured as e:
        raise Http404(str(e)) from e
    Activity.objects.create(
        request=att.request, type=c.ActivityType.DOWNLOAD, body=f"{att.original_name} ({att.pk})", actor=user
    )
    log.info("Ek indirildi: %s kullanıcı=%s", att.pk, user.pk)
    return redirect(url)


# ---------------------------------------------------------------------------
# Ön teklif panel eylemleri
# ---------------------------------------------------------------------------


def _require(user, perm):
    if not user.has_perm(perm):
        raise PermissionDenied


def _edit_url(pq):
    return reverse("prequote:edit", args=[pq.pk])


@require_POST
def prequote_create(request, lead_pk):
    _require(request.user, "leads.change_quoterequest")
    qr = get_object_or_404(QuoteRequest, pk=lead_pk)
    try:
        pq = pq_service.create_draft(qr, actor=request.user)
    except ValidationError as e:
        messages.error(request, " ".join(e.messages))
        return redirect("quoterequest:edit", qr.pk)
    messages.success(request, f"{pq.number} taslağı oluşturuldu. Rakamları kontrol edip gönderin.")
    return redirect(_edit_url(pq))


def prequote_pdf(request, pk):
    if not (request.user.has_perm("leads.change_quoterequest") or request.user.has_perm("leads.view_quoterequest")):
        raise PermissionDenied
    from .pdf import render_prequote_pdf

    pq = get_object_or_404(PreQuote.objects.select_related("request", "request__district"), pk=pk)
    resp = HttpResponse(render_prequote_pdf(pq), content_type="application/pdf")
    resp["Content-Disposition"] = f'inline; filename="on-teklif-{pq.number}.pdf"'
    resp["Cache-Control"] = "no-store"
    return resp


@require_POST
def prequote_revise(request, pk):
    _require(request.user, "leads.change_quoterequest")
    pq = get_object_or_404(PreQuote, pk=pk)
    new = pq_service.revise(pq, actor=request.user)
    messages.success(request, f"{new.number} taslağı açıldı.")
    return redirect(_edit_url(new))


@require_POST
def prequote_withdraw(request, pk):
    _require(request.user, "leads.change_quoterequest")
    pq = get_object_or_404(PreQuote, pk=pk)
    try:
        pq_service.withdraw(pq, actor=request.user)
        messages.success(request, f"{pq.number} geri çekildi; müşteri linki artık açılmaz.")
    except ValidationError as e:
        messages.error(request, " ".join(e.messages))
    return redirect(_edit_url(pq))


class SendForm(forms.Form):
    via = forms.ChoiceField(label="Kanal", choices=c.SendChannel.choices, widget=forms.RadioSelect)
    email_to = forms.EmailField(label="Alıcı e-posta", required=False)
    message = forms.CharField(label="Mesaj", required=False, widget=forms.Textarea(attrs={"rows": 5}))

    def clean(self):
        data = super().clean()
        if data.get("via") == c.SendChannel.EMAIL and not data.get("email_to"):
            self.add_error("email_to", "E-posta kanalı için alıcı adresi gerekli.")
        return data


def whatsapp_link(pq) -> str:
    from urllib.parse import quote

    phone = (pq.request.phone or "").lstrip("+")
    text = f"Merhaba, {pq.number} numaralı ön teklifiniz: {pq.customer_url()}"
    return f"https://wa.me/{phone}?text={quote(text)}"


def prequote_send(request, pk):
    _require(request.user, "leads.change_quoterequest")
    from .models import PreQuoteSettings

    pq = get_object_or_404(PreQuote.objects.select_related("request", "request__district"), pk=pk)
    if request.method == "POST":
        form = SendForm(request.POST)
        if form.is_valid() and pq.is_editable:
            try:
                pq_service.send(
                    pq,
                    via=form.cleaned_data["via"],
                    actor=request.user,
                    email_to=form.cleaned_data.get("email_to", ""),
                    message=form.cleaned_data.get("message", ""),
                )
            except ValidationError as e:
                form.add_error(None, " ".join(e.messages))
            except Exception:  # SMTP vb.
                log.exception("Ön teklif e-postası gönderilemedi: %s", pq.pk)
                form.add_error(None, "E-posta gönderilemedi; teklif taslak olarak kaldı. Ayarları kontrol edin.")
            else:
                messages.success(request, f"{pq.number} gönderildi olarak işaretlendi.")
                return redirect(_edit_url(pq))
    else:
        qr = pq.request
        form = SendForm(
            initial={
                "via": c.SendChannel.EMAIL if qr.email else c.SendChannel.WHATSAPP,
                "email_to": qr.email,
                "message": PreQuoteSettings.load().email_intro,
            }
        )
    return TemplateResponse(
        request,
        "leads/prequote_send.html",
        {
            "pq": pq,
            "form": form,
            "page_title": f"Ön teklifi gönder · {pq.number}",
            "header_icon": "mail",
            "edit_url": _edit_url(pq),
            "whatsapp_url": whatsapp_link(pq),
        },
    )
