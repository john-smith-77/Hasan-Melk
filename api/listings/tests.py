from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User
from listings.models import Listing
from locations.models import City, District, Neighborhood


class MultiCityListingAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.owner = User.objects.create_user(phone="09120000001", full_name="مالک تست")
        self.tehran = City.objects.create(name="تهران", slug="tehran", province="تهران")
        self.mashhad = City.objects.create(name="مشهد", slug="mashhad", province="خراسان رضوی")
        self.tehran_district = District.objects.create(
            city=self.tehran, number=1, name="شمیران", slug="district-1"
        )
        self.mashhad_district = District.objects.create(
            city=self.mashhad, number=1, name="منطقه ثامن", slug="mashhad-1"
        )
        self.mashhad_hood = Neighborhood.objects.create(
            district=self.mashhad_district, name="حرم", slug="mashhad-1-haram"
        )
        now = timezone.now()
        self.tehran_listing = Listing.objects.create(
            title="آپارتمان تست تهران",
            deal_type=Listing.DealType.SALE,
            property_type=Listing.PropertyType.APARTMENT,
            owner=self.owner,
            city=self.tehran,
            district=self.tehran_district,
            area=100,
            sale_price=5_000_000_000,
            status=Listing.Status.ACTIVE,
            published_at=now,
        )
        self.mashhad_listing = Listing.objects.create(
            title="آپارتمان تست مشهد",
            deal_type=Listing.DealType.SALE,
            property_type=Listing.PropertyType.APARTMENT,
            owner=self.owner,
            city=self.mashhad,
            district=self.mashhad_district,
            neighborhood=self.mashhad_hood,
            area=120,
            sale_price=6_000_000_000,
            status=Listing.Status.ACTIVE,
            published_at=now,
        )

    def test_listings_filter_by_city(self):
        response = self.client.get(reverse("listing-list"), {"city": "mashhad"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["title"], "آپارتمان تست مشهد")
        self.assertEqual(response.data["results"][0]["city"]["slug"], "mashhad")

    def test_listings_filter_by_province(self):
        response = self.client.get(reverse("listing-list"), {"province": "خراسان رضوی"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(response.data["results"][0]["city"]["name"], "مشهد")

    def test_home_includes_nationwide_city_stats(self):
        response = self.client.get(reverse("home"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["stats"]["cities"], 2)
        city_ids = {item["slug"] for item in response.data["top_cities"]}
        self.assertEqual(city_ids, {"tehran", "mashhad"})
        self.assertEqual(response.data["top_cities"][0]["listing_count"], 1)
