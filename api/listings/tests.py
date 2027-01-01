from unittest import mock

from django.test import TestCase
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import User
from listings.models import Listing
from locations.models import Amenity, City, District, Neighborhood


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


class AssistantAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.owner = User.objects.create_user(phone="09120000010", full_name="مالک دستیار")
        self.tehran = City.objects.create(
            name="تهران", slug="tehran", province="تهران", latitude=35.7, longitude=51.4
        )
        self.mashhad = City.objects.create(
            name="مشهد", slug="mashhad", province="خراسان رضوی", latitude=36.26, longitude=59.61
        )
        self.tehran_district = District.objects.create(
            city=self.tehran, number=1, name="شمیران", slug="district-1",
            latitude=35.7, longitude=51.4,
        )
        self.tehran_hood = Neighborhood.objects.create(
            district=self.tehran_district, name="تجریش", slug="d1-tajrish",
            latitude=35.7, longitude=51.4,
        )
        self.mashhad_district = District.objects.create(
            city=self.mashhad, number=1, name="ثامن", slug="mashhad-1",
            latitude=36.26, longitude=59.61,
        )
        now = timezone.now()

        self.near_school = Amenity.objects.create(
            name="مدرسه نزدیک",
            kind=Amenity.Kind.SCHOOL,
            city=self.tehran,
            neighborhood=self.tehran_hood,
            latitude=35.7000,
            longitude=51.4000,
        )
        Amenity.objects.create(
            name="ایستگاه مترو تجریش",
            kind=Amenity.Kind.METRO,
            city=self.tehran,
            neighborhood=self.tehran_hood,
            latitude=35.7015,
            longitude=51.4015,
        )
        Amenity.objects.create(
            name="درمانگاه مشهد",
            kind=Amenity.Kind.HOSPITAL,
            city=self.mashhad,
            neighborhood=None,
            latitude=36.2600,
            longitude=59.6100,
        )

        def make(title, **kwargs):
            defaults = dict(
                deal_type=Listing.DealType.SALE,
                property_type=Listing.PropertyType.APARTMENT,
                owner=self.owner,
                city=self.tehran,
                district=self.tehran_district,
                neighborhood=self.tehran_hood,
                area=100,
                bedrooms=2,
                sale_price=5_000_000_000,
                status=Listing.Status.ACTIVE,
                published_at=now,
                latitude=35.7001,
                longitude=51.4001,
            )
            defaults.update(kwargs)
            return Listing.objects.create(title=title, **defaults)

        self.very_near = make("آپارتمان بسیار نزدیک به مدرسه")
        self.mid_near = make(
            "خانه کمی دورتر از مدرسه",
            property_type=Listing.PropertyType.HOUSE,
            latitude=35.7060,
            longitude=51.4060,
        )
        self.far_listing = make(
            "آپارتمان دور از مدرسه",
            latitude=35.7600,
            longitude=51.4600,
        )
        self.pending_near = make(
            "آپارتمان در انتظار تأیید",
            status=Listing.Status.PENDING,
            published_at=None,
        )
        self.expired_near = make(
            "آپارتمان منقضی‌شده",
            expires_at=now - timezone.timedelta(days=1),
        )
        self.big_listing = make(
            "آپارتمان بزرگ سه‌خوابه",
            area=140,
            bedrooms=3,
            sale_price=9_000_000_000,
            property_type=Listing.PropertyType.APARTMENT,
            latitude=35.7045,
            longitude=51.4045,
        )
        self.mashhad_listing = make(
            "آپارتمان مشهد",
            city=self.mashhad,
            district=self.mashhad_district,
            neighborhood=None,
            sale_price=8_000_000_000,
            latitude=36.2601,
            longitude=59.6101,
        )
        self.rent_listing = make(
            "اجاره آپارتمان سه‌خوابه نزدیک مترو",
            deal_type=Listing.DealType.RENT,
            bedrooms=3,
            sale_price=None,
            deposit=1_000_000_000,
            monthly_rent=20_000_000,
            latitude=35.7030,
            longitude=51.4030,
        )

    def test_get_returns_examples_and_amenity_metadata(self):
        response = self.client.get(reverse("assistant"))
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["examples"])
        self.assertIn("school", {item["value"] for item in response.data["amenity_kinds"]})
        self.assertEqual(response.data["engine"], "local")

    def test_empty_query_is_rejected(self):
        response = self.client.post(reverse("assistant"), {"query": "  "}, format="json")
        self.assertEqual(response.status_code, 400)

    def test_home_near_school_prioritises_closest_and_hides_non_public(self):
        response = self.client.post(
            reverse("assistant"),
            {"query": "یک خانه می‌خواهم که در نزدیکی یک مدرسه باشد"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        data = response.data
        self.assertEqual(data["interpretation"]["nearby"][0]["kind"], "school")
        self.assertEqual(data["interpretation"]["filters"]["property_types"], ["apartment", "house"])
        titles = [item["title"] for item in data["results"]]
        self.assertIn(self.very_near.title, titles)
        self.assertIn(self.mid_near.title, titles)
        self.assertNotIn(self.far_listing.title, titles)
        self.assertNotIn(self.pending_near.title, titles)
        self.assertNotIn(self.expired_near.title, titles)
        self.assertEqual(titles[0], self.very_near.title)
        top = data["results"][0]
        self.assertLess(top["match_score"], 101)
        self.assertEqual(top["nearest_amenity"]["kind"], "school")
        self.assertEqual(top["nearest_amenity"]["name"], self.near_school.name)
        self.assertTrue(any("مدرسه" in reason for reason in top["match_reasons"]))
        self.assertGreater(
            data["results"][0]["match_score"],
            next(item["match_score"] for item in data["results"] if item["title"] == self.mid_near.title),
        )

    def test_city_budget_bedrooms_and_deal_filters(self):
        response = self.client.post(
            reverse("assistant"),
            {
                "query": "آپارتمان سه خواب در تهران نزدیک مدرسه تا ۱۰ میلیارد تومان",
                "limit": 24,
            },
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        data = response.data
        self.assertFalse(data["relaxed"])
        self.assertIsNone(data["interpretation"]["filters"]["deal_type"])
        titles = [item["title"] for item in data["results"]]
        self.assertIn(self.big_listing.title, titles)
        self.assertNotIn(self.mashhad_listing.title, titles)
        self.assertNotIn(self.rent_listing.title, titles)
        self.assertNotIn(self.pending_near.title, titles)
        self.assertIn("deal_type=sale", data["search_query"])
        self.assertIn("max_sale_price=10000000000", data["search_query"])

    def test_rent_proximity_to_metro_and_monthly_rent(self):
        response = self.client.post(
            reverse("assistant"),
            {"query": "اجاره آپارتمان سه خواب نزدیک مترو تا ۳۰ میلیون"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        data = response.data
        self.assertFalse(data["relaxed"])
        self.assertEqual([item["id"] for item in data["results"]], [self.rent_listing.id])
        self.assertEqual(data["results"][0]["nearest_amenity"]["kind"], "metro")
        self.assertEqual(data["interpretation"]["filters"]["max_monthly_rent"], 30_000_000)

    def test_relaxes_filters_when_no_exact_match(self):
        response = self.client.post(
            reverse("assistant"),
            {"query": "آپارتمان در تهران تا ۱۰۰ میلیون تومان"},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        data = response.data
        self.assertTrue(data["relaxed"])
        self.assertTrue(data["relaxed_labels"])
        self.assertTrue(data["results"])
        self.assertFalse(data["effective_filters"]["max_sale_price"])

    def test_optional_llm_enrichment_and_fallback(self):
        with mock.patch("listings.assistant_llm._call_llm", return_value=None):
            from listings.assistant_parser import parse_query

            filters, engine = parse_query("ملک نزدیک مدرسه", use_llm=True)
            self.assertEqual(engine, "local")
            self.assertEqual(filters["nearby"], ["school"])

            fake = {
                "property_types": ["apartment"],
                "nearby_kinds": ["park"],
                "max_sale_price": 7_000_000_000,
                "features": ["has_parking"],
            }
            with mock.patch("listings.assistant_llm._call_llm", return_value=fake):
                filters, engine = parse_query("ملک نزدیک مدرسه", use_llm=True)
            self.assertEqual(engine, "local+ai")
            self.assertIn("park", filters["nearby"])
            self.assertEqual(filters["max_sale_price"], 7_000_000_000)
            self.assertIn("has_parking", filters["features"])
