"""Kurum bilgileri: JSON-LD (Organization/GeneralContractor), footer, llms.txt tek kaynaktan."""

from django.db import models
from wagtail.admin.panels import FieldPanel, MultiFieldPanel
from wagtail.contrib.settings.models import BaseGenericSetting, register_setting


def _rendition(image, spec: str) -> dict | None:
    if not image:
        return None
    r = image.get_rendition(spec)
    return {"url": r.full_url, "width": r.width, "height": r.height, "alt": image.title}


@register_setting(icon="site")
class OrganizationSettings(BaseGenericSetting):
    legal_name = models.CharField("Ticari unvan", max_length=200, default="YKM")
    brand_name = models.CharField("Marka adı", max_length=120, default="YKM")
    short_description = models.TextField(
        "Kısa tanım",
        max_length=500,
        blank=True,
        help_text="llms.txt ve meta description'da kullanılır. 1-2 cümle, somut ve doğrulanabilir.",
    )
    phone = models.CharField("Telefon (E.164)", max_length=20, blank=True)
    whatsapp = models.CharField("WhatsApp (E.164)", max_length=20, blank=True)
    email = models.EmailField("E-posta", blank=True)
    street_address = models.CharField("Adres", max_length=255, blank=True)
    district = models.CharField("İlçe", max_length=80, blank=True)
    city = models.CharField("İl", max_length=80, default="İstanbul")
    postal_code = models.CharField("Posta kodu", max_length=10, blank=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    founding_year = models.PositiveSmallIntegerField("Kuruluş yılı", null=True, blank=True)
    tax_office_and_number = models.CharField("Vergi dairesi / no", max_length=120, blank=True)
    opening_hours = models.CharField(
        "Çalışma saatleri", max_length=120, blank=True, help_text="schema.org biçimi, ör. Mo-Fr 09:00-18:00"
    )
    logo = models.ForeignKey(
        "wagtailimages.Image",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
        help_text="JSON-LD logo. Beyaz zeminde okunur, kare ya da yatay PNG/SVG olmayan raster (en az 112×112).",
    )
    share_image = models.ForeignKey(
        "wagtailimages.Image",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="+",
        verbose_name="Varsayılan paylaşım görseli",
        help_text="Kendi OG görseli olmayan sayfalarda kullanılır (1200×630'a kırpılır). Boşsa otomatik üretilir.",
    )
    same_as = models.TextField(
        "Resmi profiller", blank=True, help_text="Her satıra bir URL (Google Business, LinkedIn, Instagram...)"
    )

    panels = [
        MultiFieldPanel(
            [
                FieldPanel("legal_name"),
                FieldPanel("brand_name"),
                FieldPanel("short_description"),
                FieldPanel("founding_year"),
            ],
            "Kimlik",
        ),
        MultiFieldPanel(
            [FieldPanel("phone"), FieldPanel("whatsapp"), FieldPanel("email"), FieldPanel("opening_hours")],
            "İletişim",
        ),
        MultiFieldPanel(
            [
                FieldPanel("street_address"),
                FieldPanel("district"),
                FieldPanel("city"),
                FieldPanel("postal_code"),
                FieldPanel("latitude"),
                FieldPanel("longitude"),
                FieldPanel("tax_office_and_number"),
            ],
            "Adres",
        ),
        MultiFieldPanel([FieldPanel("logo"), FieldPanel("share_image")], "Görseller"),
        FieldPanel("same_as"),
    ]

    class Meta:
        verbose_name = "Kurum bilgileri"

    def as_dict(self) -> dict:
        return {
            "legal_name": self.legal_name,
            "brand_name": self.brand_name,
            "short_description": self.short_description,
            "phone": self.phone,
            "whatsapp": self.whatsapp,
            "email": self.email,
            "address": {
                "street_address": self.street_address,
                "district": self.district,
                "city": self.city,
                "postal_code": self.postal_code,
                "country": "TR",
            },
            "geo": (
                {"lat": float(self.latitude), "lng": float(self.longitude)}
                if self.latitude is not None and self.longitude is not None
                else None
            ),
            "founding_year": self.founding_year,
            "opening_hours": self.opening_hours,
            "same_as": [u.strip() for u in self.same_as.splitlines() if u.strip()],
            "logo": _rendition(self.logo, "max-512x512"),
            "share_image": _rendition(self.share_image, "fill-1200x630"),
        }
