"""Yayın/geri çekme olayında Next.js ISR önbelleğini hedefli yeniler (on-demand revalidation)."""

from urllib.parse import quote

from django.conf import settings
from django.db import transaction
from wagtail.signals import page_published, page_unpublished

from . import indexnow
from .tasks import revalidate_frontend


def frontend_path(page) -> str | None:
    """Sayfanın Next.js'teki yolu (site köküne göreli), ör. /kentsel-donusum/istanbul/kadikoy/."""
    parts = page.get_url_parts()
    return parts[2] if parts else None


def _on_change(sender, instance, **kwargs):
    path = frontend_path(instance)
    if path:
        tags = [f"page:{instance.pk}", f"type:{instance.specific_class.__name__}"]
        transaction.on_commit(lambda: revalidate_frontend(path=path, tags=tags))
        # Bing/Yandex'e anında bildir (yayından kalkan adres de bildirilir: 404'ü hızla görsünler)
        if indexnow.enabled():
            url = f"{settings.FRONTEND_URL}{quote(path, safe='/%')}"
            transaction.on_commit(lambda: indexnow.notify([url]))
    # Proje yayını/geri çekilmesi listenin noindex durumunu değiştirebilir (gerçek proje var mı?)
    from .models import ProjectPage

    if isinstance(instance.specific, ProjectPage):
        parent = instance.get_parent()
        parent_path = frontend_path(parent) if parent else None
        if parent_path:
            ptags = [f"page:{parent.pk}", "type:ProjectIndexPage"]
            transaction.on_commit(lambda: revalidate_frontend(path=parent_path, tags=ptags))


page_published.connect(_on_change, dispatch_uid="ykm_revalidate_published")
page_unpublished.connect(_on_change, dispatch_uid="ykm_revalidate_unpublished")


def _on_legal_published(sender, instance, **kwargs):
    """Aydınlatma / açık rıza sayfası yayınlanınca metin değiştiyse yeni değişmez sürüm aç."""
    from apps.leads.legal import publish_legal_text

    from .models import LegalPage

    from apps.core.i18n import default_locale_id

    page = instance.specific
    # Onaylar Türkçe (bağlayıcı) metnin sürümüne bağlıdır; çeviriler bilgilendirme amaçlıdır, sürüm açmaz
    if isinstance(page, LegalPage) and page.locale_id == default_locale_id():
        publish_legal_text(page.legal_kind, page.displayed_html(), source_page=page)


page_published.connect(_on_legal_published, dispatch_uid="ykm_legal_text_version")
