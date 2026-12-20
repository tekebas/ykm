"""Kentsel Dönüşüm Süreci, SSS ve İstanbul'un 39 ilçe rehberinin özgün içeriğini Wagtail'e yazar.

python manage.py seed_guide_content              # içerikleri TASLAK revizyon olarak kaydeder (canlıyı değiştirmez)
python manage.py seed_guide_content --publish    # revizyonları yayınlar (hukukçu kontrolü 2026-12-10'da yapıldı)
python manage.py seed_guide_content --overwrite  # editörün doldurduğu sayfaların üzerine de yazar

- Gerçek, doğrulanabilir genel bilgi içerir (temsili değil); bu yüzden DEBUG şartı yoktur. Varsayılan
  davranış taslaktır, yayın bilinçli bir `--publish` ister. Kontrol tarihi: `approve_reviewed_content`.
- Editörün içerik girdiği sayfalara dokunmaz (`--overwrite` hariç). Boş/TASLAK sayfalar doldurulur.
- `last_reviewed` boş bırakılır: içerik kontrolünü yapan kişi panelden tarihi girer.
- İlçelerin `is_served` (hizmet bölgesi) işaretine dokunmaz.
"""

from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from apps.core.i18n import default_locale_id
from apps.locations.models import District
from apps.pages.content import guides as C
from apps.pages.models import DistrictGuidePage, DistrictIndexPage, FlexPage, HomePage

ON = {"is_active": True}


def faq_block(heading, items, anchor="sss"):
    return (
        "faq",
        {**ON, "anchor": anchor, "heading": heading, "items": [{"question": q, "answer": a} for q, a in items]},
    )


class Command(BaseCommand):
    help = "Süreç, SSS ve İstanbul ilçe rehberi içeriklerini yazar (varsayılan: taslak)."

    def add_arguments(self, parser):
        parser.add_argument("--publish", action="store_true", help="Revizyonları yayınla (hukuk kontrolünden sonra)")
        parser.add_argument("--overwrite", action="store_true", help="Editörün doldurduğu sayfaların üzerine yaz")

    def handle(self, *args, publish=False, overwrite=False, **opts):
        self.publish, self.overwrite = publish, overwrite
        self.verbose = opts.get("verbosity", 1) > 0
        if not HomePage.objects.filter(locale_id=default_locale_id()).exists():
            call_command("bootstrap_site", verbosity=0)
        call_command("seed_districts", verbosity=opts.get("verbosity", 1))
        home = HomePage.objects.filter(locale_id=default_locale_id()).get()
        with transaction.atomic():
            process = self._flex(home, "kentsel-donusum", self._process)
            sss = self._flex(home, "sss", self._sss)
            index = self._district_index(process)
            written = [self._guide(index, spec) for spec in C.DISTRICTS]
        mode = "yayınlandı" if publish else "taslak olarak kaydedildi (yayın için --publish)"
        done = sum(bool(x) for x in [process, sss, *written])
        self._log(
            self.style.SUCCESS(f"{done} sayfa {mode}. Hukuk kontrolü sonrası 'Son içerik kontrolü' tarihini girin.")
        )

    # --- ortak -----------------------------------------------------------------------
    def _log(self, msg):
        if self.verbose:
            self.stdout.write(msg)

    def _save(self, page):
        rev = page.save_revision()
        if self.publish:
            rev.publish()
        return page

    def _flex(self, home, slug, fill):
        page = home.get_children().filter(slug=slug).first()
        if page is None:
            raise CommandError(f"/{slug}/ sayfası yok: önce `bootstrap_site` çalıştırın.")
        page = page.specific
        if not isinstance(page, FlexPage):
            raise CommandError(f"/{slug}/ beklenen sayfa tipinde değil ({type(page).__name__}).")
        if page.body and not self.overwrite:
            self._log(f"  /{slug}/ editör içeriği var, atlandı.")
            return None
        fill(page)
        return self._save(page)

    # --- sayfalar --------------------------------------------------------------------
    def _process(self, page):
        P = C.PROCESS_PAGE
        page.schema_type = "Service"
        page.seo_title, page.search_description, page.intro = P["seo_title"], P["search_description"], P["intro"]
        page.body = [
            (
                "rich_text",
                {**ON, "anchor": "kisa-cevap", "heading": "Kentsel dönüşüm nasıl işler?", "body": P["summary"]},
            ),
            (
                "process_steps",
                {
                    **ON,
                    "anchor": "adimlar",
                    "heading": "Adım adım kentsel dönüşüm süreci",
                    "intro": "Yasal süreler 6306 sayılı Kanun'un güncel hâline göredir; diğer adımların "
                    "süresi binaya ve idareye göre değişir.",
                    "steps": P["steps"],
                },
            ),
            faq_block("Süreçle ilgili sık sorulan sorular", P["faq"]),
            (
                "rich_text",
                {
                    **ON,
                    "anchor": "rehberler",
                    "heading": "İlçenize özel rehber",
                    "body": "<p>İmar, zemin ve başvuru adresleri ilçeden ilçeye değişir. "
                    '<a href="/kentsel-donusum/istanbul/">İstanbul ilçe rehberlerimize</a> göz atın veya '
                    '<a href="/sss/">tüm sık sorulan soruları</a> inceleyin.</p>',
                },
            ),
            (
                "rich_text",
                {
                    **ON,
                    "anchor": "kaynaklar",
                    "heading": "Kaynaklar",
                    "body": C.sources_html(C.COMMON_SOURCES) + C.DISCLAIMER,
                },
            ),
            (
                "cta_banner",
                {
                    **ON,
                    "anchor": "",
                    "heading": "Binanız için süreci birlikte planlayalım",
                    "text": "Bina bilgilerinizi paylaşın; size uygun dönüşüm modelini ve sıradaki adımı anlatalım.",
                    "cta": {"label": "Ücretsiz ön analiz", "href": "/teklif-al/", "variant": "primary"},
                },
            ),
        ]

    def _sss(self, page):
        S = C.SSS_PAGE
        page.schema_type = "FAQPage"
        page.seo_title, page.search_description, page.intro = S["seo_title"], S["search_description"], S["intro"]
        page.body = [faq_block(heading, items, anchor) for heading, anchor, items in S["groups"]] + [
            (
                "rich_text",
                {
                    **ON,
                    "anchor": "kaynaklar",
                    "heading": "Kaynaklar",
                    "body": C.sources_html(C.COMMON_SOURCES) + C.DISCLAIMER,
                },
            ),
            (
                "cta_banner",
                {
                    **ON,
                    "anchor": "",
                    "heading": "Sorunuzun cevabını bulamadınız mı?",
                    "text": "Binanızın bilgilerini paylaşın, size özel olarak dönelim.",
                    "cta": {"label": "Ücretsiz ön analiz", "href": "/teklif-al/", "variant": "primary"},
                },
            ),
        ]

    def _district_index(self, process):
        parent = process or FlexPage.objects.filter(locale_id=default_locale_id()).get(slug="kentsel-donusum")
        index = (
            DistrictIndexPage.objects.filter(locale_id=default_locale_id()).child_of(parent).first()
            or DistrictIndexPage.objects.filter(locale_id=default_locale_id()).first()
        )
        if index is None:
            raise CommandError("İlçe rehberleri listesi yok: önce `bootstrap_site` çalıştırın.")
        stale = index.search_description in C.DISTRICT_INDEX_OLD_DESCRIPTIONS  # eski seed metni, editör değiştirmemiş
        if not index.intro or stale or self.overwrite:
            D = C.DISTRICT_INDEX
            index.intro, index.seo_title, index.search_description = D["intro"], D["seo_title"], D["search_description"]
            self._save(index)
        return index

    def _guide(self, index, spec):
        district = District.objects.get(slug=spec["slug"])
        page = DistrictGuidePage.objects.filter(locale_id=default_locale_id()).filter(district=district).first()
        name = spec["name"]
        if page is None:
            page = DistrictGuidePage(
                slug=spec["slug"],
                title=f"{name} Kentsel Dönüşüm Rehberi",
                district=district,
                answer_summary="-",
                live=self.publish,
            )  # add_child varsayılanı live=True
            index.add_child(instance=page)
        elif not page.answer_summary.startswith("TASLAK") and not self.overwrite:
            self._log(f"  {name} rehberinde editör içeriği var, atlandı.")
            return None
        page.answer_summary = spec["summary"]
        page.seo_title = f"{name} Kentsel Dönüşüm Rehberi: Süreç ve Başvuru | Kanca İnşaat"
        page.search_description = C.district_search_description(spec)
        page.body = C.district_body(spec)
        page.faq = C.district_faq(spec)
        page.sources = C.district_sources(spec)
        return self._save(page)
