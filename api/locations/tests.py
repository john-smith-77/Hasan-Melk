from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from locations.models import City, District, Neighborhood


class LocationAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.tehran = City.objects.create(name="تهران", slug="tehran", province="تهران")
        self.mashhad = City.objects.create(name="مشهد", slug="mashhad", province="خراسان رضوی")
        self.tehran_district = District.objects.create(
            city=self.tehran, number=1, name="شمیران", slug="district-1"
        )
        self.mashhad_district = District.objects.create(
            city=self.mashhad, number=1, name="منطقه ثامن", slug="mashhad-1"
        )
        Neighborhood.objects.create(
            district=self.mashhad_district, name="حرم", slug="mashhad-1-haram"
        )

    def test_locations_lists_all_active_cities(self):
        response = self.client.get(reverse("locations"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual({city["slug"] for city in response.data["cities"]}, {"tehran", "mashhad"})

    def test_locations_can_be_filtered_by_city(self):
        response = self.client.get(reverse("locations"), {"city": "mashhad"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data["cities"]), 1)
        city = response.data["cities"][0]
        self.assertEqual(city["slug"], "mashhad")
        self.assertEqual(city["districts"][0]["slug"], "mashhad-1")
        self.assertEqual(city["districts"][0]["neighborhoods"][0]["name"], "حرم")

    def test_tehran_district_label_keeps_district_number(self):
        response = self.client.get(reverse("locations"), {"city": "tehran"})
        district = response.data["cities"][0]["districts"][0]
        self.assertEqual(district["label"], "منطقه 1 - شمیران")

    def test_other_city_district_label_uses_name(self):
        response = self.client.get(reverse("locations"), {"city": "mashhad"})
        district = response.data["cities"][0]["districts"][0]
        self.assertEqual(district["label"], "منطقه ثامن")
