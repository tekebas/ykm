import re
import unicodedata

from rest_framework import serializers

from apps.locations.models import District, Neighbourhood

from . import choices as c
from .models import Attachment, QuoteRequest

# Türkiye numarası ya da ülke koduyla yazılmış yurt dışı numarası (E.164: en çok 15 hane)
PHONE_RE = re.compile(r"^\+(?:90[2-5][0-9]{9}|(?!90)[1-9][0-9]{7,14})$")

ALLOWED_MIME = {"application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic"}
MAX_FILE_BYTES = 15 * 1024 * 1024


def normalize_phone(raw: str) -> str:
    """E.164. "+" ya da "00" ile başlayan numara ülke koduyla, diğerleri Türkiye numarası olarak okunur.

    Arapça klavyenin rakamları (٠-٩) da kabul edilir. Frontend'deki eşi: src/lib/phone.ts.
    """
    s = "".join(str(unicodedata.digit(ch)) if ch.isdecimal() else ch for ch in raw or "" if ch.isdecimal() or ch == "+")
    digits = s.replace("+", "")
    if s.startswith("+") or s.startswith("00"):
        digits = digits if s.startswith("+") else digits[2:]
        if not digits.startswith("90"):
            return f"+{digits}"
    if digits.startswith("90"):
        digits = digits[2:]
    if digits.startswith("0"):
        digits = digits[1:]
    return f"+90{digits}"


class QuoteRequestCreateSerializer(serializers.ModelSerializer):
    district = serializers.SlugRelatedField(
        slug_field="slug",
        queryset=District.objects.filter(is_served=True),
        error_messages={"does_not_exist": "Bu ilçede henüz hizmet vermiyoruz."},
    )
    # Mahalle slug'ı yalnız ilçe içinde tekildir ("cumhuriyet" birçok ilçede var): validate() ilçeyle birlikte çözer
    neighbourhood = serializers.SlugField(max_length=120, required=False, allow_null=True, allow_blank=True)
    phone = serializers.CharField(max_length=30)  # normalize edilmeden önceki ham giriş
    extra_types = serializers.ListField(
        child=serializers.ChoiceField(choices=c.RequestType.choices), required=False, max_length=4
    )
    kvkk_notice_ack = serializers.BooleanField(write_only=True)
    # Kullanıcıya gösterilen metnin parmak izi (GET /api/v1/legal/current/). Sunucu yayındaki sürümle karşılaştırır.
    kvkk_notice_hash = serializers.RegexField(r"^[0-9a-f]{64}$", write_only=True)
    marketing_text_hash = serializers.RegexField(r"^[0-9a-f]{64}$", write_only=True, required=False, allow_blank=True)
    website = serializers.CharField(write_only=True, required=False, allow_blank=True)  # honeypot

    class Meta:
        model = QuoteRequest
        fields = [
            "primary_type", "extra_types",
            "district", "neighbourhood", "ada", "parsel", "address_text",
            "building_type", "construction_year", "floor_count", "unit_count", "risk_report_status",
            "occupancy_permit",
            "applicant_role", "owner_count", "agreement_level", "has_contractor_offer",
            "full_name", "phone", "email", "preferred_channel", "preferred_time", "message",
            "kvkk_notice_ack", "kvkk_notice_hash", "marketing_consent", "marketing_text_hash",
            "utm_source", "utm_medium", "utm_campaign", "gclid", "landing_path", "referrer", "entry_district",
            "website",
        ]  # fmt: skip

    def validate_full_name(self, v):
        v = " ".join(v.split())
        if len(v) < 2:
            raise serializers.ValidationError("Ad soyad en az 2 karakter olmalı.")
        return v

    def validate_phone(self, v):
        e164 = normalize_phone(v)
        if not PHONE_RE.match(e164):
            raise serializers.ValidationError(
                "Geçerli bir telefon numarası yazın (ör. 0532 123 45 67; yurt dışı numaralarda ülke koduyla: +49…)."
            )
        return e164

    def validate_kvkk_notice_ack(self, v):
        if v is not True:
            raise serializers.ValidationError("Aydınlatma metnini okuduğunuzu onaylamalısınız.")
        return v

    def validate(self, attrs):
        if attrs.pop("website", ""):
            raise serializers.ValidationError("Geçersiz istek.")  # bot
        attrs.pop("kvkk_notice_ack", None)

        nb = None
        if slug := attrs.get("neighbourhood"):
            nb = Neighbourhood.objects.filter(district=attrs["district"], slug=slug).first()
            if nb is None:
                raise serializers.ValidationError({"neighbourhood": "Mahalle seçilen ilçeye ait değil."})
        attrs["neighbourhood"] = nb
        # Mahalle, ada, parsel ve e-posta zorunlu (12/2026). Mahalle listesi olmayan ilçede mahalle aranmaz.
        req = {}
        if not nb and Neighbourhood.objects.filter(district=attrs["district"]).exists():
            req["neighbourhood"] = "Mahalle seçin."
        for f, msg in (("ada", "Ada no girin."), ("parsel", "Parsel no girin."), ("email", "E-posta adresi girin.")):
            attrs[f] = (attrs.get(f) or "").strip()
            if not attrs[f]:
                req[f] = msg
        if req:
            raise serializers.ValidationError(req)

        # Kısa form (12/2026): yapı ve malik alanları isteğe bağlı; gelmezse boş kalır, ekip panelden girer
        if attrs.get("building_type") == c.BuildingType.ARSA:
            attrs["floor_count"] = None
            attrs["unit_count"] = None

        extras = [t for t in attrs.get("extra_types", []) if t != attrs["primary_type"]]
        attrs["extra_types"] = list(dict.fromkeys(extras))
        for f in ("landing_path", "referrer"):
            attrs[f] = (attrs.get(f) or "")[:300]
        return attrs


class QuoteRequestCreatedSerializer(serializers.Serializer):
    public_ref = serializers.CharField()
    upload_token = serializers.CharField(allow_null=True)


class PresignSerializer(serializers.Serializer):
    upload_token = serializers.CharField()
    kind = serializers.ChoiceField(choices=c.AttachmentKind.choices)
    file_name = serializers.CharField(max_length=200)
    content_type = serializers.ChoiceField(choices=sorted(ALLOWED_MIME))
    size = serializers.IntegerField(min_value=1, max_value=MAX_FILE_BYTES)


class CompleteSerializer(serializers.Serializer):
    upload_token = serializers.CharField()


class AttachmentOutSerializer(serializers.ModelSerializer):
    class Meta:
        model = Attachment
        fields = ["id", "kind", "original_name", "scan_status"]


class PreQuoteResponseSerializer(serializers.Serializer):
    accepted = serializers.BooleanField()
    note = serializers.CharField(max_length=1000, required=False, allow_blank=True)


def _dec(v):
    return None if v is None else str(v)


def prequote_public_data(pq) -> dict:
    """Müşteri sayfasına giden veri: iç not, otomatik hesap dökümü, ilçe satış değeri GİTMEZ."""
    from apps.core.models import OrganizationSettings

    from .models import PreQuoteSettings
    from .pdf import key_terms

    qr = pq.request
    org = OrganizationSettings.load()
    general = PreQuoteSettings.load()
    first_name = (qr.full_name or "").split(" ")[0]
    total = pq.total
    return {
        "number": pq.number,
        "status": "expired" if pq.is_expired else pq.status,
        "status_label": "Süresi doldu" if pq.is_expired else pq.get_status_display(),
        "can_respond": pq.is_open_for_response,
        "kind": pq.kind,
        "kind_label": pq.get_kind_display(),
        "customer_first_name": first_name,
        "district": qr.district.name,
        "neighbourhood": qr.neighbourhood.name if qr.neighbourhood_id else "",
        "request_ref": qr.public_ref,
        "sent_at": pq.sent_at.isoformat() if pq.sent_at else None,
        "valid_until": pq.valid_until.isoformat(),
        "summary": pq.summary,
        "terms": [{"label": k, "value": v} for k, v in key_terms(pq)],
        "lines": [
            {
                "label": ln.label,
                "detail": ln.detail,
                "quantity": _dec(ln.quantity),
                "unit": ln.unit,
                "unit_price": _dec(ln.unit_price),
                "amount": _dec(ln.amount),
            }
            for ln in pq.lines.all()
        ],
        "total": _dec(total),
        "prices_include_vat": pq.prices_include_vat,
        "assumptions": [s.strip() for s in pq.assumptions.splitlines() if s.strip()],
        "support_program_note": general.support_program_note,
        "disclaimer": pq.disclaimer or general.disclaimer,
        "responded_at": pq.responded_at.isoformat() if pq.responded_at else None,
        "company": {"name": org.legal_name, "phone": org.phone, "whatsapp": org.whatsapp, "email": org.email},
    }
