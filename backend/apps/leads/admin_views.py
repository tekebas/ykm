import logging

from django.core.exceptions import PermissionDenied
from django.http import Http404
from django.shortcuts import get_object_or_404, redirect

from . import choices as c
from . import storage
from .models import Activity, Attachment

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
