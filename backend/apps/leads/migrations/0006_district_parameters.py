from django.db import migrations


def create_rows(apps, schema_editor):
    District = apps.get_model("locations", "District")
    Param = apps.get_model("leads", "DistrictQuoteParameter")
    existing = set(Param.objects.values_list("district_id", flat=True))
    Param.objects.bulk_create([Param(district=d) for d in District.objects.exclude(pk__in=existing)])


class Migration(migrations.Migration):
    dependencies = [("leads", "0005_prequote"), ("locations", "0001_initial")]

    operations = [migrations.RunPython(create_rows, migrations.RunPython.noop)]
