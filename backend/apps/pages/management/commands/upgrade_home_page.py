"""Ana sayfayı projelerle açılan düzene taşır (idempotent; metinlere dokunmaz).

python manage.py upgrade_home_page

- Sondaki "Binanız için ilk adımı bugün atın" bandı footer'daki çağrının tekrarı: kapatılır (silinmez).
- Hero başlığı: eski seed metni ("…tek elden.") duruyorsa HERO_HEADING ile değiştirilir.
- Hero: "Vitrin projeleri" boşsa ya da hâlâ ilk otomatik seçimse (yalnız SHOWCASE_OLD projeleri)
  SHOWCASE'teki projeleri koyar; hero bu projelerin kapaklarından tam ekran gayrimenkul vitrinine
  dönüşür. Editörün seçtiği başka bir vitrine dokunulmaz.
- "Öne çıkan projeler" bölümünü hero'nun hemen arkasına taşır ve başlığını "Projelerimiz" yapar
  (editör başlığı değiştirdiyse korunur).
- Sıra: hero → projeler → dönüşüm modelleri → süreç → yaklaşım → SSS → CTA (bilinmeyen bloklar
  sondan önce, eski sıralarıyla).
"""

from django.core.management.base import BaseCommand, CommandError

from apps.core.i18n import default_locale_id
from apps.pages.models import HomePage, ProjectPage

ORDER = ["hero", "featured_projects", "services:hizmetler", "process_steps", "services:yaklasim", "faq", "cta_banner"]
# Açılış vitrini: geniş, yüksek çözünürlüklü kapağı olan projeler (sıra = vitrin sırası)
SHOWCASE = [
    "elmas-istanbul-konaklari",  # ufuk, 2026-12-18: Elmas 1. sırada
    "bahcelievler-konut-projesi",
    "yenibosna-kentsel-donusum-projesi",
    "istanbul-rezidans-esenyurt",
]
SHOWCASE_OLD = {"yenibosna-kentsel-donusum-projesi", "elmas-istanbul-konaklari", "istanbul-rezidans-esenyurt"}
# Hero başlığı: eski seed metni duruyorsa (editör değiştirmediyse) yenisiyle değiştirilir
OLD_HERO_HEADINGS = {"İstanbul'da kentsel dönüşüm, *tek elden.*"}
HOME_CTA_HEADINGS = {"Binanız için ilk adımı *bugün atın.*"}
HERO_HEADING = "Kentsel dönüşümde binanız yenilenir, *komşuluğunuz kalır.*"
OLD_PROJECTS_HEADINGS = {"Öne çıkan *projeler*", "Öne çıkan projeler", "Projelerimiz"}


def _key(btype, value):
    anchor = value.get("anchor") if hasattr(value, "get") else ""
    return f"{btype}:{anchor}" if btype == "services" else btype


class Command(BaseCommand):
    help = "Ana sayfayı projelerle açılan düzene taşır."

    def handle(self, *args, **opts):
        home = HomePage.objects.filter(locale_id=default_locale_id()).first()
        if home is None:
            raise CommandError("Ana sayfa yok: önce bootstrap_site çalıştırın.")
        live = ProjectPage.objects.filter(locale_id=default_locale_id()).live().public().filter(is_demo=False)
        by_slug = {p.slug: p for p in live.filter(slug__in=SHOWCASE)}
        projects = [by_slug[s] for s in SHOWCASE if s in by_slug] or list(live.order_by("title")[:6])
        blocks = [(b.block_type, b.value) for b in home.body]
        changed = []

        for btype, value in blocks:
            # Ana sayfa sonundaki çağrı bandı footer'daki çağrıyla aynı: seed metni duruyorsa kapatılır
            if btype == "cta_banner" and value.get("is_active") and value.get("heading") in HOME_CTA_HEADINGS:
                value["is_active"] = False
                changed.append("tekrarlayan çağrı bandı kapatıldı")
            if btype == "hero" and value.get("heading") in OLD_HERO_HEADINGS:
                value["heading"] = HERO_HEADING
                changed.append("hero başlığı")
            current = {p.slug for p in value.get("projects", []) if p} if btype == "hero" else set()
            order = [p.slug for p in value.get("projects", []) if p] if btype == "hero" else []
            auto = current <= SHOWCASE_OLD or current == set(SHOWCASE)  # bizim önceki otomatik seçimimiz
            if btype == "hero" and auto and projects and order != [p.slug for p in projects]:
                value["projects"] = projects
                changed.append("hero vitrini")
            if btype == "featured_projects" and value.get("heading") in OLD_PROJECTS_HEADINGS:
                if value["heading"] != "Projelerimiz":
                    value["heading"] = "Projelerimiz"
                    changed.append("proje başlığı")

        rank = {k: i for i, k in enumerate(ORDER)}
        ordered = sorted(
            enumerate(blocks),
            key=lambda t: (rank.get(_key(*t[1]), len(ORDER) - 1.5), t[0]),
        )
        new = [b for _, b in ordered]
        if [b[0] for b in new] != [b[0] for b in blocks] or [_key(*b) for b in new] != [_key(*b) for b in blocks]:
            changed.append("bölüm sırası")

        if not changed:
            self.stdout.write("Ana sayfa zaten güncel; değişiklik yok.")
            return
        home.body = new
        rev = home.save_revision()
        if home.live:
            rev.publish()
        self.stdout.write(self.style.SUCCESS(f"Ana sayfa güncellendi: {', '.join(changed)}."))
