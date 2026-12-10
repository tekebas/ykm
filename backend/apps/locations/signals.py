"""İlçe/mahalle panelden değişince teklif sihirbazının mahalle listesini (Next önbelleği) yenile."""

from django.db import transaction
from django.db.models.signals import post_delete, post_save

from .models import District, Neighbourhood


def queue_revalidate():
    from apps.pages.tasks import revalidate_frontend

    transaction.on_commit(lambda: revalidate_frontend(path="/teklif-al/", tags=["locations"]))


def _changed(sender, **kwargs):
    if kwargs.get("raw"):
        return
    queue_revalidate()


for _model in (District, Neighbourhood):
    post_save.connect(_changed, sender=_model, dispatch_uid=f"ykm_locations_save_{_model.__name__}")
    post_delete.connect(_changed, sender=_model, dispatch_uid=f"ykm_locations_delete_{_model.__name__}")
