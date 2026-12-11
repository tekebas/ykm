"""Ana sayfayı projelerle açılan düzene taşır (idempotent; metinlere dokunmaz).

python manage.py upgrade_home_page

- Hero: boşsa "Vitrin projeleri" alanına yayındaki gerçek (temsili olmayan) projeleri koyar; hero
  bu projelerin kapak fotoğraflarından tam ekran vitrine dönüşür.
- "Öne çıkan projeler" bölümünü hero'nun hemen arkasına taşır ve başlığını "Projelerimiz" yapar
  (editör başlığı değiştirdiyse korunur).
- Sıra: hero → projeler → dönüşüm modelleri → süreç → yaklaşım → SSS → CTA (bilinmeyen bloklar
  sondan önce, eski sıralarıyla).
"""

from django.core.management.base import BaseCommand, CommandError

from apps.pages.models import HomePage, ProjectPage

ORDER = ["hero", "featured_projects", "services:hizmetler", "process_steps", "services:yaklasim", "faq", "cta_banner"]
OLD_PROJECTS_HEADINGS = {"Öne çıkan *projeler*", "Öne çıkan projeler", "Projelerimiz"}


def _key(btype, value):
    anchor = value.get("anchor") if hasattr(value, "get") else ""
    return f"{btype}:{anchor}" if btype == "services" else btype


class Command(BaseCommand):
    help = "Ana sayfayı projelerle açılan düzene taşır."

    def handle(self, *args, **opts):
        home = HomePage.objects.first()
        if home is None:
            raise CommandError("Ana sayfa yok: önce bootstrap_site çalıştırın.")
        projects = list(ProjectPage.objects.live().public().filter(is_demo=False).order_by("title")[:6])
        blocks = [(b.block_type, b.value) for b in home.body]
        changed = []

        for btype, value in blocks:
            if btype == "hero" and not [p for p in value.get("projects", []) if p] and projects:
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
