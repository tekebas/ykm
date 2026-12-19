from unittest import mock

from django.test import SimpleTestCase, override_settings

from apps.pages import indexnow


@override_settings(FRONTEND_URL="https://kancainsaat.com.tr", DEBUG=False)
class IndexNowTests(SimpleTestCase):
    def test_payload_keeps_only_own_host_and_dedupes(self):
        body = indexnow.payload(
            [
                "https://kancainsaat.com.tr/projeler/",
                "https://kancainsaat.com.tr/projeler/",
                "https://baska-site.com/x/",
            ]
        )
        self.assertEqual(body["host"], "kancainsaat.com.tr")
        self.assertEqual(body["urlList"], ["https://kancainsaat.com.tr/projeler/"])
        self.assertEqual(body["keyLocation"], f"https://kancainsaat.com.tr/{indexnow.INDEXNOW_KEY}.txt")

    def test_disabled_outside_indexable_site(self):
        with mock.patch.dict("os.environ", {"SITE_ENV": "staging", "SITE_INDEXABLE": ""}):
            self.assertFalse(indexnow.enabled())
            with mock.patch("urllib.request.urlopen") as urlopen:
                self.assertIsNone(indexnow.send(["https://kancainsaat.com.tr/"]))
                urlopen.assert_not_called()

    def test_enabled_when_indexable(self):
        with mock.patch.dict("os.environ", {"SITE_ENV": "staging", "SITE_INDEXABLE": "1"}):
            self.assertTrue(indexnow.enabled())

    @override_settings(FRONTEND_URL="http://localhost:3000")
    def test_disabled_on_http(self):
        with mock.patch.dict("os.environ", {"SITE_ENV": "production"}):
            self.assertFalse(indexnow.enabled())

    def test_key_file_matches(self):
        from pathlib import Path

        root = Path(__file__).resolve().parents[4]
        key_file = root / "frontend" / "public" / f"{indexnow.INDEXNOW_KEY}.txt"
        if key_file.parent.exists():  # backend imajında frontend yok
            self.assertEqual(key_file.read_text().strip(), indexnow.INDEXNOW_KEY)
