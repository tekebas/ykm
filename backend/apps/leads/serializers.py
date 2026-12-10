import re

from rest_framework import serializers

from apps.locations.models import District, Neighbourhood

from . import choices as c
from .models import Attachment, QuoteRequest

PHONE_RE = re.compile(r"^\+90[2-5]\d{9}$")

ALLOWED_MIME = {"application/pdf", "image/jpeg", "image/png", "image/webp", "image/heic"}
MAX_FILE_BYTES = 15 * 1024 * 1024


def normalize_tr_phone(raw: str) -> str:
    digits = re.sub(r"\D", "", raw or "")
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
    neighbourhood = serializers.SlugRelatedField(
        slug_field="slug",
        queryset=Neighbourhood.objects.all(),
        required=False,
        allow_null=True,
        error_messages={"does_not_exist": "Mahalle bulunamadı."},
    )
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
        e164 = normalize_tr_phone(v)
        if not PHONE_RE.match(e164):
            raise serializers.ValidationError("Geçerli bir Türkiye telefon numarası girin.")
        return e164

    def validate_kvkk_notice_ack(self, v):
        if v is not True:
            raise serializers.ValidationError("Aydınlatma metnini okuduğunuzu onaylamalısınız.")
        return v

    def validate(self, attrs):
        if attrs.pop("website", ""):
            raise serializers.ValidationError("Geçersiz istek.")  # bot
        attrs.pop("kvkk_notice_ack", None)

        nb = attrs.get("neighbourhood")
        if nb and nb.district_id != attrs["district"].id:
            raise serializers.ValidationError({"neighbourhood": "Mahalle seçilen ilçeye ait değil."})

        if attrs["building_type"] == c.BuildingType.ARSA:
            attrs["floor_count"] = None
            attrs["unit_count"] = None
        else:
            errs = {}
            for f in ("floor_count", "unit_count"):
                if not attrs.get(f):
                    errs[f] = "Bu alan zorunlu."
            if errs:
                raise serializers.ValidationError(errs)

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
