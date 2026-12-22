from decimal import Decimal

from django.core.cache import cache
from django.shortcuts import get_object_or_404
from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.leads import choices as lc
from apps.leads import legal
from apps.leads.models import LegalTextVersion
from apps.leads.permissions import IsFrontendService, client_ip
from apps.leads.serializers import PHONE_RE, normalize_phone
from apps.leads.services import hash_ip
from apps.leads.throttles import ClientIPThrottle
from apps.locations.models import District

from . import istanbul
from .models import ZoningQuery

CACHE_TTL = {"ok": 86400, "not_found": 3600, "multiple": 86400}


class ZoningThrottle(ClientIPThrottle):
    scope = "zoning"


class ZoningQuerySerializer(serializers.Serializer):
    district = serializers.SlugField(max_length=80)
    block = serializers.RegexField(r"^\d{1,6}$")
    parcel = serializers.RegexField(r"^\d{1,6}$")
    tapu_mahalle = serializers.CharField(max_length=80, required=False, allow_blank=True)
    # Her sorguda zorunlu iletişim bilgisi ve KVKK aydınlatma onayı (site sahibi, 19.12.2026)
    first_name = serializers.CharField(max_length=40)
    last_name = serializers.CharField(max_length=40)
    phone = serializers.CharField(max_length=30)
    email = serializers.EmailField(max_length=254)
    kvkk_notice_ack = serializers.BooleanField()
    kvkk_notice_hash = serializers.RegexField(r"^[0-9a-f]{64}$")
    website = serializers.CharField(required=False, allow_blank=True)  # honeypot

    def _name(self, v, label):
        v = " ".join(v.split())
        if len(v) < 2:
            raise serializers.ValidationError(f"{label} en az 2 karakter olmalı.")
        return v

    def validate_first_name(self, v):
        return self._name(v, "Ad")

    def validate_last_name(self, v):
        return self._name(v, "Soyad")

    def validate_phone(self, v):
        e164 = normalize_phone(v)
        if not PHONE_RE.match(e164):
            raise serializers.ValidationError(
                "Geçerli bir telefon numarası yazın (ör. 0532 123 45 67; yurt dışı numaralarda ülke koduyla: +49…)."
            )  # i18n
        return e164

    def validate_kvkk_notice_ack(self, v):
        if v is not True:
            raise serializers.ValidationError("Aydınlatma metnini okuduğunuzu onaylamalısınız.")  # i18n
        return v

    def validate(self, attrs):
        if attrs.get("website"):
            raise serializers.ValidationError("Geçersiz istek.")  # i18n
        return attrs


def _summary(result: dict) -> dict:
    d = result.get("data") or {}
    area = d.get("alan_m2")
    usage = d.get("fonksiyon") or d.get("nazim_fonksiyon") or ""
    return {
        "result_status": result.get("status", ""),
        "neighbourhood": (d.get("idari_mahalle") or "")[:120],
        "plot_area_m2": Decimal(str(round(area, 2))) if isinstance(area, (int, float)) else None,
        "usage": str(usage)[:200],
        "far": "" if d.get("emsal") is None else str(d.get("emsal"))[:40],
        # Harita poligonu kayda yazılmaz (yer kaplar, sorgu yeniden yapılabilir)
        "result": {k: v for k, v in d.items() if k not in {"polygon"}} or {"status": result.get("status")},
    }


class IstanbulZoningView(APIView):
    """POST /api/v1/zoning/istanbul/ — ada/parsel imar durumu (yalnız İstanbul). Sonuç 24 saat önbellekte."""

    permission_classes = [IsFrontendService]
    throttle_classes = [ZoningThrottle]

    def post(self, request):
        ser = ZoningQuerySerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        q = ser.validated_data
        district = get_object_or_404(District, slug=q["district"])
        notice = LegalTextVersion.current(lc.LegalTextKind.AYDINLATMA)
        if notice is None:
            return Response({"detail": "Sorgu şu an alınamıyor."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)  # i18n
        if q["kvkk_notice_hash"] != notice.content_hash:
            return Response(
                {
                    "code": "legal_text_changed",
                    "detail": "Aydınlatma metni güncellendi. Lütfen güncel metni okuyup yeniden onaylayın.",  # i18n
                    "legal": legal.current_versions(),
                },
                status=status.HTTP_409_CONFLICT,
            )
        block, parcel = q["block"].lstrip("0") or "0", q["parcel"].lstrip("0") or "0"
        tapu = (q.get("tapu_mahalle") or "").strip() or None
        key = f"zoning:v2:{district.slug}:{block}:{parcel}:{istanbul.norm(tapu)}"
        result = cache.get(key)
        if result is None:
            result = istanbul.lookup(district.slug, district.name, block, parcel, tapu)
            ttl = CACHE_TTL.get(result["status"])
            # Belediye sistemi o an yanıt vermediyse kısa önbellek: sonraki sorgu yeniden dener
            if result["status"] == "ok" and result["data"]["belediye_durumu"] == "hata":
                ttl = 600
            if ttl:
                cache.set(key, result, ttl)
        ZoningQuery.objects.create(
            first_name=q["first_name"],
            last_name=q["last_name"],
            phone=q["phone"],
            email=q["email"],
            district=district.name,
            district_slug=district.slug,
            block=block,
            parcel=parcel,
            tapu_mahalle=(tapu or "")[:80],
            notice_version=notice,
            notice_hash=notice.content_hash,
            ip_hash=hash_ip(client_ip(request)),
            user_agent=request.headers.get("X-Client-UA", "")[:200],
            **_summary(result),
        )
        return Response(result, headers={"Cache-Control": "no-store"})
