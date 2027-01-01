from rest_framework import serializers

from .models import City, District, Neighborhood


class NeighborhoodSerializer(serializers.ModelSerializer):
    class Meta:
        model = Neighborhood
        fields = ["id", "name", "slug", "latitude", "longitude"]


class DistrictSerializer(serializers.ModelSerializer):
    neighborhoods = NeighborhoodSerializer(many=True, read_only=True)
    label = serializers.SerializerMethodField()

    class Meta:
        model = District
        fields = ["id", "number", "name", "label", "slug", "latitude", "longitude", "neighborhoods"]

    def get_label(self, obj):
        if obj.city.slug == "tehran":
            return f"منطقه {obj.number} - {obj.name}"
        return obj.name


class CitySerializer(serializers.ModelSerializer):
    districts = DistrictSerializer(many=True, read_only=True)

    class Meta:
        model = City
        fields = ["id", "name", "slug", "province", "latitude", "longitude", "districts"]


class CitySummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = City
        fields = ["id", "name", "slug", "province"]
