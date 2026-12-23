"""Editörün sıralayıp pasife alabildiği sayfa blokları (StreamField).

Her blok `is_active` taşır: editör bloğu silmeden yayından kaldırabilir. API, pasif
blokları çıkarır (bkz. ActiveStreamField serileştiricisi, apps.pages.serializers).
"""

from wagtail import blocks
from wagtail.documents.blocks import DocumentChooserBlock as _DocumentChooserBlock
from wagtail.images.blocks import ImageChooserBlock as _ImageChooserBlock
from wagtail.rich_text import expand_db_html
from wagtail.snippets.blocks import SnippetChooserBlock as _SnippetChooserBlock

from .media import rendition_rep


# --- API dostu temel bloklar: headless istemciye id yerine kullanıma hazır veri verir ---
def image_rep(image, spec="max-1600x1600"):
    return rendition_rep(image, spec)


def first_portrait(project):
    """Projenin yayındaki galerisinin ilk görseli dikey çekilmişse o görsel; değilse None."""
    for b in getattr(project, "gallery", None) or []:
        if b.block_type != "gallery" or not b.value.get("is_active", True):
            continue
        image = next((i["image"] for i in b.value["images"] if i["image"]), None)
        return image if image and image.height > image.width else None
    return None


class ImageChooserBlock(_ImageChooserBlock):
    def get_api_representation(self, value, context=None):
        return image_rep(value)


class RichTextBlock(blocks.RichTextBlock):
    """İç linkleri (<a linktype="page">) gerçek yollara çevirilmiş HTML döner."""

    def get_api_representation(self, value, context=None):
        return expand_db_html(value.source) if value else ""


class DocumentChooserBlock(_DocumentChooserBlock):
    def get_api_representation(self, value, context=None):
        if not value:
            return None
        return {"title": value.title, "url": value.url, "file_extension": value.file_extension}


class SnippetChooserBlock(_SnippetChooserBlock):
    def get_api_representation(self, value, context=None):
        if value is None or getattr(value, "consent_on_file", True) is False:
            return None  # yayın izni yoksa gösterilmez
        rep = getattr(value, "get_api_representation", None)
        return rep() if rep else {"id": value.pk, "title": str(value)}


def _context_locale(context) -> int | None:
    """API bağlamındaki sayfa dili (ActiveStreamField ekler)."""
    return (context or {}).get("locale_id")


class ProjectChooserBlock(blocks.PageChooserBlock):
    def get_api_representation(self, value, context=None):
        locale_id = _context_locale(context)
        if value and locale_id and value.locale_id != locale_id:
            # Çeviri sayfasında seçili Türkçe proje → aynı projenin o dildeki yayındaki çevirisi (varsa)
            translated = value.get_translations().filter(locale_id=locale_id).live().first()
            value = translated or value
        if not value or not value.live:
            return None
        p = value.specific
        return {
            "id": p.pk,
            "title": p.title,
            "path": p.get_url_parts()[2] if p.get_url_parts() else None,
            "summary": getattr(p, "summary", ""),
            "status": getattr(p, "status", ""),
            "district": getattr(getattr(p, "district", None), "name", None),
            "neighbourhood": getattr(getattr(p, "neighbourhood", None), "name", None),
            "unit_count": getattr(p, "unit_count", None),
            "floor_count": getattr(p, "floor_count", None),
            "is_demo": getattr(p, "is_demo", False),
            "thumb": image_rep(getattr(p, "cover_image", None), "fill-800x1000"),
            "cover": image_rep(getattr(p, "cover_image", None), "fill-1600x1000"),
            # tam ekran vitrin (hero): geniş ekranda yumuşamasın
            "hero": image_rep(getattr(p, "cover_image", None), "fill-2400x1350"),
            # mobil vitrin: editörün dikey kapağı, yoksa galerinin dikey ilk fotoğrafı (o da yoksa kapak kırpılır)
            "hero_tall": image_rep(getattr(p, "mobile_cover", None) or first_portrait(p), "width-1200"),
            "photo_count": getattr(p, "photo_count", 0),
        }


class BaseSectionBlock(blocks.StructBlock):
    is_active = blocks.BooleanBlock(label="Yayında", required=False, default=True)
    anchor = blocks.RegexBlock(
        regex=r"^[a-z0-9-]*$", required=False, label="Bağlantı kimliği (#)", help_text="ör. surec"
    )


class CTAButtonBlock(blocks.StructBlock):
    label = blocks.CharBlock(max_length=40)
    href = blocks.CharBlock(max_length=300, help_text="İç bağlantı (/teklif-al) veya tam URL")
    variant = blocks.ChoiceBlock(choices=[("primary", "Birincil"), ("secondary", "İkincil")], default="primary")


class HeroBlock(BaseSectionBlock):
    eyebrow = blocks.CharBlock(required=False, max_length=60)
    heading = blocks.CharBlock(max_length=120, help_text="Sayfanın H1'i yalnız ilk hero'da kullanılır.")
    subheading = blocks.TextBlock(required=False, max_length=300)
    highlights = blocks.ListBlock(
        blocks.CharBlock(max_length=60),
        max_num=4,
        required=False,
        label="Güven maddeleri",
        help_text="CTA altında kısa maddeler, ör. 'Ücretsiz ön analiz'",
    )
    image = ImageChooserBlock(required=False)
    projects = blocks.ListBlock(
        ProjectChooserBlock(page_type="pages.ProjectPage"),
        max_num=6,
        required=False,
        label="Vitrin projeleri",
        help_text="Doluysa hero, bu projelerin kapak fotoğraflarından tam ekran bir vitrin olur (görselin yerine).",
    )
    ctas = blocks.ListBlock(CTAButtonBlock(), max_num=2, required=False)

    class Meta:
        icon = "pick"
        label = "Hero"


class RichTextSectionBlock(BaseSectionBlock):
    heading = blocks.CharBlock(required=False, max_length=120)
    body = RichTextBlock(features=["h2", "h3", "bold", "italic", "ol", "ul", "link", "document-link"])

    class Meta:
        icon = "doc-full"
        label = "Metin bölümü"


class StatItemBlock(blocks.StructBlock):
    value = blocks.CharBlock(max_length=20, help_text="ör. 1.200+")
    label = blocks.CharBlock(max_length=60)
    source_note = blocks.CharBlock(required=False, max_length=120, help_text="Doğrulanabilir kaynak/dönem")


class StatsBlock(BaseSectionBlock):
    heading = blocks.CharBlock(required=False, max_length=120)
    items = blocks.ListBlock(StatItemBlock(), min_num=1, max_num=6)

    class Meta:
        icon = "order"
        label = "Rakamlar"


class ProcessStepBlock(blocks.StructBlock):
    title = blocks.CharBlock(max_length=80)
    description = blocks.TextBlock(max_length=600)
    duration = blocks.CharBlock(required=False, max_length=40, help_text="ör. 2-4 hafta")


class ProcessStepsBlock(BaseSectionBlock):
    """Kentsel dönüşüm süreci. Frontend HowTo değil, sıralı liste + ItemList olarak işaretler."""

    heading = blocks.CharBlock(max_length=120)
    intro = blocks.TextBlock(required=False, max_length=400)
    steps = blocks.ListBlock(ProcessStepBlock(), min_num=1)

    class Meta:
        icon = "list-ol"
        label = "Süreç adımları"


class FAQItemBlock(blocks.StructBlock):
    question = blocks.CharBlock(max_length=200)
    answer = RichTextBlock(features=["bold", "italic", "ol", "ul", "link"])


class FAQBlock(BaseSectionBlock):
    """Görünür SSS. FAQPage JSON-LD yalnız bu bloktaki görünür içerikten üretilir."""

    heading = blocks.CharBlock(default="Sık sorulan sorular", max_length=120)
    items = blocks.ListBlock(FAQItemBlock(), min_num=1)

    class Meta:
        icon = "help"
        label = "SSS"


class GalleryBlock(BaseSectionBlock):
    heading = blocks.CharBlock(required=False, max_length=120)
    images = blocks.ListBlock(
        blocks.StructBlock(
            [
                ("image", ImageChooserBlock()),
                ("caption", blocks.CharBlock(required=False, max_length=160)),
                ("alt", blocks.CharBlock(required=False, max_length=160, help_text="Boşsa görsel başlığı kullanılır")),
            ]
        )
    )

    class Meta:
        icon = "image"
        label = "Galeri"


class PlanImageChooserBlock(_ImageChooserBlock):
    """Kat planı görseli: sayfa içi gösterim (max 1600) + büyütme için yüksek çözünürlük (max 2800)."""

    def get_api_representation(self, value, context=None):
        rep = image_rep(value)
        if rep:
            rep["zoom"] = image_rep(value, "max-2800x2800")
        return rep


class PlanRoomBlock(blocks.StructBlock):
    name = blocks.CharBlock(label="Mekân", max_length=60)
    area = blocks.DecimalBlock(label="Alan (m²)", min_value=0, max_digits=7, decimal_places=2)


class FloorPlanBlock(blocks.StructBlock):
    """Proje sayfasındaki 'Kat planları' bölümünün bir planı (kat, daire tipi ya da vaziyet planı)."""

    kind = blocks.ChoiceBlock(
        label="Plan türü",
        choices=[("unit", "Daire planı"), ("floor", "Kat planı"), ("site", "Vaziyet planı")],
        default="unit",
    )
    title = blocks.CharBlock(label="Başlık", max_length=80, help_text="ör. A Blok · Normal kat, orta daire")
    unit_type = blocks.CharBlock(label="Daire tipi", required=False, max_length=30, help_text="ör. 3+1, 4+1 dubleks")
    count = blocks.IntegerBlock(label="Adet", required=False, min_value=1, help_text="Bu tipten kaç daire var")
    net_area = blocks.DecimalBlock(label="Net alan (m²)", required=False, max_digits=8, decimal_places=2)
    gross_area = blocks.DecimalBlock(
        label="Brüt alan (m²)", required=False, max_digits=8, decimal_places=2, help_text="Kat planında: kat alanı"
    )
    rooms = blocks.ListBlock(PlanRoomBlock(), label="Mekânlar", required=False, default=[])
    note = blocks.CharBlock(label="Not", required=False, max_length=200)
    image = PlanImageChooserBlock(label="Plan görseli")

    class Meta:
        icon = "table"
        label = "Plan"


class CTABannerBlock(BaseSectionBlock):
    heading = blocks.CharBlock(max_length=120)
    text = blocks.TextBlock(required=False, max_length=300)
    cta = CTAButtonBlock()

    class Meta:
        icon = "pick"
        label = "Çağrı (CTA) bandı"


class FeaturedProjectsBlock(BaseSectionBlock):
    heading = blocks.CharBlock(default="Projelerimiz", max_length=120)
    projects = blocks.ListBlock(ProjectChooserBlock(page_type="pages.ProjectPage"), max_num=6)

    class Meta:
        icon = "home"
        label = "Öne çıkan projeler"

    def get_api_representation(self, value, context=None):
        """Seçili projelere ek olarak portföy sayaçları (yalnız yayındaki gerçek projeler; elle girilmez)."""
        from apps.pages.models import ProjectPage  # döngüsel içe aktarmayı önle

        rep = super().get_api_representation(value, context)
        live = ProjectPage.objects.live().public().filter(is_demo=False)
        locale_id = _context_locale(context)
        if locale_id:
            live = live.filter(locale_id=locale_id)
        rep["stats"] = {
            "projects": live.count(),
            "completed": live.filter(status="completed").count(),
            "districts": live.exclude(district=None).values("district").distinct().count(),
        }
        return rep


# Anadolu yakası ilçeleri (slug); geri kalan 25 ilçe Avrupa yakası
ANATOLIAN_DISTRICTS = {
    "adalar", "atasehir", "beykoz", "cekmekoy", "kadikoy", "kartal", "maltepe",
    "pendik", "sancaktepe", "sultanbeyli", "sile", "tuzla", "umraniye", "uskudar",
}  # fmt: skip


class DistrictLinksBlock(BaseSectionBlock):
    """Yayındaki ilçe rehberleri, Avrupa / Anadolu yakası diye gruplu (iç link ağı + GEO)."""

    heading = blocks.CharBlock(default="İlçenize özel rehber", max_length=120)
    intro = blocks.TextBlock(required=False, max_length=400)

    class Meta:
        icon = "site"
        label = "İlçe rehberi bağlantıları"

    def get_api_representation(self, value, context=None):
        from apps.pages.models import DistrictGuidePage  # döngüsel içe aktarmayı önle

        rep = super().get_api_representation(value, context)
        guides = DistrictGuidePage.objects.live().public().select_related("district").order_by("district__name")
        locale_id = _context_locale(context)
        if locale_id:
            guides = guides.filter(locale_id=locale_id)
        sides = {"avrupa": [], "anadolu": []}
        for g in guides:
            side = "anadolu" if g.district.slug in ANATOLIAN_DISTRICTS else "avrupa"
            parts = g.get_url_parts()
            sides[side].append({"name": g.district.name, "path": parts[2] if parts else None})
        rep["groups"] = [
            {"key": "avrupa", "label": "Avrupa Yakası", "items": sides["avrupa"]},
            {"key": "anadolu", "label": "Anadolu Yakası", "items": sides["anadolu"]},
        ]
        return rep


class DocumentListBlock(BaseSectionBlock):
    heading = blocks.CharBlock(required=False, max_length=120)
    documents = blocks.ListBlock(DocumentChooserBlock())

    class Meta:
        icon = "doc-full-inverse"
        label = "Doküman listesi"


class ServiceItemBlock(blocks.StructBlock):
    title = blocks.CharBlock(max_length=80)
    description = blocks.TextBlock(max_length=300)
    href = blocks.CharBlock(required=False, max_length=300, help_text="İsteğe bağlı: /teklif-al/?talep=kat_karsiligi")
    link_label = blocks.CharBlock(required=False, max_length=40, default="Detaylı bilgi")
    image = ImageChooserBlock(
        required=False,
        help_text="İsteğe bağlı kart görseli. Proje fotoğrafı değilse 'Temsili görsel' notu gösterilir.",
    )
    image_is_illustrative = blocks.BooleanBlock(
        required=False,
        default=True,
        label="Temsili görsel",
        help_text="Görsel gerçek bir Kanca projesine ait değilse işaretli bırakın.",
    )


class ServicesBlock(BaseSectionBlock):
    """Hizmet kartları (kat karşılığı, anahtar teslim, riskli yapı tespiti, destek danışmanlığı)."""

    heading = blocks.CharBlock(max_length=120)
    intro = blocks.TextBlock(required=False, max_length=400)
    items = blocks.ListBlock(ServiceItemBlock(), min_num=1, max_num=6)

    class Meta:
        icon = "list-ul"
        label = "Hizmetler"


class TestimonialBlock(BaseSectionBlock):
    testimonial = SnippetChooserBlock("pages.Testimonial")

    class Meta:
        icon = "openquote"
        label = "Müşteri yorumu"


class CalculatorsBlock(BaseSectionBlock):
    """Ziyaretçi hesaplama araçları (daire kapasitesi, maliyet, devlet desteği ve kredi). Hesap tarayıcıda yapılır;
    rakamlar kodda (frontend/src/components/calculators/Calculators.tsx), burada yalnız başlık ve giriş metni."""

    heading = blocks.CharBlock(max_length=120, default="Binanız için ön hesaplama")
    intro = blocks.TextBlock(required=False, max_length=400)

    class Meta:
        icon = "table"
        label = "Hesaplama araçları"


PAGE_BLOCKS = [
    ("hero", HeroBlock()),
    ("rich_text", RichTextSectionBlock()),
    ("stats", StatsBlock()),
    ("services", ServicesBlock()),
    ("process_steps", ProcessStepsBlock()),
    ("faq", FAQBlock()),
    ("gallery", GalleryBlock()),
    ("featured_projects", FeaturedProjectsBlock()),
    ("testimonial", TestimonialBlock()),
    ("documents", DocumentListBlock()),
    ("cta_banner", CTABannerBlock()),
    ("district_links", DistrictLinksBlock()),
    ("calculators", CalculatorsBlock()),
]
