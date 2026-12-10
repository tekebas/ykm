from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient

from apps.locations.management.commands.seed_districts import ISTANBUL_DISTRICTS
from apps.locations.management.commands.seed_neighbourhoods import load_data
from apps.locations.models import District, Neighbourhood


class NeighbourhoodDataTests(TestCase):
    def test_data_covers_all_39_districts(self):
        data = load_data()
        self.assertEqual(set(data), set(ISTANBUL_DISTRICTS))
        for district, names in data.items():
            self.assertTrue(names, district)
            self.assertEqual(len(names), len(set(names)), district)
        self.assertGreater(sum(len(v) for v in data.values()), 900)

    def test_no_spreadsheet_date_artifacts(self):
        for names in load_data().values():
            for name in names:
                self.assertNotRegex(name, r"\d{4}-\d{2}-\d{2}")
                self.assertEqual(name, name.strip())


class SeedNeighbourhoodsTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed_districts", verbosity=0)

    def test_seed_districts_loads_neighbourhoods_idempotently(self):
        total = Neighbourhood.objects.count()
        self.assertEqual(total, sum(len(v) for v in load_data().values()))
        call_command("seed_districts", verbosity=0)
        self.assertEqual(Neighbourhood.objects.count(), total)
        kadikoy = District.objects.get(slug="kadikoy")
        self.assertTrue(kadikoy.neighbourhoods.filter(slug="caferaga", name="Caferağa").exists())

    def test_panel_renames_are_kept(self):
        nb = Neighbourhood.objects.get(district__slug="kadikoy", slug="caferaga")
        nb.name = "Caferağa (Moda)"
        nb.save()
        call_command("seed_neighbourhoods", verbosity=0)
        nb.refresh_from_db()
        self.assertEqual(nb.name, "Caferağa (Moda)")

    def test_prune_removes_only_unused_unknown(self):
        kadikoy = District.objects.get(slug="kadikoy")
        Neighbourhood.objects.create(district=kadikoy, name="Eski", slug="eski")
        call_command("seed_neighbourhoods", verbosity=0)
        self.assertTrue(kadikoy.neighbourhoods.filter(slug="eski").exists())
        call_command("seed_neighbourhoods", "--prune", verbosity=0)
        self.assertFalse(kadikoy.neighbourhoods.filter(slug="eski").exists())

    def test_api_lists_neighbourhoods_of_district(self):
        res = APIClient().get("/api/v1/locations/districts/fatih/neighbourhoods/")
        self.assertEqual(res.status_code, 200)
        slugs = {n["slug"] for n in res.json()}
        self.assertIn("sultan-ahmet", slugs)
        self.assertIn("balat", slugs)
        self.assertNotIn("caferaga", slugs)
