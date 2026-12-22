import hashlib
import re
import secrets
import uuid
from decimal import ROUND_HALF_UP, Decimal

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models, transaction
from django.utils import timezone
from modelcluster.fields import ParentalKey
from modelcluster.models import ClusterableModel
from wagtail.contrib.settings.models import BaseGenericSetting, register_setting
from wagtail.models import Orderable

from . import choices as c


def legal_text_hash(body: str) -> str:
    """Metnin parmak izi: boşluk farkları sürüm sayılmaz, tek harf değişikliği yeni sürümdür."""
    normalized = re.sub(r"\s+", " ", body or "").strip()
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


class LegalTextVersion(models.Model):
    """Onay hangi metne verildiyse ona bağlanır. Yayınlanan sürüm değiştirilmez, yenisi eklenir.

    Kaynak, paneldeki "Hukuki metin" sayfasıdır (pages.LegalPage): sayfa yayınlanınca metin
    değiştiyse yeni sürüm otomatik oluşur (bkz. apps.leads.legal.publish_legal_text).
    """

    kind = models.CharField(max_length=30, choices=c.LegalTextKind.choices)
    version = models.CharField(max_length=20)
    body = models.TextField(help_text="Ziyaretçiye gösterilen HTML, olduğu gibi")
    content_hash = models.CharField("SHA-256", max_length=64, editable=False, db_index=True, default="")
    published_at = models.DateTimeField(null=True, blank=True)
    source_page = models.ForeignKey(
        "wagtailcore.Page", null=True, blank=True, on_delete=models.SET_NULL, related_name="+", editable=False
    )

    class Meta:
        constraints = [models.UniqueConstraint(fields=["kind", "version"], name="uniq_legal_text_version")]
        ordering = ["kind", "-published_at"]
        verbose_name = "Hukuki metin sürümü"
        verbose_name_plural = "Hukuki metin sürümleri"

    def __str__(self):
        return f"{self.get_kind_display()} v{self.version}"

    def save(self, *args, **kwargs):
        self.content_hash = legal_text_hash(self.body)
        super().save(*args, **kwargs)

    @classmethod
    def current(cls, kind: str):
        return cls.objects.filter(kind=kind, published_at__lte=timezone.now()).order_by("-published_at").first()


class RefCounter(models.Model):
    year = models.PositiveSmallIntegerField(primary_key=True)
    last = models.PositiveIntegerField(default=0)

    @classmethod
    def next_ref(cls) -> str:
        year = timezone.localdate().year
        with transaction.atomic():
            counter, _ = cls.objects.select_for_update().get_or_create(year=year)
            counter.last += 1
            counter.save(update_fields=["last"])
        return f"KNC-{year}-{counter.last:05d}"


class QuoteRequest(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    public_ref = models.CharField("Talep no", max_length=20, unique=True, editable=False)
    status = models.CharField(max_length=16, choices=c.Status.choices, default=c.Status.NEW, db_index=True)

    # Adım 1 — talep türü
    primary_type = models.CharField("Talep türü", max_length=30, choices=c.RequestType.choices)
    extra_types = models.JSONField("Ek talepler", default=list, blank=True)

    # Adım 2 — konum (il sabit: İstanbul [VARSAYIM V1])
    district = models.ForeignKey("locations.District", on_delete=models.PROTECT, related_name="quote_requests")
    neighbourhood = models.ForeignKey(
        "locations.Neighbourhood", null=True, blank=True, on_delete=models.PROTECT, related_name="quote_requests"
    )
    ada = models.CharField(max_length=10, blank=True)
    parsel = models.CharField(max_length=10, blank=True)
    address_text = models.CharField(max_length=250, blank=True)

    # Yapı ve malik bilgileri: kısa form (12/2026) sormaz; ekip görüşmede öğrenip panelden girer
    building_type = models.CharField("Yapı tipi", max_length=12, choices=c.BuildingType.choices, blank=True)
    construction_year = models.CharField("Yapım yılı", max_length=12, choices=c.ConstructionYear.choices, blank=True)
    floor_count = models.PositiveSmallIntegerField(
        null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(40)]
    )
    unit_count = models.PositiveSmallIntegerField(
        "Bağımsız bölüm", null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(500)]
    )
    # Sihirbaz sormaz (aydınlatma metni kapsamı değişmesin); ekip görüşmeden sonra panelden girer
    avg_unit_area_m2 = models.PositiveSmallIntegerField(
        "Ortalama daire (brüt m²)",
        null=True,
        blank=True,
        validators=[MinValueValidator(20), MaxValueValidator(1000)],
        help_text="Ekip girer; ön teklif taslağında varsayılan daire büyüklüğünün yerine kullanılır",
    )
    risk_report_status = models.CharField(max_length=12, choices=c.RiskReportStatus.choices, blank=True)
    occupancy_permit = models.CharField(max_length=10, choices=c.OccupancyPermit.choices, blank=True)

    # Adım 4 — malik
    applicant_role = models.CharField(max_length=10, choices=c.ApplicantRole.choices, blank=True)
    owner_count = models.PositiveSmallIntegerField(null=True, blank=True)
    agreement_level = models.CharField(max_length=12, choices=c.AgreementLevel.choices, blank=True)
    has_contractor_offer = models.BooleanField(null=True, blank=True)

    # Adım 5 — iletişim
    full_name = models.CharField(max_length=80)
    phone = models.CharField("Telefon (E.164)", max_length=16, db_index=True)
    email = models.EmailField(blank=True)
    preferred_channel = models.CharField(max_length=10, choices=c.Channel.choices, blank=True)
    preferred_time = models.CharField(max_length=10, choices=c.TimeSlot.choices, blank=True)
    message = models.TextField(max_length=1000, blank=True)
    marketing_consent = models.BooleanField(default=False)

    # Panel
    lead_score = models.PositiveSmallIntegerField(default=0)
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="assigned_leads"
    )
    first_response_at = models.DateTimeField(null=True, blank=True)
    closed_reason = models.CharField(max_length=200, blank=True)
    duplicate_of = models.ForeignKey("self", null=True, blank=True, on_delete=models.SET_NULL, related_name="+")

    # Kaynak / atıf
    utm_source = models.CharField(max_length=100, blank=True)
    utm_medium = models.CharField(max_length=100, blank=True)
    utm_campaign = models.CharField(max_length=100, blank=True)
    gclid = models.CharField(max_length=200, blank=True)
    landing_path = models.CharField(max_length=300, blank=True)
    referrer = models.CharField(max_length=300, blank=True)
    entry_district = models.CharField(max_length=80, blank=True, help_text="Talebi getiren rehber sayfası")

    # Güvenlik (ham IP saklanmaz)
    ip_hash = models.CharField(max_length=64, blank=True)
    user_agent = models.CharField(max_length=200, blank=True)
    idempotency_key = models.CharField(max_length=64, unique=True)

    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)
    anonymized_at = models.DateTimeField(
        "Anonimleştirildi", null=True, blank=True, editable=False, help_text="KVKK saklama süresi doldu / silme talebi"
    )

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Teklif talebi"
        verbose_name_plural = "Teklif talepleri"
        permissions = [("reopen_quoterequest", "Kapalı talebi yeniden açabilir")]

    @property
    def language(self) -> str:
        """Formun doldurulduğu dil: gönderilen sayfanın yolundan (/en/…, /ar/…); önek yoksa Türkçe."""
        prefix = self.landing_path.strip("/").split("/", 1)[0]
        return prefix if prefix in ("en", "ar") else "tr"

    def __str__(self):
        return f"{self.public_ref} · {self.full_name} · {self.district}"

    @property
    def is_closed(self) -> bool:
        return self.status in {c.Status.WON, c.Status.LOST, c.Status.DISQUALIFIED}


class ConsentRecord(models.Model):
    """KVKK ispat yükü: kim, hangi metin sürümüne, ne zaman onay verdi."""

    request = models.ForeignKey(QuoteRequest, on_delete=models.CASCADE, related_name="consents")
    text_version = models.ForeignKey(LegalTextVersion, on_delete=models.PROTECT)
    text_hash = models.CharField(
        "Metin parmak izi", max_length=64, blank=True, help_text="Onay anında kullanıcıya gösterilen metnin SHA-256'sı"
    )
    granted = models.BooleanField()
    granted_at = models.DateTimeField(default=timezone.now)
    ip_hash = models.CharField(max_length=64, blank=True)
    withdrawn_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        verbose_name = "Onay kaydı"
        verbose_name_plural = "Onay kayıtları"


class UploadToken(models.Model):
    request = models.OneToOneField(QuoteRequest, on_delete=models.CASCADE, related_name="upload_token")
    token_hash = models.CharField(max_length=64, unique=True)
    expires_at = models.DateTimeField()
    remaining_files = models.PositiveSmallIntegerField(default=10)

    def is_valid(self) -> bool:
        return self.expires_at > timezone.now() and self.remaining_files > 0


class Attachment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    request = models.ForeignKey(QuoteRequest, on_delete=models.CASCADE, related_name="attachments")
    kind = models.CharField(max_length=12, choices=c.AttachmentKind.choices)
    storage_key = models.CharField(max_length=200, unique=True, editable=False)
    original_name = models.CharField(max_length=200)
    declared_mime = models.CharField(max_length=60)
    detected_mime = models.CharField(max_length=60, blank=True)
    size = models.PositiveIntegerField(null=True, blank=True)
    sha256 = models.CharField(max_length=64, blank=True)
    scan_status = models.CharField(
        "Tarama", max_length=10, choices=c.ScanStatus.choices, default=c.ScanStatus.PENDING, db_index=True
    )
    scan_detail = models.CharField("Tarama notu", max_length=200, blank=True)
    scanned_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    uploaded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["created_at"]
        verbose_name = "Ek"
        verbose_name_plural = "Ekler"

    def __str__(self):
        return self.original_name

    @property
    def is_downloadable(self) -> bool:
        return self.uploaded_at is not None and self.scan_status == c.ScanStatus.CLEAN


class StatusEvent(models.Model):
    """Değişmez denetim kaydı; yalnız services.transition() yazar."""

    request = models.ForeignKey(QuoteRequest, on_delete=models.CASCADE, related_name="status_events")
    from_status = models.CharField(max_length=16, choices=c.Status.choices, blank=True)
    to_status = models.CharField(max_length=16, choices=c.Status.choices)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    note = models.CharField(max_length=500, blank=True)
    at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["at"]
        verbose_name = "Durum geçmişi"
        verbose_name_plural = "Durum geçmişi"


class Activity(models.Model):
    request = models.ForeignKey(QuoteRequest, on_delete=models.CASCADE, related_name="activities")
    type = models.CharField(max_length=12, choices=c.ActivityType.choices)
    body = models.TextField(blank=True)
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL)
    due_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Aktivite"
        verbose_name_plural = "Aktiviteler"


# ---------------------------------------------------------------------------
# Ön teklif
#
# Akış: talep → panelde "Ön teklif hazırla" (parametrelerle otomatik TASLAK) → ekip kalemleri düzeltir →
# "Müşteriye gönder" (e-posta+PDF ya da WhatsApp/telefon linki) → müşteri linkten açar, olumlu/olumsuz yanıtlar.
# Gönderilen teklif değişmez; düzeltme = yeni sürüm. Rakamların hiçbiri kodda sabit değildir: hepsi
# "Ön teklif parametreleri" (genel) ve "İlçe parametreleri" (ilçe bazlı) ekranlarından gelir.
# ---------------------------------------------------------------------------

DEFAULT_DISCLAIMER = (
    "Bu ön teklif, başvuru formunda paylaşılan bilgiler ve genel varsayımlarla hazırlanmış bir ön değerlendirmedir; "
    "bağlayıcı değildir ve sözleşme yerine geçmez. Kesin teklif; tapu ve imar durumu, riskli yapı raporu, "
    "zemin etüdü, onaylı proje ve saha incelemesi sonrasında yazılı olarak verilir. Devlet destekleri ilgili "
    "kurumların güncel şartlarına ve onayına bağlıdır."
)

MONEY = {"max_digits": 14, "decimal_places": 2, "null": True, "blank": True}
PERCENT = {"max_digits": 5, "decimal_places": 2, "null": True, "blank": True}


@register_setting(icon="calculator")
class PreQuoteSettings(BaseGenericSetting):
    """Ön teklif taslağında kullanılan GENEL parametreler. Boş bırakılan değer hesaba girmez (taslakta
    "eksik parametre" olarak görünür); hiçbir rakam varsayılan olarak doldurulmaz."""

    validity_days = models.PositiveSmallIntegerField("Geçerlilik (gün)", default=30)
    construction_cost_per_m2 = models.DecimalField(
        "İnşaat birim maliyeti (TL/m², KDV hariç)",
        help_text=(
            "Brüt inşaat alanı başına yapım maliyeti. Referans: Bakanlık 2026 yapı yaklaşık birim maliyetleri "
            "(RG 03.02.2026/33157) III-B 21.050, IV-A 26.450 TL/m²; piyasa maliyeti genelde daha yüksektir. "
            "İlçe parametresi doluysa o kullanılır."
        ),
        **MONEY,
    )
    cost_reference_note = models.CharField(
        "Maliyet kaynağı / tarihi", max_length=200, blank=True, help_text="Ör. 'Firma maliyet tablosu, Aralık 2026'"
    )
    soft_cost_percent = models.DecimalField(
        "Ek giderler (%)",
        help_text="Proje, ruhsat, yıkım, zemin etüdü, yapı denetim vb. inşaat maliyetine oranı",
        **PERCENT,
    )
    avg_gross_area_per_unit = models.DecimalField(
        "Varsayılan daire büyüklüğü (brüt m²)",
        max_digits=7,
        decimal_places=1,
        null=True,
        blank=True,
        help_text="Başvuruda daire m² girilmemişse kullanılır",
    )
    area_gain_percent = models.DecimalField(
        "Beklenen inşaat alanı artışı (%)",
        help_text=(
            "Yeni projede toplam brüt alanın mevcut alana göre artışı (imar/emsal; 6306 kapsamı). "
            "İlçe değeri önceliklidir."
        ),
        **PERCENT,
    )
    owner_share_percent = models.DecimalField(
        "Kat karşılığı: maliklere kalan pay (%)",
        help_text="Yeni toplam alanın maliklere kalan oranı. İlçe değeri önceliklidir.",
        **PERCENT,
    )
    construction_months = models.PositiveSmallIntegerField("Tahmini yapım süresi (ay)", null=True, blank=True)
    rent_support_monthly = models.DecimalField("Firma kira desteği (aylık TL)", **MONEY)
    rent_support_months = models.PositiveSmallIntegerField("Firma kira desteği (ay)", null=True, blank=True)
    grant_per_unit = models.DecimalField(
        "Devlet hibesi (konut başı TL)",
        help_text=(
            "Ör. İstanbul 'Yarısı Bizden' konut hibesi. Tutar ve son başvuru tarihini resmi kaynaktan teyit edin."
        ),
        **MONEY,
    )
    loan_per_unit = models.DecimalField("Devlet kredisi (konut başı TL)", **MONEY)
    support_program_note = models.CharField(
        "Destek programı notu",
        max_length=250,
        blank=True,
        help_text="Müşteriye gösterilir. Ör. program adı, son başvuru tarihi",
    )
    disclaimer = models.TextField("Bağlayıcı değildir uyarısı", default=DEFAULT_DISCLAIMER)
    email_intro = models.TextField(
        "E-posta giriş metni",
        default="Merhaba,\n\nBaşvurunuz için hazırladığımız ön teklifi ekte ve aşağıdaki bağlantıda bulabilirsiniz.",
    )

    class Meta:
        verbose_name = "Ön teklif parametreleri"


class DistrictQuoteParameter(models.Model):
    """İlçe bazlı ön teklif parametreleri (İstanbul'un 39 ilçesi). Boş alan → genel parametre kullanılır."""

    district = models.OneToOneField("locations.District", on_delete=models.CASCADE, related_name="quote_parameter")
    owner_share_percent = models.DecimalField("Maliklere kalan pay (%)", **PERCENT)
    area_gain_percent = models.DecimalField("İnşaat alanı artışı (%)", **PERCENT)
    construction_cost_per_m2 = models.DecimalField("İnşaat birim maliyeti (TL/m²)", **MONEY)
    market_price_per_m2 = models.DecimalField(
        "Konut satış değeri (TL/m²)", help_text="Yalnız ekip içi bilgi; müşteriye gösterilmez", **MONEY
    )
    note = models.CharField("Not", max_length=300, blank=True, help_text="Ör. imar planı durumu, sık görülen emsal")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["district__name"]
        verbose_name = "İlçe parametresi"
        verbose_name_plural = "İlçe parametreleri"

    def __str__(self):
        return self.district.name

    @property
    def is_configured(self) -> bool:
        return any(
            v is not None for v in (self.owner_share_percent, self.area_gain_percent, self.construction_cost_per_m2)
        )


def _new_access_key() -> str:
    return secrets.token_urlsafe(24)


class PreQuote(ClusterableModel):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    request = models.ForeignKey(QuoteRequest, on_delete=models.CASCADE, related_name="prequotes")
    version = models.PositiveSmallIntegerField(default=1, editable=False)
    number = models.CharField("Teklif no", max_length=30, unique=True, editable=False)
    status = models.CharField(
        max_length=12, choices=c.PreQuoteStatus.choices, default=c.PreQuoteStatus.DRAFT, db_index=True, editable=False
    )
    kind = models.CharField("Teklif türü", max_length=30, choices=c.RequestType.choices)

    summary = models.TextField("Teklif özeti", blank=True, help_text="Müşteriye görünür, 2-4 cümle")

    # Kat karşılığı / anahtar teslim ana şartlar (boş olan müşteriye gösterilmez)
    existing_area_m2 = models.DecimalField(
        "Mevcut toplam brüt alan (m²)", max_digits=9, decimal_places=1, null=True, blank=True
    )
    projected_area_m2 = models.DecimalField(
        "Yeni toplam brüt alan (m²)", max_digits=9, decimal_places=1, null=True, blank=True
    )
    owner_share_percent = models.DecimalField("Maliklere kalan pay (%)", **PERCENT)
    owner_area_per_unit_m2 = models.DecimalField(
        "Malik başına yeni alan (brüt m², ortalama)", max_digits=8, decimal_places=1, null=True, blank=True
    )
    construction_months = models.PositiveSmallIntegerField("Yapım süresi (ay)", null=True, blank=True)
    rent_support_monthly = models.DecimalField("Kira desteği (aylık TL)", **MONEY)
    rent_support_months = models.PositiveSmallIntegerField("Kira desteği (ay)", null=True, blank=True)

    prices_include_vat = models.BooleanField("Tutarlara KDV dahil", default=False)
    valid_until = models.DateField("Geçerlilik tarihi")
    assumptions = models.TextField(
        "Varsayımlar ve kapsam", blank=True, help_text="Müşteriye görünür; her satır bir madde"
    )
    internal_note = models.TextField("İç not", blank=True, help_text="Müşteriye görünmez")
    disclaimer = models.TextField("Uyarı metni", blank=True, help_text="Gönderimde parametrelerden kopyalanır")
    estimate_snapshot = models.JSONField("Otomatik hesap dökümü", default=dict, blank=True, editable=False)

    access_key = models.CharField(max_length=40, unique=True, default=_new_access_key, editable=False)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+", editable=False
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    sent_at = models.DateTimeField("Gönderildi", null=True, blank=True, editable=False)
    sent_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+", editable=False
    )
    sent_via = models.CharField(
        "Gönderim kanalı", max_length=10, choices=c.SendChannel.choices, blank=True, editable=False
    )
    first_viewed_at = models.DateTimeField("İlk açılış", null=True, blank=True, editable=False)
    view_count = models.PositiveIntegerField("Açılma", default=0, editable=False)
    responded_at = models.DateTimeField("Yanıt", null=True, blank=True, editable=False)
    response_note = models.TextField("Müşteri notu", max_length=1000, blank=True, editable=False)

    class Meta:
        ordering = ["-created_at"]
        constraints = [models.UniqueConstraint(fields=["request", "version"], name="uniq_prequote_version")]
        verbose_name = "Ön teklif"
        verbose_name_plural = "Ön teklifler"

    def __str__(self):
        return self.number

    @property
    def is_editable(self) -> bool:
        return self.status == c.PreQuoteStatus.DRAFT

    @property
    def is_open_for_response(self) -> bool:
        return self.status in {c.PreQuoteStatus.SENT, c.PreQuoteStatus.VIEWED} and not self.is_expired

    @property
    def is_expired(self) -> bool:
        return self.status == c.PreQuoteStatus.EXPIRED or (
            self.status in {c.PreQuoteStatus.SENT, c.PreQuoteStatus.VIEWED} and self.valid_until < timezone.localdate()
        )

    @property
    def total(self) -> Decimal | None:
        amounts = [line.amount for line in self.lines.all() if line.amount is not None]
        return sum(amounts, Decimal("0")) if amounts else None

    def customer_url(self) -> str:
        return f"{settings.FRONTEND_URL}/on-teklif/{self.access_key}/"


class PreQuoteLine(Orderable):
    """Teklif kalemi. Birim fiyatı boş satır bilgi satırıdır (tutar hesaplanmaz, toplama girmez)."""

    prequote = ParentalKey(PreQuote, on_delete=models.CASCADE, related_name="lines")
    label = models.CharField("Kalem", max_length=150)
    detail = models.CharField("Açıklama", max_length=300, blank=True)
    quantity = models.DecimalField("Miktar", max_digits=12, decimal_places=2, null=True, blank=True)
    unit = models.CharField("Birim", max_length=20, blank=True, help_text="m², adet, ay, götürü…")
    unit_price = models.DecimalField("Birim fiyat (TL)", **MONEY)

    class Meta(Orderable.Meta):
        verbose_name = "Kalem"
        verbose_name_plural = "Kalemler"

    def __str__(self):
        return self.label

    @property
    def amount(self) -> Decimal | None:
        if self.unit_price is None:
            return None
        qty = self.quantity if self.quantity is not None else Decimal("1")
        return (qty * self.unit_price).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
