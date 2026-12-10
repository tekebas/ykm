import hashlib
import re
import uuid

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models, transaction
from django.utils import timezone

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
        return f"YKM-{year}-{counter.last:05d}"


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

    # Adım 3 — yapı
    building_type = models.CharField("Yapı tipi", max_length=12, choices=c.BuildingType.choices)
    construction_year = models.CharField("Yapım yılı", max_length=12, choices=c.ConstructionYear.choices)
    floor_count = models.PositiveSmallIntegerField(
        null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(40)]
    )
    unit_count = models.PositiveSmallIntegerField(
        "Bağımsız bölüm", null=True, blank=True, validators=[MinValueValidator(1), MaxValueValidator(500)]
    )
    risk_report_status = models.CharField(max_length=12, choices=c.RiskReportStatus.choices)
    occupancy_permit = models.CharField(max_length=10, choices=c.OccupancyPermit.choices, blank=True)

    # Adım 4 — malik
    applicant_role = models.CharField(max_length=10, choices=c.ApplicantRole.choices)
    owner_count = models.PositiveSmallIntegerField(null=True, blank=True)
    agreement_level = models.CharField(max_length=12, choices=c.AgreementLevel.choices)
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
