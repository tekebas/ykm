from rest_framework import serializers

from .models import District, Neighbourhood


class DistrictSerializer(serializers.ModelSerializer):
    class Meta:
        model = District
        fields = ["name", "slug"]


class NeighbourhoodSerializer(serializers.ModelSerializer):
    class Meta:
        model = Neighbourhood
        fields = ["name", "slug"]
