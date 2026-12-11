"""Hizmet kartlarına yapay zekâ ile üretilmiş dekoratif görselleri bağlar (idempotent).

python manage.py apply_decor_images

Görseller (apps/pages/content/decor_images/) Gemini ile üretildi; hiçbiri gerçek bir
Kanca projesi değildir. Bu yüzden "Dekoratif görseller (yapay zekâ)" koleksiyonuna konur, yalnız hizmet
kartlarında kullanılır ve kartta "Temsili görsel" notu gösterilir. Proje sayfalarına,
proje vitrinine veya JSON-LD'ye asla girmez.

Kart eşleşmesi hizmet bağlantısındaki `tur=` değerine göre yapılır; editörün elle
görsel seçtiği kartlara dokunulmaz.
"""

from pathlib import Path

from django.core.files.images import ImageFile
from django.core.management.base import BaseCommand
from wagtail.images import get_image_model
from wagtail.models import Collection

from apps.pages.models import FlexPage, HomePage

IMAGES_DIR = Path(__file__).resolve().parents[2] / "content" / "decor_images"
COLLECTION = "Dekoratif görseller (yapay zekâ)"

# tur= anahtarı → (dosya, görsel başlığı / alt metin)
DECOR = {
    "kat_karsiligi": ("kanca-dekor-santiye.jpg", "Temsili görsel: İstanbul'da yükselen betonarme bina ve kule vinç"),
    "anahtar_teslim": ("kanca-dekor-ic-mekan.jpg", "Temsili görsel: teslime hazır, gün ışığı alan yeni salon"),
    "riskli_yapi_tespiti": ("kanca-dekor-karot.jpg", "Temsili görsel: eski binada kolondan karot numunesi alınması"),
    "kira_destek_danismanlik": ("kanca-dekor-danismanlik.jpg", "Temsili görsel: masada mimari planlar ve belgeler"),
}


def _key(href):
    if not href or "tur=" not in href:
        return None
    return href.split("tur=", 1)[1].split("&", 1)[0]


class Command(BaseCommand):
    help = "Hizmet kartlarına 'Temsili görsel' işaretli dekoratif görselleri bağlar."

    def handle(self, *args, **opts):
        pages = [p for p in (HomePage.objects.first(), FlexPage.objects.filter(slug="kentsel-donusum").first()) if p]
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
        path = IMAGES_DIR / filename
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
                    if key in DECOR and not it.get("image"):
                        img = self._image(key)
                        if img:
                            it["image"] = img
                            it["image_is_illustrative"] = True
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
