from django.db import models

from apps.leads.models import LegalTextVersion


class ZoningQuery(models.Model):
    """İmar sorgusu kaydı: her sorguda kişi iletişim bilgisi ve KVKK aydınlatma onayıyla birlikte saklanır."""

    first_name = models.CharField("Ad", max_length=40)
    last_name = models.CharField("Soyad", max_length=40)
    phone = models.CharField("Telefon (E.164)", max_length=16, db_index=True)
    email = models.EmailField("E-posta")

    district = models.CharField("İlçe", max_length=80)
    district_slug = models.SlugField(max_length=80, blank=True)
    block = models.CharField("Ada", max_length=6)
    parcel = models.CharField("Parsel", max_length=6)
    tapu_mahalle = models.CharField("Tapu mahallesi", max_length=80, blank=True)

    result_status = models.CharField("Sonuç", max_length=16, blank=True)
    neighbourhood = models.CharField("Mahalle", max_length=120, blank=True)
    plot_area_m2 = models.DecimalField("Parsel alanı (m²)", max_digits=12, decimal_places=2, null=True, blank=True)
    usage = models.CharField("Kullanım", max_length=200, blank=True)
    far = models.CharField("Emsal", max_length=40, blank=True)
    result = models.JSONField("Sorgu sonucu", default=dict, blank=True)

    notice_version = models.ForeignKey(
        LegalTextVersion, verbose_name="Onaylanan aydınlatma metni", on_delete=models.PROTECT, related_name="+"
    )
    notice_hash = models.CharField("Metin parmak izi", max_length=64)
    ip_hash = models.CharField(max_length=64, blank=True)
    user_agent = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField("Tarih", auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "İmar sorgusu"
        verbose_name_plural = "İmar sorguları"

    def __str__(self):
        return f"{self.first_name} {self.last_name} · {self.district} {self.block}/{self.parcel}"

    @property
    def full_name(self) -> str:
        return f"{self.first_name} {self.last_name}"
