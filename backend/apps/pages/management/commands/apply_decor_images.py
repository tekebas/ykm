"""Hizmet kartlarına yapay zekâ ile üretilmiş dekoratif görselleri bağlar (idempotent).

python manage.py apply_decor_images

Görseller (apps/pages/content/decor_images/) Gemini ile üretildi; hiçbiri gerçek bir
Kanca projesi değildir. Bu yüzden "Dekoratif görseller (yapay zekâ)" koleksiyonuna konur, yalnız hizmet
kartlarında kullanılır (sitede "Temsili görsel" notu ufuk'un isteğiyle gösterilmiyor). Proje sayfalarına,
proje vitrinine veya JSON-LD'ye asla girmez.

Kart eşleşmesi hizmet bağlantısındaki `tur=` değerine göre yapılır; editörün elle
görsel seçtiği kartlara dokunulmaz. REPLACED'deki eski dekor görseli kartta duruyorsa yenisiyle
değiştirilir (2026-12-13: anahtar teslim kartında manzarası beğenilmeyen salon yerine Elmas İstanbul
Konakları'nın salon görselleştirmesi; gerçek proje olduğundan proje koleksiyonundaki dosya kullanılır).
"""

from pathlib import Path

from django.core.files.images import ImageFile
from django.core.management.base import BaseCommand
from wagtail.images import get_image_model
from wagtail.models import Collection

from apps.core.i18n import default_locale_id
from apps.pages.models import FlexPage, HomePage

IMAGES_DIR = Path(__file__).resolve().parents[2] / "content" / "decor_images"
PORTFOLIO_DIR = Path(__file__).resolve().parents[2] / "content" / "portfolio_images"
PROJECT_PREFIX = "proje:"  # gerçek proje görselleştirmesi (portfolio_images); "temsili" değildir
COLLECTION = "Dekoratif görseller (yapay zekâ)"

# tur= anahtarı → (dosya, görsel başlığı / alt metin)
DECOR = {
    "kat_karsiligi": (
        "kanca-hizmet-donusum.jpg",
        "Temsili görsel: eski apartmanın yanında yenilenmiş modern konut binası",
    ),
    "anahtar_teslim": (
        "kanca-hizmet-anahtar-teslim.jpg",
        "Temsili görsel: teslime hazırlanan yeni konut binası ve şantiye mühendisi",
    ),
    "riskli_yapi_tespiti": (
        "kanca-hizmet-riskli-yapi.jpg",
        "Temsili görsel: mühendisin eski binada kolon ölçümü yapması",
    ),
    "kira_destek_danismanlik": (
        "kanca-hizmet-danismanlik.jpg",
        "Temsili görsel: malik çiftle planlar üzerinde danışmanlık görüşmesi",
    ),
}

# Kartlardan kaldırılan eski görseller (başlıkla): kartta duruyorsa DECOR'daki yenisi konur
REPLACED = {
    "kat_karsiligi": {"Temsili görsel: İstanbul'da yükselen betonarme bina ve kule vinç"},
    "anahtar_teslim": {
        "Temsili görsel: teslime hazır, gün ışığı alan yeni salon",
        "Elmas İstanbul Konakları: teslime hazır salon ve yemek alanı (görselleştirme)",
    },
    "riskli_yapi_tespiti": {"Temsili görsel: eski binada kolondan karot numunesi alınması"},
    "kira_destek_danismanlik": {"Temsili görsel: masada mimari planlar ve belgeler"},
}


def _key(href):
    if not href or "tur=" not in href:
        return None
    return href.split("tur=", 1)[1].split("&", 1)[0]


class Command(BaseCommand):
    help = "Hizmet kartlarına 'Temsili görsel' işaretli dekoratif görselleri bağlar."

    def handle(self, *args, **opts):
        pages = [
            p
            for p in (
                HomePage.objects.filter(locale_id=default_locale_id()).first(),
                FlexPage.objects.filter(locale_id=default_locale_id()).filter(slug="kentsel-donusum").first(),
            )
            if p
        ]
        total = 0
        for page in pages:
            count = self._apply(page)
            total += count
            if count:
                self.stdout.write(f"{page.title}: {count} karta görsel eklendi.")
        self.stdout.write(self.style.SUCCESS(f"Dekoratif görseller hazır ({total} kart)."))

    def _collection(self):
        root = Collection.get_first_root_node()
        found = root.get_children().filter(name=COLLECTION).first()
        return found or root.add_child(name=COLLECTION)

    def _image(self, key):
        filename, title = DECOR[key]
        project = filename.startswith(PROJECT_PREFIX)
        filename = filename.removeprefix(PROJECT_PREFIX)
        path = (PORTFOLIO_DIR if project else IMAGES_DIR) / filename
        if not path.exists():
            return None
        Image = get_image_model()
        existing = Image.objects.filter(title=title, collection__name=COLLECTION).first()
        if existing:
            return existing
        img = Image(title=title, description=title, collection=self._collection())
        with open(path, "rb") as fh:
            img.file = ImageFile(fh, name=filename)
            img.save()
        return img

    def _apply(self, page):
        changed = 0
        out = []
        for b in page.body:
            value = b.value
            if b.block_type == "services":
                items = []
                for it in value["items"]:
                    it = dict(it)
                    key = _key(it.get("href"))
                    old = it.get("image")
                    stale = old is not None and old.title in REPLACED.get(key, ())
                    if key in DECOR and (not old or stale):
                        img = self._image(key)
                        if img:
                            it["image"] = img
                            # proje görselleştirmesi gerçek projedir; yalnız yapay zekâ görselleri "temsili"
                            it["image_is_illustrative"] = not DECOR[key][0].startswith(PROJECT_PREFIX)
                            changed += 1
                    items.append(it)
                value = dict(value)
                value["items"] = items
            out.append((b.block_type, value))
        if changed:
            page.body = out
            rev = page.save_revision()
            if page.live:
                rev.publish()
        return changed
