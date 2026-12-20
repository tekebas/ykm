"""Çok dilli site (12/2026): İngilizce ve Arapça içerik dilleri. Türkçe (ana dil) Wagtail'in ilk göçünde oluşur."""

from django.db import migrations


def add_locales(apps, schema_editor):
    Locale = apps.get_model("wagtailcore", "Locale")
    for code in ("tr", "en", "ar"):
        Locale.objects.get_or_create(language_code=code)


class Migration(migrations.Migration):
    dependencies = [("core", "0004_brand_kanca"), ("wagtailcore", "0094_alter_page_locale")]

    operations = [migrations.RunPython(add_locales, migrations.RunPython.noop)]
