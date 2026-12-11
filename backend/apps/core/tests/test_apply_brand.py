import io

from django.core.management import call_command
from django.test import TestCase

from apps.core.management.commands.apply_brand import rebrand_text
from apps.core.models import OrganizationSettings


class ApplyBrandTests(TestCase):
    def test_rebrand_text(self):
        self.assertEqual(rebrand_text("YKM'nin projeleri | YKM"), "Kanca İnşaat'ın projeleri | Kanca İnşaat")
        self.assertEqual(rebrand_text("Talep YKM-2026-00001"), "Talep YKM-2026-00001")
        self.assertEqual(rebrand_text("prose-ykm"), "prose-ykm")

    def test_old_org_values_replaced_custom_kept(self):
        org = OrganizationSettings.load()
        org.brand_name, org.phone, org.city, org.district = "YKM", "+902323263535", "İzmir", "Menemen"
        org.email = "info@ornek.com"
        org.save()
        call_command("apply_brand", stdout=io.StringIO())
        org = OrganizationSettings.load()
        self.assertEqual((org.brand_name, org.city, org.district), ("Kanca İnşaat", "İstanbul", "Bahçelievler"))
        self.assertEqual(org.phone, "+902128541790")
        self.assertEqual(org.email, "info@ornek.com")
