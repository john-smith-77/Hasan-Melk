from django.db.models import Prefetch
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import City, District, Neighborhood
from .serializers import CitySerializer


class LocationsView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        cities = (
            City.objects.filter(is_active=True)
            .prefetch_related(
                Prefetch(
                    "districts",
                    queryset=District.objects.order_by("number").prefetch_related(
                        Prefetch("neighborhoods", queryset=Neighborhood.objects.order_by("name"))
                    ),
                )
            )
            .order_by("name")
        )
        return Response({"cities": CitySerializer(cities, many=True).data})
