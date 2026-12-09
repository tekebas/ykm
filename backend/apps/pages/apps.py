from django.apps import AppConfig


class PagesConfig(AppConfig):
    name = "apps.pages"
    label = "pages"
    verbose_name = "Sayfalar"

    def ready(self):
        from . import signals  # noqa: F401
