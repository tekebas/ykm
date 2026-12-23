from django.core.exceptions import ValidationError
from django.db import models
from rest_framework import serializers
from wagtail.admin.panels import FieldPanel, MultiFieldPanel
from wagtail.api import APIField
from wagtail.fields import RichTextField, StreamField
from wagtail.models import Page
from wagtail.search import index
from wagtail.snippets.models import register_snippet

from apps.core.blocks import PAGE_BLOCKS, FAQBlock, FloorPlanBlock, GalleryBlock

from .serializers import (
    ActiveStreamField,
    DistrictRefField,
    ImageRenditionField,
    NeighbourhoodRefField,
    RichTextAPIField,
)


# --- Ortak SEO alanları -----------------------------------------------------------
class SeoMixin(models.Model):
    """Wagtail'in seo_title + search_description alanlarına ek olarak."""

    og_image = models.ForeignKey(
        "wagtailimages.Image", null=True, blank=True, on_delete=models.SET_NULL, related_name="+"
    )
    noindex = models.BooleanField(default=False, help_text="Arama motorlarından gizle (sitemap dışı)")
    last_reviewed = models.DateField(
        "Son içerik kontrolü", null=True, blank=True, help_text="GEO: 'güncellendi' tarihi olarak gösterilir"
    )

    seo_panels = [
        MultiFieldPanel(
            [
                FieldPanel("slug"),
                FieldPanel("seo_title"),
                FieldPanel("search_description"),
                FieldPanel("og_image"),
                FieldPanel("noindex"),
                FieldPanel("last_reviewed"),
            ],
            "SEO",
        )
    ]
    seo_api_fields = [
        APIField("og_image", serializer=ImageRenditionField("fill-1200x630")),
        # Sayfanın kendi bayrağı + türetilmiş kurallar (ör. gerçek projesi olmayan proje listesi)
        APIField("noindex", serializer=serializers.BooleanField(source="effective_noindex", read_only=True)),
        APIField("last_reviewed"),
        APIField("search_description"),
    ]

    @property
    def effective_noindex(self) -> bool:
        """Sitemap, llms.txt ve <meta robots> için tek karar noktası."""
        return bool(self.noindex)

    class Meta:
        abstract = True


class BasePage(SeoMixin, Page):
    promote_panels = SeoMixin.seo_panels + [FieldPanel("show_in_menus")]

    class Meta:
        abstract = True


# --- Sayfa tipleri ------------------------------------------------------------------
class HomePage(BasePage):
    body = StreamField(PAGE_BLOCKS, blank=True, use_json_field=True)

    content_panels = Page.content_panels + [FieldPanel("body")]
    api_fields = [APIField("body", serializer=ActiveStreamField())] + SeoMixin.seo_api_fields
    parent_page_types = ["wagtailcore.Page"]
    max_count = 1

    class Meta:
        verbose_name = "Ana sayfa"


class FlexPage(BasePage):
    """Hakkımızda, Kentsel Dönüşüm Süreci, İletişim, SSS, KVKK vb. bloklu sayfa."""

    SCHEMA_CHOICES = [
        ("WebPage", "Genel sayfa"),
        ("AboutPage", "Hakkımızda"),
        ("ContactPage", "İletişim"),
        ("FAQPage", "SSS sayfası"),
        ("Service", "Hizmet sayfası"),
    ]
    schema_type = models.CharField(max_length=20, choices=SCHEMA_CHOICES, default="WebPage")
    intro = models.TextField(blank=True, max_length=500)
    hero_image = models.ForeignKey(
        "wagtailimages.Image",
        verbose_name="Başlık görseli",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
        help_text="Doluysa sayfa başlığı bu fotoğrafın üstünde, koyu bantta görünür.",
    )
    body = StreamField(PAGE_BLOCKS, blank=True, use_json_field=True)

    search_fields = Page.search_fields + [index.SearchField("intro"), index.SearchField("body")]
    content_panels = Page.content_panels + [
        FieldPanel("schema_type"),
        FieldPanel("intro"),
        FieldPanel("hero_image"),
        FieldPanel("body"),
    ]
    api_fields = [
        APIField("schema_type"),
        APIField("intro"),
        APIField("hero_image", serializer=ImageRenditionField("fill-1920x900")),
        APIField("body", serializer=ActiveStreamField()),
    ] + SeoMixin.seo_api_fields

    class Meta:
        verbose_name = "Esnek sayfa"


class LegalPage(BasePage):
    """KVKK aydınlatma metni, ticari ileti açık rızası, çerez ve gizlilik politikası.

    Aydınlatma ve açık rıza türlerinde her yayın, metin değiştiyse yeni bir `LegalTextVersion`
    (SHA-256 parmak izli, değiştirilemez) üretir; sihirbazdaki onaylar o sürüme bağlanır.
    """

    KIND_CHOICES = [
        ("aydinlatma", "KVKK aydınlatma metni (sihirbaz onayı buna bağlı)"),
        ("acik_riza_pazarlama", "Ticari ileti açık rıza metni (isteğe bağlı onay)"),
        ("cerez", "Çerez politikası"),
        ("gizlilik", "Gizlilik politikası"),
    ]
    REVIEW_CHOICES = [("pending", "Hukukçu kontrolü bekliyor"), ("reviewed", "Hukukçu kontrol etti")]

    # Her dilde bir sayfa (çeviriler aynı türü taşır); tekillik dil başına `clean()` ile denetlenir
    legal_kind = models.CharField("Metin türü", max_length=30, choices=KIND_CHOICES)
    intro = models.TextField(blank=True, max_length=500)
    body = RichTextField(features=["h2", "h3", "bold", "italic", "ol", "ul", "link"])
    review_status = models.CharField(
        "Hukuki kontrol",
        max_length=10,
        choices=REVIEW_CHOICES,
        default="pending",
        help_text="Yalnız panelde görünür. Metin genel bir şablondur; yayın öncesi hukukçuya okutulmalı.",
    )
    review_note = models.CharField("Kontrol notu", max_length=300, blank=True)

    content_panels = Page.content_panels + [
        FieldPanel("legal_kind"),
        FieldPanel("intro"),
        FieldPanel("body"),
        MultiFieldPanel([FieldPanel("review_status"), FieldPanel("review_note")], "Hukuki kontrol (yalnız panel)"),
    ]
    api_fields = [
        APIField("legal_kind"),
        APIField("intro"),
        APIField("body", serializer=RichTextAPIField()),
        APIField("text_version"),
    ] + SeoMixin.seo_api_fields
    subpage_types = []

    @property
    def text_version(self) -> dict | None:
        """Onaya bağlı türlerde yayındaki sürüm (sürüm no, parmak izi, yürürlük)."""
        from apps.leads.legal import CONSENT_KINDS, version_summary
        from apps.leads.models import LegalTextVersion

        if self.legal_kind not in CONSENT_KINDS:
            return None
        return version_summary(LegalTextVersion.current(self.legal_kind))

    def clean(self):
        super().clean()
        clash = LegalPage.objects.filter(legal_kind=self.legal_kind, locale_id=self.locale_id).exclude(pk=self.pk)
        if self.legal_kind and clash.exists():
            raise ValidationError({"legal_kind": "Bu dilde bu türde bir metin zaten var."})

    def displayed_html(self) -> str:
        """Ziyaretçinin gördüğü HTML (API ile aynı): parmak izi bunun üzerinden alınır."""
        from wagtail.rich_text import expand_db_html

        return expand_db_html(self.body or "")

    class Meta:
        verbose_name = "Hukuki metin"


class ProjectIndexPage(BasePage):
    intro = RichTextField(blank=True, features=["bold", "italic", "link"])

    content_panels = Page.content_panels + [FieldPanel("intro")]
    api_fields = [APIField("intro", serializer=RichTextAPIField())] + SeoMixin.seo_api_fields
    subpage_types = ["pages.ProjectPage"]
    max_count = 1

    @property
    def effective_noindex(self) -> bool:
        """Yayında gerçek (temsili olmayan, indekslenebilir) proje yoksa liste de indekslenmez:
        yalnız temsili örneklerden oluşan bir "Projelerimiz" sayfası arama sonucunda yanıltıcı olur."""
        if self.noindex:
            return True
        return not (ProjectPage.objects.child_of(self).live().public().filter(is_demo=False, noindex=False).exists())

    class Meta:
        verbose_name = "Projeler listesi"


class ProjectPage(BasePage):
    STATUS_CHOICES = [("ongoing", "Devam ediyor"), ("completed", "Tamamlandı"), ("planned", "Planlanıyor")]

    status = models.CharField(
        max_length=12,
        choices=STATUS_CHOICES,
        default="ongoing",
        blank=True,
        help_text="Durumu doğrulanmamış projede boş bırakın: sitede 'Projelerimiz' altında, etiketsiz görünür.",
    )
    district = models.ForeignKey(
        "locations.District", null=True, blank=True, on_delete=models.SET_NULL, related_name="projects"
    )
    neighbourhood = models.ForeignKey(
        "locations.Neighbourhood", null=True, blank=True, on_delete=models.SET_NULL, related_name="projects"
    )
    summary = models.TextField(max_length=400)
    cover_image = models.ForeignKey(
        "wagtailimages.Image", null=True, blank=True, on_delete=models.SET_NULL, related_name="+"
    )
    mobile_cover = models.ForeignKey(
        "wagtailimages.Image",
        verbose_name="Mobil kapak (dikey)",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
        help_text="Yalnız ana sayfa vitrininde, telefonda görünür. Boşsa galerinin ilk fotoğrafı dikeyse o, "
        "değilse kapak kullanılır.",
    )
    unit_count = models.PositiveIntegerField("Daire sayısı", null=True, blank=True)
    unit_mix = models.CharField("Daire tipleri", max_length=80, blank=True, help_text="Ör. 2+1, 3+1, 4+1")
    shop_count = models.PositiveSmallIntegerField("Dükkân sayısı", null=True, blank=True)
    commercial_area = models.PositiveIntegerField("Dükkân alanı (m²)", null=True, blank=True)
    block_count = models.PositiveSmallIntegerField("Blok sayısı", null=True, blank=True)
    floor_count = models.PositiveSmallIntegerField("Kat sayısı", null=True, blank=True)
    floors_label = models.CharField(
        "Kat (metin)",
        max_length=40,
        blank=True,
        help_text="Kat sayısı tek rakamla anlatılamıyorsa (ör. 'Zemin + 11', '7 ve 8 kat'). Doluysa sitede bu görünür.",
    )
    parking_floors = models.PositiveSmallIntegerField("Kapalı otopark (kat)", null=True, blank=True)
    build_years = models.CharField(
        "Yapım yılları",
        max_length=20,
        blank=True,
        help_text="Ör. 2014–2015. Doluysa sitede başlangıç/teslim tarihleri yerine bu görünür.",
    )
    started_on = models.DateField("Başlangıç", null=True, blank=True)
    delivered_on = models.DateField("Teslim", null=True, blank=True)
    delivery_type = models.CharField(
        max_length=20,
        blank=True,
        choices=[("kat_karsiligi", "Kat karşılığı"), ("anahtar_teslim", "Anahtar teslim")],
    )
    gallery = StreamField([("gallery", GalleryBlock())], blank=True, use_json_field=True, max_num=1)
    floor_plans = StreamField(
        [("plan", FloorPlanBlock())],
        blank=True,
        use_json_field=True,
        verbose_name="Kat planları",
        help_text="Proje sayfasında 'Kat planları' bölümü: plan seçilir, büyütülür, mekân alanları tabloda.",
    )
    video_url = models.CharField(
        "Tanıtım videosu",
        max_length=300,
        blank=True,
        help_text="Sitedeki MP4 dosyasının yolu (ör. /video/proje.mp4) ya da https:// ile tam adres.",
    )
    is_visualization = models.BooleanField(
        "Görseller 3D görselleştirme",
        default=False,
        help_text="Kapak, galeri ve video bilgisayar çizimiyse işaretleyin; sitede 'Görselleştirme' notu çıkar.",
    )
    body = StreamField(PAGE_BLOCKS, blank=True, use_json_field=True)
    is_demo = models.BooleanField(
        "Temsili/örnek içerik",
        default=False,
        help_text="Gerçek proje değil. Sitede 'Temsili' rozetiyle görünür, indekslenmez ve JSON-LD üretmez.",
    )

    search_fields = Page.search_fields + [index.SearchField("summary"), index.FilterField("status")]
    content_panels = Page.content_panels + [
        MultiFieldPanel(
            [
                FieldPanel("status"),
                FieldPanel("district"),
                FieldPanel("neighbourhood"),
                FieldPanel("delivery_type"),
                FieldPanel("unit_count"),
                FieldPanel("unit_mix"),
                FieldPanel("shop_count"),
                FieldPanel("commercial_area"),
                FieldPanel("block_count"),
                FieldPanel("floor_count"),
                FieldPanel("floors_label"),
                FieldPanel("parking_floors"),
                FieldPanel("build_years"),
                FieldPanel("started_on"),
                FieldPanel("delivered_on"),
            ],
            "Proje künyesi",
        ),
        FieldPanel("summary"),
        FieldPanel("cover_image"),
        FieldPanel("mobile_cover"),
        FieldPanel("gallery"),
        FieldPanel("floor_plans"),
        FieldPanel("video_url"),
        FieldPanel("is_visualization"),
        FieldPanel("body"),
        FieldPanel("is_demo"),
    ]
    api_fields = [
        APIField("status"),
        APIField("is_demo"),
        APIField("district", serializer=DistrictRefField()),
        APIField("neighbourhood", serializer=NeighbourhoodRefField()),
        APIField("summary"),
        APIField("cover_image", serializer=ImageRenditionField("fill-1600x900")),
        APIField("cover_thumb", serializer=ImageRenditionField("fill-800x1000", source="cover_image")),
        APIField("cover_wide", serializer=ImageRenditionField("fill-1600x1000", source="cover_image")),
        # Paylaşım görseli: editör ayrı görsel seçmediyse WhatsApp/sosyal medyada proje kapağı görünsün
        APIField("cover_share", serializer=ImageRenditionField("fill-1200x630", source="cover_image")),
        APIField("photo_count"),
        APIField("unit_count"),
        APIField("unit_mix"),
        APIField("shop_count"),
        APIField("commercial_area"),
        APIField("block_count"),
        APIField("floor_count"),
        APIField("floors_label"),
        APIField("parking_floors"),
        APIField("build_years"),
        APIField("started_on"),
        APIField("delivered_on"),
        APIField("delivery_type"),
        APIField("gallery", serializer=ActiveStreamField()),
        APIField("floor_plans"),
        APIField("video_url"),
        APIField("is_visualization"),
        APIField("body", serializer=ActiveStreamField()),
    ] + SeoMixin.seo_api_fields
    parent_page_types = ["pages.ProjectIndexPage"]

    @property
    def photo_count(self) -> int:
        """Yayındaki galeri görseli sayısı (liste ve kartta "N fotoğraf" için)."""
        return sum(
            len([i for i in b.value["images"] if i["image"]])
            for b in self.gallery
            if b.block_type == "gallery" and b.value.get("is_active", True)
        )

    def save(self, *args, **kwargs):
        if self.is_demo:
            self.noindex = True  # temsili içerik asla indekslenmez (sitemap/llms.txt dışı)
        super().save(*args, **kwargs)

    def clean(self):
        super().clean()
        if self.neighbourhood_id and self.neighbourhood.district_id != self.district_id:
            raise ValidationError({"neighbourhood": "Mahalle seçilen ilçeye ait değil."})
        url = (self.video_url or "").strip()
        if url and not (url.startswith("https://") or (url.startswith("/") and not url.startswith("//"))):
            raise ValidationError({"video_url": "Video adresi / ile (site içi) ya da https:// ile başlamalı."})

    class Meta:
        verbose_name = "Proje"


class DistrictIndexPage(BasePage):
    """/kentsel-donusum/istanbul — ilçe rehberlerinin listesi."""

    intro = models.TextField(blank=True, max_length=600)
    body = StreamField(PAGE_BLOCKS, blank=True, use_json_field=True)

    content_panels = Page.content_panels + [FieldPanel("intro"), FieldPanel("body")]
    api_fields = [APIField("intro"), APIField("body", serializer=ActiveStreamField())] + SeoMixin.seo_api_fields
    subpage_types = ["pages.DistrictGuidePage"]
    max_count = 1

    class Meta:
        verbose_name = "İlçe rehberleri listesi"


class DistrictGuidePage(BasePage):
    """/kentsel-donusum/istanbul/{ilce} — GEO odaklı, soru-cevap yapılı ilçe rehberi."""

    # Çevirilerle birlikte ilçe başına dil başına bir rehber (bkz. `clean`, `localized_guide`)
    district = models.ForeignKey("locations.District", on_delete=models.PROTECT, related_name="guide_pages")
    answer_summary = models.TextField(
        "Kısa cevap",
        max_length=600,
        help_text="İlk paragraf: '<İlçe>'de kentsel dönüşüm nasıl işler?' sorusuna 2-4 cümlelik doğrudan cevap.",
    )
    body = StreamField(PAGE_BLOCKS, blank=True, use_json_field=True)
    faq = StreamField([("faq", FAQBlock())], blank=True, use_json_field=True, max_num=1)
    sources = RichTextField(
        "Kaynaklar",
        blank=True,
        features=["link", "ul", "italic"],
        help_text="Bakanlık, belediye, AFAD vb. resmi kaynak linkleri",
    )

    search_fields = Page.search_fields + [index.SearchField("answer_summary"), index.SearchField("body")]
    content_panels = Page.content_panels + [
        FieldPanel("district"),
        FieldPanel("answer_summary"),
        FieldPanel("body"),
        FieldPanel("faq"),
        FieldPanel("sources"),
    ]
    api_fields = [
        APIField("district", serializer=DistrictRefField()),
        APIField("answer_summary"),
        APIField("body", serializer=ActiveStreamField()),
        APIField("faq", serializer=ActiveStreamField()),
        APIField("sources", serializer=RichTextAPIField()),
        APIField("nearby_guides"),
    ] + SeoMixin.seo_api_fields
    parent_page_types = ["pages.DistrictIndexPage"]

    def clean(self):
        super().clean()
        clash = DistrictGuidePage.objects.filter(district_id=self.district_id, locale_id=self.locale_id).exclude(
            pk=self.pk
        )
        if self.district_id and clash.exists():
            raise ValidationError({"district": "Bu ilçenin bu dilde zaten bir rehberi var."})

    @property
    def nearby_guides(self) -> list[dict]:
        """Komşu/yakın ilçelerin YAYINDAKİ rehberleri (iç linkleme; taslak rehbere link verilmez)."""
        from apps.pages.content.guides import nearby_slugs

        slugs = nearby_slugs(self.district.slug) if self.district_id else []
        pages = {
            p.district.slug: p
            for p in DistrictGuidePage.objects.live()
            .public()
            .filter(district__slug__in=slugs, locale_id=self.locale_id)
            .select_related("district")
        }
        out = []
        for slug in slugs:
            page = pages.get(slug)
            parts = page.get_url_parts() if page else None
            if parts:
                out.append({"name": page.district.name, "slug": slug, "path": parts[2]})
        return out

    subpage_types = ["pages.NeighbourhoodGuidePage"]

    class Meta:
        verbose_name = "İlçe rehberi"


class NeighbourhoodGuidePage(BasePage):
    """Yalnız proje veya özgün içerik varsa açılır (ince içerik/doorway riskine karşı)."""

    neighbourhood = models.ForeignKey("locations.Neighbourhood", on_delete=models.PROTECT, related_name="guide_pages")
    answer_summary = models.TextField("Kısa cevap", max_length=600)
    body = StreamField(PAGE_BLOCKS, blank=True, use_json_field=True)

    content_panels = Page.content_panels + [
        FieldPanel("neighbourhood"),
        FieldPanel("answer_summary"),
        FieldPanel("body"),
    ]
    api_fields = [
        APIField("answer_summary"),
        APIField("body", serializer=ActiveStreamField()),
    ] + SeoMixin.seo_api_fields
    parent_page_types = ["pages.DistrictGuidePage"]

    def clean(self):
        super().clean()
        parent = self.get_parent()
        if parent and self.neighbourhood_id:
            parent = parent.specific
            if isinstance(parent, DistrictGuidePage) and self.neighbourhood.district_id != parent.district_id:
                raise ValidationError({"neighbourhood": "Mahalle üst rehberin ilçesine ait olmalı."})

    class Meta:
        verbose_name = "Mahalle rehberi"


# --- Snippet'ler --------------------------------------------------------------------
@register_snippet
class Testimonial(models.Model):
    author_name = models.CharField(max_length=80)
    context = models.CharField(max_length=120, blank=True, help_text="ör. Kadıköy, 24 daireli apartman")
    quote = models.TextField(max_length=600)
    consent_on_file = models.BooleanField(
        "Yayın izni alındı", default=False, help_text="KVKK: yayın izni olmadan API'de görünmez"
    )

    panels = [FieldPanel("author_name"), FieldPanel("context"), FieldPanel("quote"), FieldPanel("consent_on_file")]

    def __str__(self):
        return f"{self.author_name} — {self.context}"

    def get_api_representation(self):
        return {"author_name": self.author_name, "context": self.context, "quote": self.quote}

    class Meta:
        verbose_name = "Müşteri yorumu"


def localized_guide(district, locale_id=None):
    """İlçenin verilen dildeki (yoksa ana dildeki) rehber sayfası; yoksa None. Yayın durumu çağıranda."""
    from wagtail.models import Locale

    if district is None:
        return None
    guides = {g.locale_id: g for g in district.guide_pages.all()}
    if locale_id in guides:
        return guides[locale_id]
    default = Locale.get_default()
    return guides.get(default.pk) if locale_id is None else None
