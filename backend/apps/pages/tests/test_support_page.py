from unittest import mock

from django.core.management import call_command
from django.test import TestCase

from apps.pages.models import FlexPage


class SupportPageTests(TestCase):
    def setUp(self):
        call_command("bootstrap_site", "--dev", verbosity=0)

    def test_creates_once_and_keeps_editor_content(self):
        call_command("seed_support_page", verbosity=0)
        page = FlexPage.objects.get(slug="devlet-destekleri")
        self.assertTrue(page.live)
        self.assertIn("8.000 TL", str(page.body))
        page.intro = "Editör metni"
        page.save_revision().publish()
        call_command("seed_support_page", verbosity=0)
        page.refresh_from_db()
        self.assertEqual(page.intro, "Editör metni")
        self.assertEqual(FlexPage.objects.filter(slug="devlet-destekleri").count(), 1)

    def test_refresh_skips_editor_edited_page(self):
        from django.contrib.auth import get_user_model

        call_command("seed_support_page", verbosity=0)
        call_command("seed_support_page", "--refresh", verbosity=0)  # seed sürümü: yenilenir
        page = FlexPage.objects.get(slug="devlet-destekleri")
        user = get_user_model().objects.create_user("editor", password="x")
        page.intro = "Editör metni"
        page.save_revision(user=user).publish()
        call_command("seed_support_page", "--refresh", verbosity=0)
        page.refresh_from_db()
        self.assertEqual(page.intro, "Editör metni")


class CalculatorsBlockTests(TestCase):
    def setUp(self):
        call_command("bootstrap_site", "--dev", verbosity=0)
        call_command("seed_guide_content", verbosity=0)

    def test_inserted_once_before_faq(self):
        call_command("add_calculators_block", verbosity=0)
        call_command("add_calculators_block", verbosity=0)
        page = FlexPage.objects.get(slug="kentsel-donusum")
        types = [b.block_type for b in page.body]
        self.assertEqual(types.count("calculators"), 1)
        if "faq" in types:
            self.assertLess(types.index("calculators"), types.index("faq"))


class SiteRevisionTests(TestCase):
    """apply_site_revision: eski seed içeriğini tanır, yeniler; ikinci çalıştırmada değişiklik yapmaz."""

    def setUp(self):
        call_command("bootstrap_site", "--dev", verbosity=0)
        call_command("seed_guide_content", verbosity=0)
        call_command("seed_support_page", verbosity=0)
        call_command("add_calculators_block", verbosity=0)

    def _old_state(self):
        from apps.pages.management.commands import apply_site_revision as rev

        about = FlexPage.objects.get(slug="hakkimizda")
        about.body = [
            (
                "rich_text",
                {
                    "is_active": True,
                    "anchor": "biz-kimiz",
                    "heading": "Biz kimiz?",
                    "body": "<p>adını yükü taşıyan vinç kancasından alır</p>",
                },
            )
        ]
        about.save_revision().publish()
        kd = FlexPage.objects.get(slug="kentsel-donusum")
        kd.body = [
            (t, {**dict(v), "intro": f"Kaç daire, {rev.OLD_CALC_MARK}, maliyet."} if t == "calculators" else v)
            for t, v in [(b.block_type, b.value) for b in kd.body]
        ]
        kd.save_revision().publish()
        sup = FlexPage.objects.get(slug="devlet-destekleri")
        sup.body = [
            (
                t,
                {**dict(v), "body": f"<p>Eski metin; koşullar {rev.OLD_LOAN_MARK}.</p>"}
                if t == "rich_text" and v.get("anchor") == "yeni-paket"
                else v,
            )
            for t, v in [(b.block_type, b.value) for b in sup.body]
        ]
        sup.save_revision().publish()

    def test_applies_and_is_idempotent(self):
        from io import StringIO

        from apps.core.models import OrganizationSettings

        self._old_state()
        call_command("apply_site_revision", verbosity=0, stdout=StringIO())
        about = FlexPage.objects.get(slug="hakkimizda")
        self.assertEqual(about.body[0].value["anchor"], "tarihce")
        self.assertIn("Kemal Kanca", str(about.body))
        self.assertNotIn("vinç", str(about.body))
        self.assertNotIn("kat karşılığında size kalacak", str(FlexPage.objects.get(slug="kentsel-donusum").body))
        self.assertIn("3.000.000 TL", str(FlexPage.objects.get(slug="devlet-destekleri").body))
        self.assertEqual(OrganizationSettings.load().founding_year, 1992)
        out = StringIO()
        call_command("apply_site_revision", stdout=out)
        self.assertIn("(0 değişiklik)", out.getvalue())

    def test_ibb_support_updates_live_wording_and_translates(self):
        """Canlıdaki "meclis kararı bekleniyor" metni yerinde değişir; sonuç EN/AR sözlüğünde eksiksizdir."""
        from io import StringIO

        from apps.pages.content import support
        from apps.pages.i18n_sync import load_dictionary, segment_id
        from apps.pages.management.commands import apply_site_revision as rev

        page = FlexPage.objects.get(slug="devlet-destekleri", locale__language_code="tr")
        seed = [(b.block_type, dict(b.value)) for b in page.body]
        old = []
        for t, v in seed:
            if v.get("anchor") == "ibb-insaat-destegi":
                continue
            if t == "rich_text":
                html = v["body"].source.replace(support.IBB_RENT_NEW, rev.OLD_IBB_RENT)
                html = html.replace(support.IBB_SUMMARY_LI, "").replace(support.IBB_SOURCE_LIS, "")
                v = {**v, "body": html.replace("18 Aralık 2026 itibarıyla", "13 Aralık 2026 itibarıyla")}
            old.append((t, v))
        page.body = old
        page.save_revision().publish()
        self.assertIn("geçmesi bekleniyor", str(page.body))

        call_command("apply_site_revision", stdout=StringIO())
        page.refresh_from_db()
        self.assertNotIn("geçmesi bekleniyor", str(page.body))
        blocks = {b.value["anchor"]: b.value for b in page.body if b.block_type == "rich_text"}
        self.assertEqual(blocks["ibb-insaat-destegi"]["body"].source, support.IBB_HTML)
        self.assertIn("13 Aralık 2026 itibarıyla", blocks["kira-yardimi"]["body"].source)
        for lang in ("en", "ar"):
            segments = load_dictionary(lang)["segments"]
            for source in ("ozet", "kira-yardimi", "ibb-insaat-destegi", "kaynaklar"):
                self.assertIn(segment_id(blocks[source]["body"].source), segments, f"{lang} {source}")
        out = StringIO()
        call_command("apply_site_revision", stdout=out)
        self.assertIn("(0 değişiklik)", out.getvalue())

    def test_legal_texts_cover_zoning_query(self):
        import re
        from io import StringIO

        from apps.core.models import OrganizationSettings
        from apps.leads.models import LegalTextVersion
        from apps.pages.content.legal import LEGAL_PAGES
        from apps.pages.i18n_sync import load_dictionary, segment_id
        from apps.pages.management.commands import apply_site_revision as rev
        from apps.pages.management.commands.seed_core_pages import org_context, render
        from apps.pages.models import LegalPage

        # Yeni kurulan site güncel metinle açılır; eski canlı metin yerine tanınan küçük bir şablon konur
        page = LegalPage.objects.get(legal_kind="aydinlatma")
        ctx = org_context(OrganizationSettings.load())
        old = "<p>{org_name}, {org_address}: eski metin</p>"
        page.body = render(old, ctx)
        page.save_revision().publish()
        before = int(LegalTextVersion.current("aydinlatma").version)
        cookie = LegalPage.objects.get(legal_kind="cerez")
        cookie.body = "<p>Editörün metni</p>"
        cookie.save_revision().publish()

        with mock.patch.dict(rev.OLD_LEGAL_TEMPLATES, {"aydinlatma": segment_id(old)}):
            err = StringIO()
            call_command("apply_site_revision", stdout=StringIO(), stderr=err)
            call_command("apply_site_revision", stdout=StringIO(), stderr=StringIO())
        page.refresh_from_db()
        cookie.refresh_from_db()
        self.assertIn("İmar durumu sorgusu", page.body)
        self.assertNotIn("kişisel veri yazılmaz", page.body)
        self.assertEqual(int(LegalTextVersion.current("aydinlatma").version), before + 1)
        self.assertEqual(cookie.body, "<p>Editörün metni</p>")
        self.assertIn("/cerez-politikasi/", err.getvalue())

        # Canlı kurum bilgileriyle oluşan metinlerin çevirisi sözlükte olmalı
        live = {
            "{org_name}": "Kanca İnşaat",
            "{org_address}": "Mehterçeşme Mahallesi Ufuk Caddesi 1972. Sokak No: 3, Esenyurt/İstanbul",
            "{org_phone}": "0212 854 17 90",
        }
        for lang in ("en", "ar"):
            segments = load_dictionary(lang)["segments"]
            for slug, title, kind, intro, body, description in LEGAL_PAGES:
                source = render(body, live)
                for text in (title, intro, source, description):
                    self.assertIn(segment_id(text), segments, f"{lang} {slug}: {text[:60]}")
                if kind == "aydinlatma":
                    translated = segments[segment_id(source)]
                    self.assertEqual(len(re.findall("<li>", translated)), len(re.findall("<li>", source)))
