"""Ana sayfa ve proje vitrinini TEMSİLİ içerikle doldurur (yalnız geliştirme/demo).

python manage.py seed_demo_content            # idempotent: eksik olanı ekler
python manage.py seed_demo_content --reset    # temsili projeleri ve görselleri silip yeniden kurar

Kurallar:
- Gerçek firma verisi yok: projeler `is_demo=True` (sitede "Temsili" rozeti, noindex, JSON-LD yok),
  görsellerin üzerinde "TEMSİLİ GÖRSEL" yazar.
- Kurum bilgileri Kanca İnşaat / biristanbulyapi.com iletişim bilgilerinden alınır (yalnız boş alanlar doldurulur). Firma doğrulanmamış rakam
  yayınlamadığı için ana sayfada rakam bloğu yoktur.
- Müşteri yorumu üretilmez (uydurma yorum yayınlanmamalı).
- DEBUG kapalıyken `--force` olmadan çalışmaz: canlı ortama yanlışlıkla örnek içerik basılmasın.
"""

import io
import random
from datetime import date

from django.conf import settings
from django.core.files.images import ImageFile
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from wagtail.images import get_image_model
from wagtail.models import Collection

from apps.core.i18n import default_locale_id
from apps.core.models import OrganizationSettings
from apps.locations.models import District
from apps.pages.models import HomePage, ProjectIndexPage, ProjectPage

DEMO_COLLECTION = "Temsili görseller"
# Marka Kanca İnşaat (2026-12-11). İletişim: müşterinin sitesi biristanbulyapi.com/iletisim (2026-12-10).
# ykmgrup.com firmaya ait değil; oradaki İzmir adresi/telefonu kullanılmaz (bkz. apply_brand).
# Doğrulanmamış referans, proje sayısı veya faaliyet yılı yok: rakam bloğu YOK, kuruluş yılı boş.
ORGANIZATION = {
    "brand_name": "Kanca İnşaat",
    "legal_name": "Kanca İnşaat",  # tam ticari unvan (Ltd./A.Ş.) netleşince panelden güncellenir
    "short_description": "Kanca İnşaat; İstanbul genelinde konut ve ticari yapılarda kentsel dönüşüm, inşaat, "
    "tadilat ve dekorasyon projelerini planlama, açık iş kapsamı ve uygulama koordinasyonuyla yürütür.",
    "phone": "+902128541790",
    "whatsapp": "+905494411008",
    "street_address": "Mehterçeşme Mahallesi Ufuk Caddesi 1972. Sokak No: 3",
    "district": "Esenyurt",
    "city": "İstanbul",
}


def fill_organization() -> OrganizationSettings:
    """Gerçek firma bilgileriyle yalnız boş alanları doldurur: editörün panelden girdiği bilgiyi ezmez."""
    org = OrganizationSettings.load()
    changed = False
    for field, value in ORGANIZATION.items():
        default = OrganizationSettings._meta.get_field(field).default
        if getattr(org, field) in ("", None, default):
            setattr(org, field, value)
            changed = True
    if changed:
        org.save()
    return org


PROJECTS = [
    {
        "slug": "kadikoy-cinar-apartmani",
        "title": "Kadıköy Çınar Apartmanı",
        "district": "Kadıköy",
        "status": "ongoing",
        "delivery_type": "kat_karsiligi",
        "unit_count": 24,
        "floor_count": 8,
        "started_on": date(2025, 9, 15),
        "summary": "1978 yapımı, riskli yapı tespiti almış 18 daireli apartman; kat karşılığı modelle "
        "24 bağımsız bölümlü, otoparklı ve deprem yönetmeliğine uygun yeni binaya dönüşüyor.",
        "story": [
            (
                "Başlangıç noktası",
                "Bina 1978 yılında, o dönemin yönetmeliğine göre inşa edilmişti. Lisanslı kuruluşun "
                "yaptığı riskli yapı tespiti sonrası malikler kat karşılığı dönüşüm için bir araya geldi.",
            ),
            (
                "Uzlaşma süreci",
                "Üç malik toplantısında daire paylaşımı, kira yardımı başvuruları ve teslim takvimi "
                "konuşuldu. Sözleşme noterde, kanunda öngörülen çoğunlukla imzalandı.",
            ),
            (
                "Bugün",
                "Kaba inşaat 5. katta. Malikler aylık ilerleme raporu ve şantiye fotoğraflarıyla süreci takip ediyor.",
            ),
        ],
        "palette": ((196, 214, 232), (120, 113, 108)),
    },
    {
        "slug": "uskudar-lale-konutlari",
        "title": "Üsküdar Lale Konutları",
        "district": "Üsküdar",
        "status": "ongoing",
        "delivery_type": "anahtar_teslim",
        "unit_count": 16,
        "floor_count": 6,
        "started_on": date(2026, 2, 1),
        "summary": "Maliklerin finansmanı kendilerinin sağladığı anahtar teslim dönüşüm: 12 daireli eski "
        "yapının yerine ısı yalıtımlı, asansörlü 16 bağımsız bölüm.",
        "story": [
            (
                "Neden anahtar teslim?",
                "Malikler arsa payından ödün vermeden, maliyeti ortak üstlenerek yeni bina "
                "istedi. Sabit fiyatlı sözleşme ve hakediş takvimiyle bütçe sürprizleri önlendi.",
            ),
            (
                "Tasarım",
                "Mevcut parsel sınırları korunarak daire planları genişletildi; sığınak ve otopark imar "
                "planına uygun şekilde bodrum katta çözüldü.",
            ),
            ("Bugün", "Temel ve bodrum perdeleri tamamlandı, kat betonlarına geçildi."),
        ],
        "palette": ((214, 222, 230), (87, 83, 78)),
    },
    {
        "slug": "kartal-yildiz-sitesi",
        "title": "Kartal Yıldız Sitesi",
        "district": "Kartal",
        "status": "planned",
        "delivery_type": "kat_karsiligi",
        "unit_count": 72,
        "floor_count": 10,
        "summary": "Üç bloklu, 54 daireli sitenin ada bazında dönüşümü. Malik uzlaşması tamamlandı, "
        "proje ve ruhsat aşamasında.",
        "story": [
            (
                "Ada bazında dönüşüm",
                "Üç ayrı parsel birleştirilerek ortak yeşil alan ve tek otopark girişi "
                "planlandı. Bu yaklaşım bina başına maliyeti düşürüp yaşam alanını büyütüyor.",
            ),
            (
                "Sıradaki adım",
                "Mimari proje belediyeye sunuldu; ruhsat sonrası tahliye takvimi maliklerle paylaşılacak.",
            ),
        ],
        "palette": ((226, 232, 240), (68, 64, 60)),
    },
    {
        "slug": "bakirkoy-akasya-apartmani",
        "title": "Bakırköy Akasya Apartmanı",
        "district": "Bakırköy",
        "status": "completed",
        "delivery_type": "kat_karsiligi",
        "unit_count": 20,
        "floor_count": 7,
        "started_on": date(2023, 4, 10),
        "delivered_on": date(2025, 2, 20),
        "summary": "16 daireli 1974 yapımı bina, kat karşılığı modelle 22 ayda yenilendi. Malikler "
        "daha geniş dairelerine iskân alınmış olarak taşındı.",
        "story": [
            (
                "Süreç",
                "Riskli yapı tespitinden anahtar teslimine 22 ay sürdü. Kira yardımı başvuruları "
                "malikler adına hazırlandı ve takip edildi.",
            ),
            (
                "Teslim",
                "Bağımsız bölümler iskân belgesiyle teslim edildi; tapular yeni kat irtifakına göre düzenlendi.",
            ),
        ],
        "palette": ((191, 219, 254), (120, 113, 108)),
    },
    {
        "slug": "maltepe-deniz-apartmani",
        "title": "Maltepe Deniz Apartmanı",
        "district": "Maltepe",
        "status": "completed",
        "delivery_type": "anahtar_teslim",
        "unit_count": 12,
        "floor_count": 5,
        "started_on": date(2023, 10, 2),
        "delivered_on": date(2025, 6, 30),
        "summary": "Küçük ölçekli, anahtar teslim dönüşüm: 10 daireli yapı yerine enerji verimliliği "
        "yüksek, 12 bağımsız bölümlü yeni bina.",
        "story": [
            (
                "Hedef",
                "Malikler kat sayısını artırmak yerine enerji sınıfı yüksek, bakım maliyeti düşük bir bina istedi.",
            ),
            ("Sonuç", "Isı pompası altyapısı, mantolama ve ortak alan aydınlatmasıyla aidat giderleri düşürüldü."),
        ],
        "palette": ((186, 230, 253), (87, 83, 78)),
    },
    {
        "slug": "kucukcekmece-gol-evleri",
        "title": "Küçükçekmece Göl Evleri",
        "district": "Küçükçekmece",
        "status": "completed",
        "delivery_type": "kat_karsiligi",
        "unit_count": 32,
        "floor_count": 8,
        "started_on": date(2022, 11, 1),
        "delivered_on": date(2024, 12, 15),
        "summary": "İki komşu apartmanın birlikte dönüşümü: 24 daire yerine ortak otoparklı, 32 bağımsız "
        "bölümlü tek blok.",
        "story": [
            (
                "İki bina, tek proje",
                "Komşu iki apartmanın malikleri parselleri birleştirmeye karar verdi; "
                "böylece otopark ve sığınak tek bodrumda çözüldü.",
            ),
            ("Teslim", "Proje takvimden 1 ay önce, iskân belgesiyle teslim edildi."),
        ],
        "palette": ((203, 213, 225), (68, 64, 60)),
    },
]

FONT_CANDIDATES = [
    "DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf",
    "/Library/Fonts/Arial.ttf",
    "C:/Windows/Fonts/arialbd.ttf",
]

FEATURED = ["kadikoy-cinar-apartmani", "bakirkoy-akasya-apartmani", "uskudar-lale-konutlari"]


def placeholder_jpeg(seed: str, sky=None, building=None, size=(1800, 1350)) -> bytes:
    """Sitenin çizim diliyle soyut cephe çizimi; altta 'TEMSİLİ GÖRSEL' etiketi. Pillow yeterli.

    Bina ortada durur: kapak (16:9) ve kart (4:5) merkez kırpmalarında da görünür. `sky`/`building` eski
    imza uyumluluğu için duruyor; renkler marka paletinden gelir.
    """
    from PIL import Image, ImageDraw, ImageFont

    rnd = random.Random(seed)
    w, h = size
    dark = rnd.random() < 0.5
    bg, line, faint = (
        ((18, 17, 15), (201, 168, 120), (70, 64, 56)) if dark else ((231, 224, 212), (122, 92, 54), (200, 190, 174))
    )
    img = Image.new("RGB", size, bg)
    d = ImageDraw.Draw(img)
    for gx in range(0, w, 60):  # ince pafta ızgarası
        d.line([(gx, 0), (gx, h)], fill=faint if gx % 300 == 0 else bg, width=1)
    for gy in range(0, h, 60):
        d.line([(0, gy), (w, gy)], fill=faint if gy % 300 == 0 else bg, width=1)
    base = int(h * 0.74)
    d.line([(0, base), (w, base)], fill=line, width=3)
    floors, fh = rnd.randint(7, 10), rnd.randint(52, 62)
    bays = rnd.choice([4, 5, 6])
    bw = bays * rnd.randint(78, 96)
    bx = (w - bw) // 2 - rnd.randint(0, 120)
    top = base - floors * fh
    d.rectangle([bx, top, bx + bw, base], outline=line, width=3)
    bay = bw / bays
    for f in range(floors):
        y = base - (f + 1) * fh
        if f:
            d.line([(bx, base - f * fh), (bx + bw, base - f * fh)], fill=line, width=1)
        for b in range(bays):
            x0 = int(bx + b * bay + 12)
            d.rectangle([x0, y + 12, int(x0 + bay - 24), y + fh - 12], outline=line, width=1)
    d.rectangle([bx + bw * 0.15, top - 40, bx + bw * 0.6, top], outline=line, width=2)
    # yan kütle
    cw, cf = rnd.randint(180, 260), rnd.randint(4, floors - 2)
    cx = bx + bw + 30
    d.rectangle([cx, base - cf * fh, cx + cw, base], outline=line, width=2)
    for i in range(1, cf):
        d.line([(cx, base - i * fh), (cx + cw, base - i * fh)], fill=line, width=1)
    # aks balonları
    for b in range(bays + 1):
        x = int(bx + b * bay)
        for yy in range(top - 120, top - 50, 12):
            d.line([(x, yy), (x, yy + 6)], fill=line, width=1)
        d.ellipse([x - 14, top - 150, x + 14, top - 122], outline=line, width=1)
    label, font = "TEMSİLİ GÖRSEL", None
    for path in FONT_CANDIDATES:  # Türkçe glif içeren bir sistem fontu
        try:
            font = ImageFont.truetype(path, 40)
            break
        except OSError:
            continue
    if font is None:  # gömülü font İ/Ö içermiyor: ASCII'ye düş
        label = "TEMSILI GORSEL"
        try:
            font = ImageFont.load_default(size=40)
        except TypeError:  # Pillow < 10.1
            font = ImageFont.load_default()
    bbox = d.textbbox((0, 0), label, font=font)
    pad = 18
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    m = (w - tw) // 2 - pad  # yatayda ortalı: 16:9 / 4:5 merkez kırpmalarında kesilmez
    ly = int(h * 0.775)
    d.rectangle([m, ly, m + tw + 2 * pad, ly + th + 2 * pad], fill=line)
    d.text((m + pad, ly + pad - bbox[1]), label, font=font, fill=bg)
    buf = io.BytesIO()
    img.save(buf, "JPEG", quality=82, optimize=True)
    return buf.getvalue()


def rt(paragraphs):
    return "".join(f"<h3>{t}</h3><p>{p}</p>" for t, p in paragraphs)


class Command(BaseCommand):
    help = "Ana sayfa + proje vitrini için TEMSİLİ içerik (yalnız geliştirme/demo)."

    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true", help="Temsili projeleri ve görselleri silip yeniden kur")
        parser.add_argument("--force", action="store_true", help="DEBUG kapalıyken de çalıştır (staging demo)")

    def handle(self, *args, reset=False, force=False, **opts):
        if not settings.DEBUG and not force:
            raise CommandError("DEBUG kapalı: canlıya örnek içerik basmamak için --force gerekli.")
        if not HomePage.objects.filter(locale_id=default_locale_id()).exists():
            call_command("bootstrap_site", "--dev", verbosity=0)
        with transaction.atomic():
            if reset:
                self._reset()
            index = ProjectIndexPage.objects.filter(locale_id=default_locale_id()).get()
            self._organization()
            self._index(index)
            # Gerçek proje varsa (import_portfolio) temsili proje basılmaz: canlı vitrine örnek karışmasın.
            real = ProjectPage.objects.filter(locale_id=default_locale_id()).filter(is_demo=False).exists()
            if not real:
                for spec in PROJECTS:
                    self._project(index, spec)
            self._home()
        what = "gerçek projeler korundu, temsili proje eklenmedi" if real else f"{len(PROJECTS)} temsili proje"
        self.stdout.write(self.style.SUCCESS(f"İçerik hazır: {what} + ana sayfa."))

    # --- yardımcılar -------------------------------------------------------------
    def _collection(self):
        root = Collection.get_first_root_node()
        found = root.get_children().filter(name=DEMO_COLLECTION).first()
        return found or root.add_child(name=DEMO_COLLECTION)

    def _image(self, key, title, palette):
        Image = get_image_model()
        full_title = f"{title} (temsili görsel)"
        existing = Image.objects.filter(title=full_title, collection__name=DEMO_COLLECTION).first()
        if existing:
            return existing
        data = placeholder_jpeg(key, *palette)
        img = Image(title=full_title, collection=self._collection())
        img.file = ImageFile(io.BytesIO(data), name=f"temsili-{key}.jpg")
        img.save()
        return img

    def _reset(self):
        for p in ProjectPage.objects.filter(locale_id=default_locale_id()).filter(is_demo=True):
            p.delete()
        get_image_model().objects.filter(collection__name=DEMO_COLLECTION).delete()
        home = HomePage.objects.filter(locale_id=default_locale_id()).get()
        home.body = []
        home.save_revision().publish()

    def _organization(self):
        fill_organization()

    def _index(self, index):
        if index.intro:
            return
        index.intro = (
            "<p>İstanbul'un farklı ilçelerinde yürüttüğümüz kentsel dönüşüm projeleri. Her projede riskli yapı "
            "tespitinden iskâna kadar süreci malikler adına yönetiyoruz.</p>"
        )
        index.seo_title = "Kentsel Dönüşüm Projeleri: Devam Eden ve Tamamlanan"
        index.search_description = (
            "İstanbul'da devam eden ve tamamlanan kentsel dönüşüm projelerimiz: ilçe, bağımsız bölüm sayısı, "
            "teslim modeli ve süreç detaylarıyla."
        )
        index.save_revision().publish()

    def _project(self, index, spec):
        existing = index.get_children().filter(slug=spec["slug"]).first()
        if existing:
            return existing.specific
        cover = self._image(spec["slug"], spec["title"], spec["palette"])
        gallery_imgs = [self._image(f"{spec['slug']}-{i}", f"{spec['title']} {i}", spec["palette"]) for i in (1, 2, 3)]
        district = District.objects.filter(name=spec["district"]).first()
        page = ProjectPage(
            slug=spec["slug"],
            title=spec["title"],
            is_demo=True,
            status=spec["status"],
            district=district,
            summary=spec["summary"],
            cover_image=cover,
            unit_count=spec["unit_count"],
            floor_count=spec["floor_count"],
            started_on=spec.get("started_on"),
            delivered_on=spec.get("delivered_on"),
            delivery_type=spec["delivery_type"],
            seo_title=f"{spec['title']} — {spec['district']} kentsel dönüşüm projesi",
            search_description=spec["summary"][:160],
            gallery=[
                (
                    "gallery",
                    {
                        "is_active": True,
                        "anchor": "galeri",
                        "heading": "Proje görselleri",
                        "images": [{"image": im, "caption": "Temsili görsel", "alt": ""} for im in gallery_imgs],
                    },
                )
            ],
            body=[
                (
                    "rich_text",
                    {"is_active": True, "anchor": "hikaye", "heading": "Proje hikâyesi", "body": rt(spec["story"])},
                ),
                (
                    "cta_banner",
                    {
                        "is_active": True,
                        "anchor": "",
                        "heading": f"{spec['district']}'de binanız için ön analiz",
                        "text": "Bina bilgilerinizi paylaşın, uzmanımız 2 iş günü içinde size dönsün.",
                        "cta": {
                            "label": "Ücretsiz ön analiz",
                            "href": f"/teklif-al/?ilce={district.slug}" if district else "/teklif-al/",
                            "variant": "primary",
                        },
                    },
                ),
            ],
        )
        index.add_child(instance=page)
        page.save_revision().publish()
        return page

    def _home(self):
        home = HomePage.objects.filter(locale_id=default_locale_id()).get()
        if home.body:  # editör içerik girdiyse dokunma
            return
        real = list(
            ProjectPage.objects.filter(locale_id=default_locale_id()).live().filter(is_demo=False).order_by("path")[:3]
        )
        featured = real or [ProjectPage.objects.filter(locale_id=default_locale_id()).get(slug=s) for s in FEATURED]
        home.seo_title = "İstanbul Kentsel Dönüşüm ve İnşaat | Kanca İnşaat"
        home.search_description = (
            "İstanbul'da riskli yapı tespitinden anahtar teslime kentsel dönüşüm: kat karşılığı, anahtar teslim "
            "müteahhitlik ve kira/devlet desteği danışmanlığı. Ücretsiz ön analiz alın."
        )
        on = {"is_active": True, "anchor": ""}
        home.body = [
            (
                "hero",
                {
                    **on,
                    "eyebrow": "Kentsel dönüşüm ve yapı · İstanbul",
                    "heading": "Kentsel dönüşümde binanız yenilenir, *komşuluğunuz kalır.*",
                    "subheading": "Riskli yapı tespitinden anahtar teslime; malik toplantısından ruhsata, kira yardımından "
                    "iskâna kadar her adımı tek sözleşme ve şeffaf bir takvimle yönetiyoruz.",
                    "highlights": [
                        "Ücretsiz ön analiz",
                        "Malik toplantılarında yanınızda",
                        "Kira ve kredi desteği danışmanlığı",
                    ],
                    "image": None,
                    "ctas": [
                        {"label": "Ücretsiz ön analiz al", "href": "/teklif-al/", "variant": "primary"},
                        {"label": "Projelerimizi inceleyin", "href": "/projeler/", "variant": "secondary"},
                    ],
                    "projects": [],
                },
            ),
            (
                "services",
                {
                    **on,
                    "anchor": "yaklasim",
                    "heading": "Şeffaf, planlı, *takip edilebilir.*",
                    "intro": "Her projede aynı üç ilkeyle çalışıyoruz.",
                    "items": [
                        {
                            "title": "Açık iletişim",
                            "description": "İş kapsamını, takvimi ve beklentileri en baştan "
                            "netleştirir, her aşamada malikleri bilgilendiririz.",
                            "href": "",
                            "link_label": "",
                        },
                        {
                            "title": "Teknik yaklaşım",
                            "description": "Yetkin ekip, uygun süreç ve ölçülebilir sonuç "
                            "odaklı çalışırız; proje ve uygulamayı tek elden koordine ederiz.",
                            "href": "",
                            "link_label": "",
                        },
                        {
                            "title": "Uzun vadeli iş birliği",
                            "description": "Teslimle bitmeyen, garanti ve teslim sonrası "
                            "desteği kapsayan sürdürülebilir bir ilişki kurarız.",
                            "href": "",
                            "link_label": "",
                        },
                    ],
                },
            ),
            (
                "services",
                {
                    **on,
                    "anchor": "hizmetler",
                    "heading": "Binanıza uygun dönüşüm modelini *birlikte seçelim.*",
                    "intro": "Her binanın arsa payı, malik yapısı ve bütçesi farklı. Ön analizde size en uygun modeli "
                    "artıları ve riskleriyle anlatıyoruz.",
                    "items": [
                        {
                            "title": "Kat karşılığı dönüşüm",
                            "description": "Maliklerden nakit talep etmeden, arsa payı karşılığında yeni bina. "
                            "Paylaşım oranı ve teslim takvimi sözleşmede netleşir.",
                            "href": "/teklif-al/?tur=kat_karsiligi",
                            "link_label": "Ön analiz iste",
                        },
                        {
                            "title": "Anahtar teslim müteahhitlik",
                            "description": "Arsanın tamamı maliklerde kalır; maliyeti siz üstlenir, inşaatı "
                            "sabit fiyatlı sözleşme ve hakediş takvimiyle biz yürütürüz.",
                            "href": "/teklif-al/?tur=anahtar_teslim",
                            "link_label": "Teklif iste",
                        },
                        {
                            "title": "Riskli yapı tespiti",
                            "description": "Bakanlıkça lisanslı kuruluşlarla tespit başvurusunu, belge "
                            "hazırlığını ve tapu şerhi sürecini sizin adınıza takip ederiz.",
                            "href": "/teklif-al/?tur=riskli_yapi_tespiti",
                            "link_label": "Süreci başlat",
                        },
                        {
                            "title": "Kira ve devlet desteği danışmanlığı",
                            "description": "Kira yardımı, faiz destekli kredi ve hibe başvurularında "
                            "uygunluk kontrolü ve evrak takibi.",
                            "href": "/teklif-al/?tur=kira_destek_danismanlik",
                            "link_label": "Danışmanlık al",
                        },
                    ],
                },
            ),
            (
                "process_steps",
                {
                    **on,
                    "anchor": "surec",
                    "heading": "Kentsel dönüşüm adım adım *nasıl ilerler?*",
                    "intro": "Süreler binaya, malik sayısına ve belediyeye göre değişir; aşağıdakiler tipik aralıklardır.",
                    "steps": [
                        {
                            "title": "Ücretsiz ön analiz",
                            "description": "Bina yaşı, kat ve bağımsız bölüm sayısı, imar "
                            "durumu ve malik yapısına göre uygun dönüşüm modelini çıkarırız.",
                            "duration": "2-5 iş günü",
                        },
                        {
                            "title": "Riskli yapı tespiti",
                            "description": "Lisanslı kuruluş binadan karot numunesi alır, "
                            "rapor Müdürlük onayıyla kesinleşir ve tapuya şerh düşülür.",
                            "duration": "4-8 hafta",
                        },
                        {
                            "title": "Malik uzlaşması ve sözleşme",
                            "description": "Malik toplantılarında paylaşım, takvim ve "
                            "kira yardımı konuşulur; sözleşme kanunda öngörülen çoğunlukla noterde imzalanır.",
                            "duration": "1-3 ay",
                        },
                        {
                            "title": "Proje ve ruhsat",
                            "description": "Mimari, statik ve tesisat projeleri hazırlanır, "
                            "belediyeden yapı ruhsatı alınır.",
                            "duration": "2-4 ay",
                        },
                        {
                            "title": "Tahliye, yıkım ve inşaat",
                            "description": "Tahliye ve yıkımın ardından inşaat başlar. "
                            "Malikler aylık ilerleme raporu ve fotoğraflarla süreci izler.",
                            "duration": "14-20 ay",
                        },
                        {
                            "title": "İskân ve teslim",
                            "description": "Yapı kullanma izin belgesi alınır, bağımsız bölümler "
                            "teslim edilir ve tapular yeni kat irtifakına göre düzenlenir.",
                            "duration": "1-2 ay",
                        },
                    ],
                },
            ),
            (
                "featured_projects",
                {**on, "anchor": "projeler", "heading": "Öne çıkan *projeler*", "projects": featured},
            ),
            (
                "faq",
                {
                    **on,
                    "anchor": "sss",
                    "heading": "Kentsel dönüşüm hakkında sık sorulan sorular",
                    "items": [
                        {
                            "question": "Kentsel dönüşüm süreci ne kadar sürer?",
                            "answer": "<p>Riskli yapı tespitinden "
                            "anahtar teslimine kadar tipik olarak 20-30 ay sürer. Malik uzlaşması ve ruhsat süreleri "
                            "toplam süreyi en çok etkileyen adımlardır.</p>",
                        },
                        {
                            "question": "Kat karşılığı ile anahtar teslim arasındaki fark nedir?",
                            "answer": "<p>Kat "
                            "karşılığında malikler nakit ödemez, müteahhit arsa payının bir kısmı karşılığında inşaatı "
                            "üstlenir. Anahtar teslimde arsanın tamamı maliklerde kalır, inşaat bedelini malikler öder.</p>",
                        },
                        {
                            "question": "Tüm maliklerin onayı gerekiyor mu?",
                            "answer": "<p>Hayır. Riskli yapı olarak "
                            "tespit edilen binalarda kararlar 6306 sayılı Kanun'da öngörülen çoğunlukla alınabilir. "
                            "Güncel oranları ön analizde binanıza göre birlikte değerlendiririz.</p>",
                        },
                        {
                            "question": "İnşaat süresince kira yardımı alabilir miyim?",
                            "answer": "<p>Riskli yapı tespiti "
                            "yapılmış binalarda malikler ve kiracılar, Bakanlığın belirlediği koşullarla kira yardımına "
                            "başvurabilir. Başvuru evraklarını sizin adınıza hazırlıyoruz.</p>",
                        },
                        {
                            "question": "Ön analiz ücretli mi?",
                            "answer": "<p>Hayır. Ön analiz ücretsizdir ve sizi herhangi bir sözleşmeye bağlamaz.</p>",
                        },
                    ],
                },
            ),
            (
                "cta_banner",
                {
                    # Kapalı: aynı çağrı her sayfanın footer'ında var (ufuk, 2026-12-13)
                    **on,
                    "is_active": False,
                    "heading": "Binanız için ilk adımı *bugün atın.*",
                    "text": "Birkaç dakikalık formu doldurun, uzmanımız 2 iş günü içinde size dönsün.",
                    "cta": {"label": "Ücretsiz ön analiz al", "href": "/teklif-al/", "variant": "primary"},
                },
            ),
        ]
        home.save_revision().publish()
