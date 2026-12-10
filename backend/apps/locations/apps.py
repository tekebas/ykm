from django.apps import AppConfig


class LocationsConfig(AppConfig):
    name = "apps.locations"
    label = "locations"
    verbose_name = "Konumlar"

    def ready(self):
        from . import signals  # noqa: F401
