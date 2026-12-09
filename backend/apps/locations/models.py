"""İlçe/mahalle: rehber sayfaları, teklif sihirbazı, JSON-LD areaServed ve llms.txt için TEK kaynak."""

from django.db import models


class District(models.Model):
    name = models.CharField("İlçe", max_length=80, unique=True)
    slug = models.SlugField(max_length=80, unique=True, help_text="Türkçe karakter yok: kucukcekmece")
    uavt_code = models.CharField("UAVT kodu", max_length=20, blank=True)
    is_served = models.BooleanField(
        "Hizmet veriliyor", default=False, help_text="Sihirbazda listelenir ve areaServed'e girer."
    )

    class Meta:
        ordering = ["name"]
        verbose_name = "İlçe"
        verbose_name_plural = "İlçeler"

    def __str__(self):
        return self.name


class Neighbourhood(models.Model):
    district = models.ForeignKey(District, on_delete=models.CASCADE, related_name="neighbourhoods")
    name = models.CharField("Mahalle", max_length=120)
    slug = models.SlugField(max_length=120)
    uavt_code = models.CharField("UAVT kodu", max_length=20, blank=True)

    class Meta:
        ordering = ["name"]
        constraints = [models.UniqueConstraint(fields=["district", "slug"], name="uniq_neighbourhood_slug")]
        verbose_name = "Mahalle"
        verbose_name_plural = "Mahalleler"

    def __str__(self):
        return f"{self.name} ({self.district.name})"
