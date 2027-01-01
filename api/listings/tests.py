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


class InvestmentListingAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.owner = User.objects.create_user(phone="09120000002", full_name="مالک سرمایه‌گذاری")
        self.admin = User.objects.create_user(phone="09120000003", full_name="ادمین تست", is_staff=True)
        self.city = City.objects.create(name="تهران", slug="tehran", province="تهران")
        self.district = District.objects.create(city=self.city, number=1, name="شمیران", slug="district-1")
        now = timezone.now()

        def make(title, **kwargs):
            defaults = dict(
                deal_type=Listing.DealType.SALE,
                property_type=Listing.PropertyType.APARTMENT,
                owner=self.owner,
                city=self.city,
                district=self.district,
                area=100,
                sale_price=5_000_000_000,
                status=Listing.Status.ACTIVE,
                published_at=now,
            )
            defaults.update(kwargs)
            return Listing.objects.create(title=title, **defaults)

        self.both_listing = make(
            "فرصت مناسب سرمایه‌گذاری",
            is_investment=True,
            investment_price_good=True,
            investment_growth_potential=True,
            investment_note="قیمت پایین‌تر از میانگین منطقه و پتانسیل رشد.",
        )
        self.growth_listing = make(
            "آپارتمان در محله رو به رشد",
            is_investment=True,
            investment_growth_potential=True,
        )
        self.plain_listing = make("آپارتمان معمولی فعال")
        self.pending_listing = make(
            "آگهی در انتظار تأیید",
            status=Listing.Status.PENDING,
            published_at=None,
            is_investment=True,
            investment_price_good=True,
        )

    def test_filter_by_investment_flag(self):
        response = self.client.get(reverse("listing-list"), {"investment": "true"})
        self.assertEqual(response.status_code, 200)
        titles = {item["title"] for item in response.data["results"]}
        self.assertEqual(response.data["count"], 2)
        self.assertIn("فرصت مناسب سرمایه‌گذاری", titles)
        self.assertNotIn("آگهی در انتظار تأیید", titles)
        first = response.data["results"][0]
        self.assertIn("is_investment", first)
        self.assertIn("investment_price_good", first)
        self.assertIn("investment_growth_potential", first)
        self.assertIn("investment_note", first)

    def test_filter_by_investment_tag(self):
        price_response = self.client.get(reverse("listing-list"), {"investment_tag": "price"})
        self.assertEqual(price_response.data["count"], 1)
        self.assertEqual(price_response.data["results"][0]["id"], self.both_listing.id)

        growth_response = self.client.get(reverse("listing-list"), {"investment_tag": "growth"})
        self.assertEqual(growth_response.data["count"], 2)

    def test_investment_overview_summary(self):
        response = self.client.get(reverse("investment-overview"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total"], 2)
        self.assertEqual(response.data["price_good"], 1)
        self.assertEqual(response.data["growth"], 2)
        self.assertEqual(response.data["cities_count"], 1)

    def test_home_stats_include_investment_count(self):
        response = self.client.get(reverse("home"))
        self.assertEqual(response.data["stats"]["investment_listings"], 2)

    def test_admin_can_toggle_investment_on_active_listing(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(
            reverse("moderation-listing-investment", kwargs={"pk": self.plain_listing.pk}),
            {"is_investment": True, "investment_price_good": True, "investment_note": "تحلیل کارشناسی تست"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.plain_listing.refresh_from_db()
        self.assertTrue(self.plain_listing.is_investment)
        self.assertTrue(self.plain_listing.investment_price_good)
        self.assertEqual(self.plain_listing.investment_note, "تحلیل کارشناسی تست")

        response = self.client.post(
            reverse("moderation-listing-investment", kwargs={"pk": self.plain_listing.pk}),
            {"is_investment": False},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.plain_listing.refresh_from_db()
        self.assertFalse(self.plain_listing.is_investment)
        self.assertFalse(self.plain_listing.investment_price_good)
        self.assertEqual(self.plain_listing.investment_note, "")

    def test_non_admin_cannot_toggle_investment(self):
        self.client.force_authenticate(self.owner)
        response = self.client.post(
            reverse("moderation-listing-investment", kwargs={"pk": self.plain_listing.pk}),
            {"is_investment": True},
            format="json",
        )
        self.assertEqual(response.status_code, 403)

    def test_approve_can_publish_as_investment(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(
            reverse("moderation-listing-approve", kwargs={"pk": self.pending_listing.pk}),
            {
                "verification_level": "phone",
                "is_investment": True,
                "investment_price_good": True,
                "investment_note": "پس از بررسی کارشناسی قیمت مناسب است.",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.pending_listing.refresh_from_db()
        self.assertEqual(self.pending_listing.status, Listing.Status.ACTIVE)
        self.assertTrue(self.pending_listing.is_investment)
        self.assertTrue(self.pending_listing.investment_price_good)

    def test_regular_owner_cannot_self_flag_investment(self):
        self.client.force_authenticate(self.owner)
        response = self.client.post(
            reverse("listing-list"),
            {
                "title": "آگهی جدید مالک برای تست",
                "deal_type": "sale",
                "property_type": "apartment",
                "city": self.city.id,
                "district": self.district.id,
                "area": 90,
                "sale_price": 4_000_000_000,
                "is_investment": True,
                "investment_price_good": True,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        created = Listing.objects.get(title="آگهی جدید مالک برای تست")
        self.assertFalse(created.is_investment)
        self.assertFalse(created.investment_price_good)
