import shutil
import tempfile
from io import StringIO
from pathlib import Path
from unittest import mock

from django.core.management import call_command
from django.test import TestCase, override_settings
from PIL import Image as PILImage

from apps.pages.management.commands import apply_decor_images as cmd
from apps.pages.models import HomePage

MEDIA = tempfile.mkdtemp(prefix="ykm-test-media-decor-")
DECOR = Path(tempfile.mkdtemp(prefix="ykm-test-decor-"))


@override_settings(DEBUG=True, MEDIA_ROOT=MEDIA)
class ApplyDecorImagesTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        DECOR.mkdir(parents=True, exist_ok=True)
        for filename, _ in cmd.DECOR.values():
            PILImage.new("RGB", (160, 120), (90, 80, 70)).save(DECOR / filename, "JPEG")
        call_command("bootstrap_site", "--dev", verbosity=0)
        call_command("seed_demo_content", verbosity=0)
        call_command("seed_guide_content", "--publish", verbosity=0)
        with mock.patch.object(cmd, "IMAGES_DIR", DECOR):
            call_command("apply_decor_images", stdout=StringIO())

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)
        shutil.rmtree(DECOR, ignore_errors=True)

    def _items(self, page):
        return [it for b in page.body if b.block_type == "services" for it in b.value["items"] if it.get("href")]

    def test_home_service_cards_get_illustrative_images(self):
        items = self._items(HomePage.objects.first())
        self.assertTrue(items)
        for it in items:
            self.assertIsNotNone(it["image"], it["title"])
            self.assertTrue(it["image_is_illustrative"])
            self.assertEqual(it["image"].collection.name, cmd.COLLECTION)
            self.assertTrue(it["image"].title.startswith("Temsili görsel"))

    def test_idempotent_and_keeps_editor_choice(self):
        before = HomePage.objects.first().latest_revision_id
        with mock.patch.object(cmd, "IMAGES_DIR", DECOR):
            call_command("apply_decor_images", stdout=StringIO())
        self.assertEqual(HomePage.objects.first().latest_revision_id, before)
        from wagtail.images import get_image_model

        self.assertEqual(get_image_model().objects.filter(collection__name=cmd.COLLECTION).count(), len(cmd.DECOR))

    def test_api_exposes_image_and_flag(self):
        res = self.client.get(f"/api/v2/pages/{HomePage.objects.first().id}/")
        body = res.json()["body"]
        services = [b for b in body if b["type"] == "services" and b["value"].get("anchor") == "hizmetler"]
        item = services[0]["value"]["items"][0]
        self.assertTrue(item["image"]["url"].startswith("/media/"))
        self.assertTrue(item["image_is_illustrative"])
