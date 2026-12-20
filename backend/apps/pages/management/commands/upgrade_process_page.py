"""Kentsel Dönüşüm sayfasını rakip vitrin düzenine taşır (idempotent, metinlere dokunmaz).

python manage.py upgrade_process_page

- Başlık görseli boşsa gerçek proje fotoğrafını (Projeler koleksiyonu) koyar.
- Ana sayfadaki "Hizmetler" (dönüşüm modelleri) bloğunu kısa cevabın arkasına kopyalar.
- Süreç adımlarından sonra gerçek (temsili olmayan, yayındaki) projeleri gösterir.
- "İlçenize özel rehber" metin bloğunu, Avrupa / Anadolu yakası diye gruplu ilçe rehberi
  bağlantılarıyla değiştirir.
Hukukçu kontrolünden geçmiş metin blokları (kısa cevap, süreç, SSS, kaynaklar) aynen kalır.
Editör sayfaya zaten ilçe bağlantıları bloğu eklediyse hiçbir şey yapmaz.
"""

from django.core.management.base import BaseCommand, CommandError
from wagtail.images import get_image_model

from apps.core.i18n import default_locale_id
from apps.pages.content import portfolio
from apps.pages.models import FlexPage, HomePage, ProjectPage

DISTRICT_INTRO = (
    "İmar durumu, zemin yapısı ve belediye başvuru adresleri ilçeden ilçeye değişir. "
    "İlçenizi seçin, size özel rehberi okuyun."
)


class Command(BaseCommand):
    help = "Kentsel Dönüşüm sayfasına başlık görseli, hizmetler, projeler ve ilçe bağlantıları ekler."

    def handle(self, *args, **opts):
        page = FlexPage.objects.filter(locale_id=default_locale_id()).filter(slug="kentsel-donusum").first()
        if page is None:
            raise CommandError("Kentsel Dönüşüm sayfası yok: önce seed_guide_content çalıştırın.")
        if any(b.block_type == "district_links" for b in page.body):
            self.stdout.write("Sayfa zaten güncel; değişiklik yok.")
            return

        changed = []
        if page.hero_image_id is None:
            img = get_image_model().objects.filter(collection__name=portfolio.COLLECTION).order_by("id").first()
            if img:
                page.hero_image = img
                changed.append("başlık görseli")

        blocks = [(b.block_type, b.value) for b in page.body]
        out = []
        for btype, value in blocks:
            anchor = value.get("anchor") if hasattr(value, "get") else None
            if btype == "rich_text" and anchor == "rehberler":
                out.append(
                    (
                        "district_links",
                        {
                            "is_active": True,
                            "anchor": "rehberler",
                            "heading": "İlçenize özel rehber",
                            "intro": DISTRICT_INTRO,
                        },
                    )
                )
                changed.append("ilçe bağlantıları")
                continue
            out.append((btype, value))
            if btype == "rich_text" and anchor == "kisa-cevap":
                services = self._home_services()
                if services is not None:
                    out.append(("services", services))
                    changed.append("hizmetler")
            if btype == "process_steps":
                projects = list(
                    ProjectPage.objects.filter(locale_id=default_locale_id())
                    .live()
                    .public()
                    .filter(is_demo=False)
                    .order_by("title")[:6]
                )
                if projects:
                    out.append(
                        (
                            "featured_projects",
                            {"is_active": True, "anchor": "projeler", "heading": "Projelerimiz", "projects": projects},
                        )
                    )
                    changed.append("projeler")

        page.body = out
        rev = page.save_revision()
        if page.live:
            rev.publish()
        self.stdout.write(self.style.SUCCESS(f"Kentsel Dönüşüm sayfası güncellendi: {', '.join(changed) or 'yok'}."))

    def _home_services(self):
        home = HomePage.objects.filter(locale_id=default_locale_id()).first()
        if home is None:
            return None
        for b in home.body:
            if b.block_type == "services" and b.value.get("anchor") == "hizmetler":
                v = b.value
                return {
                    "is_active": True,
                    "anchor": "modeller",
                    "heading": v["heading"],
                    "intro": v["intro"],
                    "items": [dict(it) for it in v["items"]],
                }
        return None
