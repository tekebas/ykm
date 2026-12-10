import shutil
import tempfile
from io import BytesIO

from django.core.files.images import ImageFile
from django.test import TestCase, override_settings
from PIL import Image as PILImage
from wagtail.images.models import Image

from apps.core.media import rendition_rep

MEDIA = tempfile.mkdtemp(prefix="ykm-media-")


@override_settings(MEDIA_ROOT=MEDIA)
class MediaUrlTests(TestCase):
    """Dosya sistemi deposunda görsel URL'si göreli olmalı: Next.js `/media/images/*`'i CMS'e proxy'ler.

    Mutlak `http://localhost:8000/...` docker'da frontend konteynerinin kendi localhost'una gidip kırılıyordu.
    """

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA, ignore_errors=True)

    def setUp(self):
        buf = BytesIO()
        PILImage.new("RGB", (40, 30), "orange").save(buf, "JPEG")
        self.image = Image.objects.create(title="Deneme", file=ImageFile(buf, name="deneme.jpg"))

    def test_rendition_url_is_relative_and_served(self):
        rep = rendition_rep(self.image, "fill-20x10")
        self.assertTrue(rep["url"].startswith("/media/images/"), rep["url"])
        self.assertEqual((rep["width"], rep["height"]), (20, 10))
        res = self.client.get(rep["url"])
        self.assertEqual(res.status_code, 200)
        self.assertIn("immutable", res["Cache-Control"])
        self.assertEqual(self.client.head(rep["url"]).status_code, 200)

    def test_originals_are_not_served(self):
        # Orijinal dosya EXIF/konum taşıyabilir; yalnız rendition'lar sunulur
        self.assertEqual(self.client.get(f"/media/{self.image.file.name}").status_code, 404)

    def test_missing_rendition_is_404(self):
        self.assertEqual(self.client.get("/media/images/yok.jpg").status_code, 404)

    def test_none_image(self):
        self.assertIsNone(rendition_rep(None, "fill-20x10"))
