from django.test import SimpleTestCase

from apps.leads.serializers import PHONE_RE, normalize_phone


class PhoneTests(SimpleTestCase):
    def test_valid(self):
        cases = {
            "0532 123 45 67": "+905321234567",
            "532 123 45 67": "+905321234567",
            "+90 (0532) 123-45-67": "+905321234567",
            "0090 532 123 45 67": "+905321234567",
            "٠٥٣٢ ١٢٣ ٤٥ ٦٧": "+905321234567",  # Arapça klavye
            "+49 1512 3456789": "+4915123456789",
            "00966 50 123 4567": "+966501234567",
            "+٩٧١ ٥٠ ١٢٣ ٤٥٦٧": "+971501234567",
        }
        for raw, expected in cases.items():
            with self.subTest(raw):
                self.assertEqual(normalize_phone(raw), expected)
                self.assertRegex(expected, PHONE_RE)

    def test_invalid(self):
        # Ülke kodu yazılmamış yurt dışı numarası, eksik/fazla hane, geçersiz Türkiye numarası
        for raw in [
            "",
            "123",
            "49 1512 3456789",
            "0632 123 45 67",
            "+90 632 123 45 67",
            "+4912",
            "+0123456789",
            "+1234567890123456",
        ]:
            with self.subTest(raw):
                self.assertNotRegex(normalize_phone(raw), PHONE_RE)
