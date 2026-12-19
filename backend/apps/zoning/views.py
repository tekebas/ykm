from django.core.cache import cache
from django.shortcuts import get_object_or_404
from rest_framework import serializers
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.leads.permissions import IsFrontendService
from apps.leads.throttles import ClientIPThrottle
from apps.locations.models import District

from . import istanbul

CACHE_TTL = {"ok": 86400, "not_found": 3600, "multiple": 86400}


class ZoningThrottle(ClientIPThrottle):
    scope = "zoning"


class ZoningQuerySerializer(serializers.Serializer):
    district = serializers.SlugField(max_length=80)
    block = serializers.RegexField(r"^\d{1,6}$")
    parcel = serializers.RegexField(r"^\d{1,6}$")
    tapu_mahalle = serializers.CharField(max_length=80, required=False, allow_blank=True)


class IstanbulZoningView(APIView):
    """POST /api/v1/zoning/istanbul/ — ada/parsel imar durumu (yalnız İstanbul). Sonuç 24 saat önbellekte."""

    permission_classes = [IsFrontendService]
    throttle_classes = [ZoningThrottle]

    def post(self, request):
        ser = ZoningQuerySerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        q = ser.validated_data
        district = get_object_or_404(District, slug=q["district"])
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
        return Response(result, headers={"Cache-Control": "no-store"})
