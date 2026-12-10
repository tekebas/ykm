from django.apps import AppConfig


class LeadsConfig(AppConfig):
    name = "apps.leads"
    label = "leads"
    verbose_name = "Teklif talepleri"

    def ready(self):
        from django.db.models.signals import post_save

        from apps.locations.models import District

        post_save.connect(_district_saved, sender=District, dispatch_uid="leads_district_quote_parameter")


def _district_saved(sender, instance, created, raw=False, **kwargs):
    """Yeni ilçe eklenince boş ön teklif parametre satırı da açılır (panelde her ilçe görünür)."""
    if created and not raw:
        from .models import DistrictQuoteParameter

        DistrictQuoteParameter.objects.get_or_create(district=instance)
