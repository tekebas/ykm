"""Yayın/geri çekme olayında Next.js ISR önbelleğini hedefli yeniler (on-demand revalidation)."""

from django.db import transaction
from wagtail.signals import page_published, page_unpublished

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


page_published.connect(_on_change, dispatch_uid="ykm_revalidate_published")
page_unpublished.connect(_on_change, dispatch_uid="ykm_revalidate_unpublished")


def _on_legal_published(sender, instance, **kwargs):
    """Aydınlatma / açık rıza sayfası yayınlanınca metin değiştiyse yeni değişmez sürüm aç."""
    from apps.leads.legal import publish_legal_text

    from .models import LegalPage

    page = instance.specific
    if isinstance(page, LegalPage):
        publish_legal_text(page.legal_kind, page.displayed_html(), source_page=page)


page_published.connect(_on_legal_published, dispatch_uid="ykm_legal_text_version")
