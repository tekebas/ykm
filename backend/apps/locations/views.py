from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.cache import cache_control
from rest_framework import generics

from .models import District
from .serializers import DistrictSerializer, NeighbourhoodSerializer

_cache = method_decorator(cache_control(public=True, max_age=3600, stale_while_revalidate=86400), name="dispatch")


@_cache
class ServedDistrictList(generics.ListAPIView):
    serializer_class = DistrictSerializer
    pagination_class = None
    queryset = District.objects.filter(is_served=True)


@_cache
class NeighbourhoodList(generics.ListAPIView):
    serializer_class = NeighbourhoodSerializer
    pagination_class = None

    def get_queryset(self):
        district = get_object_or_404(District, slug=self.kwargs["slug"], is_served=True)
        return district.neighbourhoods.all()
