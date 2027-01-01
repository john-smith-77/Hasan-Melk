from datetime import timedelta

from django.test import TestCase
from django.urls import reverse
from django.utils import timezone

from accounts.models import User
from agencies.models import Agency
from listings.models import Listing
from locations.models import City, District, Neighborhood


class MarketStatisticsAPITests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.owner = User.objects.create_user(phone="09120000011", full_name="مالک آمار")
        cls.now = timezone.now()

        cls.tehran = City.objects.create(name="تهران", slug="tehran", province="تهران")
        cls.mashhad = City.objects.create(name="مشهد", slug="mashhad", province="خراسان رضوی")
        cls.tehran_district = District.objects.create(
            city=cls.tehran, number=1, name="شمیران", slug="tehran-1"
        )
        cls.tehran_district_2 = District.objects.create(
            city=cls.tehran, number=2, name="سعادت‌آباد", slug="tehran-2"
        )
        cls.mashhad_district = District.objects.create(
            city=cls.mashhad, number=1, name="ثامن", slug="mashhad-1"
        )
        cls.hood = Neighborhood.objects.create(
            district=cls.tehran_district, name="تجریش", slug="tajrish"
        )

        def make(title, **kwargs):
            defaults = dict(
                deal_type=Listing.DealType.SALE,
                property_type=Listing.PropertyType.APARTMENT,
                owner=cls.owner,
                city=cls.tehran,
                district=cls.tehran_district,
                area=100,
                status=Listing.Status.ACTIVE,
                published_at=cls.now,
            )
            defaults.update(kwargs)
            return Listing.objects.create(title=title, **defaults)

        cls.sale_tehran = make(
            "فروش آپارتمان تهران",
            sale_price=4_000_000_000,
            neighborhood=cls.hood,
            is_investment=True,
        )
        cls.sale_mashhad = make(
            "فروش ویلا مشهد",
            deal_type=Listing.DealType.SALE,
            property_type=Listing.PropertyType.HOUSE,
            city=cls.mashhad,
            district=cls.mashhad_district,
            area=200,
            sale_price=12_000_000_000,
        )
        cls.rent_tehran = make(
            "رهن و اجاره تهران",
            deal_type=Listing.DealType.RENT,
            district=cls.tehran_district_2,
            deposit=300_000_000,
            monthly_rent=15_000_000,
        )
        cls.mortgage_tehran = make(
            "رهن کامل تهران",
            deal_type=Listing.DealType.FULL_MORTGAGE,
            deposit=2_000_000_000,
        )
        # Excluded: expired active listing.
        make(
            "آگهی منقضی‌شده",
            sale_price=9_000_000_000,
            expires_at=cls.now - timedelta(days=1),
        )
        # Excluded: pending listing.
        make(
            "آگهی در انتظار تأیید",
            status=Listing.Status.PENDING,
            published_at=None,
            sale_price=3_000_000_000,
        )
        # Excluded from public trend because it is still draft-like? Closed is counted in trends.
        cls.pending_closed = make(
            "آگهی بسته‌شده",
            status=Listing.Status.CLOSED,
            published_at=cls.now,
            sale_price=6_000_000_000,
        )

        Agency.objects.create(
            owner=cls.owner,
            name="آژانس تأییدشده آمار",
            license_number="LIC-STAT-1",
            city=cls.tehran,
            status=Agency.Status.VERIFIED,
            is_own_branch=False,
        )
        Agency.objects.create(
            owner=cls.owner,
            name="شعبه رسمی آمار",
            license_number="LIC-STAT-2",
            city=cls.tehran,
            status=Agency.Status.VERIFIED,
            is_own_branch=True,
        )
        Agency.objects.create(
            owner=cls.owner,
            name="آژانس در انتظار آمار",
            license_number="LIC-STAT-3",
            city=cls.tehran,
            status=Agency.Status.PENDING,
            is_own_branch=False,
        )

    def test_statistics_summary_and_breakdowns(self):
        response = self.client.get(reverse("market-statistics"))
        self.assertEqual(response.status_code, 200)
        data = response.data
        summary = data["summary"]

        self.assertEqual(summary["active_listings"], 4)
        self.assertEqual(summary["verified_agencies"], 1)
        self.assertEqual(summary["official_branches"], 1)
        self.assertEqual(summary["covered_cities"], 2)
        self.assertEqual(summary["covered_provinces"], 2)
        self.assertEqual(summary["covered_districts"], 3)
        self.assertEqual(summary["covered_neighborhoods"], 1)
        self.assertEqual(summary["investment_listings"], 1)
        self.assertEqual(summary["avg_sale_price"], 8_000_000_000)
        self.assertEqual(summary["avg_sale_psm"], 50_000_000)
        self.assertEqual(summary["avg_deposit"], 1_150_000_000)
        self.assertEqual(summary["avg_monthly_rent"], 15_000_000)
        self.assertEqual(summary["average_area"], 125.0)

        deals = {row["value"]: row for row in data["deal_type_breakdown"]}
        self.assertEqual(deals["sale"]["count"], 2)
        self.assertEqual(deals["rent"]["count"], 1)
        self.assertEqual(deals["full_mortgage"]["count"], 1)
        self.assertEqual(deals["sale"]["share"], 50.0)
        self.assertEqual(deals["sale"]["avg_sale_price"], 8_000_000_000)

        properties = {row["value"]: row for row in data["property_type_breakdown"]}
        self.assertEqual(properties["apartment"]["count"], 3)
        self.assertEqual(properties["house"]["count"], 1)
        self.assertEqual(properties["land"]["count"], 0)

        cities = {row["slug"]: row for row in data["city_ranking"]}
        self.assertEqual(cities["tehran"]["listing_count"], 3)
        self.assertEqual(cities["mashhad"]["listing_count"], 1)
        self.assertEqual(cities["tehran"]["avg_deposit"], 1_150_000_000)
        self.assertEqual(cities["tehran"]["name"], "تهران")

        provinces = {row["name"]: row for row in data["province_breakdown"]}
        self.assertEqual(provinces["تهران"]["listing_count"], 3)
        self.assertEqual(provinces["خراسان رضوی"]["listing_count"], 1)

        districts = data["district_ranking"]
        district_counts = {item["slug"]: item["listing_count"] for item in districts}
        self.assertEqual(district_counts, {"tehran-1": 2, "tehran-2": 1, "mashhad-1": 1})
        tehran_one = next(item for item in districts if item["slug"] == "tehran-1")
        self.assertEqual(tehran_one["label"], "منطقه ۱ - شمیران")

    def test_price_distribution_and_options(self):
        data = self.client.get(reverse("market-statistics")).data
        sale_bands = {row["key"]: row for row in data["price_distribution"]["sale_price"]["bands"]}
        self.assertEqual(data["price_distribution"]["sale_price"]["total"], 2)
        self.assertEqual(sale_bands["2b_5b"]["count"], 1)
        self.assertEqual(sale_bands["10b_20b"]["count"], 1)
        self.assertEqual(sale_bands["2b_5b"]["share"], 50.0)

        deposit_bands = {row["key"]: row for row in data["price_distribution"]["deposit"]["bands"]}
        self.assertEqual(data["price_distribution"]["deposit"]["total"], 2)
        self.assertEqual(deposit_bands["200m_500m"]["count"], 1)
        self.assertEqual(deposit_bands["1b_3b"]["count"], 1)

        options = data["options"]
        deal_options = {row["value"]: row["count"] for row in options["deal_types"]}
        self.assertEqual(deal_options, {"sale": 2, "rent": 1, "full_mortgage": 1})
        property_options = {row["value"]: row["count"] for row in options["property_types"]}
        self.assertEqual(property_options["apartment"], 3)
        self.assertEqual(property_options["house"], 1)
        city_options = {row["slug"]: row for row in options["cities"]}
        self.assertEqual(city_options["tehran"]["listing_count"], 3)
        self.assertEqual(len(options["provinces"]), 2)

    def test_filters_apply_to_all_sections(self):
        response = self.client.get(
            reverse("market-statistics"),
            {"deal_type": "sale", "property_type": "apartment"},
        )
        self.assertEqual(response.status_code, 200)
        data = response.data
        self.assertEqual(data["filters"]["deal_type"], "sale")
        self.assertEqual(data["filters"]["property_type"], "apartment")
        self.assertEqual(data["summary"]["active_listings"], 1)
        self.assertEqual(data["summary"]["covered_cities"], 1)
        self.assertEqual(data["summary"]["avg_sale_price"], 4_000_000_000)
        self.assertIsNone(data["summary"]["avg_deposit"])
        self.assertEqual(data["city_ranking"][0]["slug"], "tehran")
        # Options still show the full platform coverage.
        self.assertEqual(
            {row["value"]: row["count"] for row in data["options"]["deal_types"]}["rent"], 1
        )

        city_response = self.client.get(reverse("market-statistics"), {"city": "mashhad"})
        city_data = city_response.data
        self.assertEqual(city_data["summary"]["active_listings"], 1)
        self.assertEqual(city_data["summary"]["avg_sale_psm"], 60_000_000)

        province_response = self.client.get(
            reverse("market-statistics"), {"province": "خراسان رضوی"}
        )
        self.assertEqual(province_response.data["summary"]["active_listings"], 1)

    def test_monthly_trend_has_twelve_months_and_counts_current_month(self):
        data = self.client.get(reverse("market-statistics")).data
        trend = data["monthly_trend"]
        self.assertEqual(len(trend), 12)
        local_now = timezone.localtime(timezone.now())
        self.assertEqual(trend[-1]["month"], f"{local_now.year:04d}-{local_now.month:02d}")
        # 4 active + 1 expired active + 1 closed published this month;
        # pending and draft are excluded from the published-supply trend.
        self.assertEqual(trend[-1]["count"], 6)
        self.assertEqual(trend[-1]["sale"], 4)
        self.assertEqual(trend[-1]["rent"], 1)
        self.assertEqual(trend[-1]["full_mortgage"], 1)

        filtered = self.client.get(
            reverse("market-statistics"), {"deal_type": "rent"}
        ).data
        self.assertEqual(filtered["monthly_trend"][-1]["count"], 1)

    def test_monthly_trend_includes_previous_months_and_excludes_older(self):
        local_now = timezone.localtime(timezone.now())
        current_month = local_now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        previous_month = (current_month - timedelta(days=1)).replace(day=15, hour=12)
        older_than_window = (current_month - timedelta(days=400)).replace(day=15, hour=12)

        Listing.objects.create(
            title="رهن اجاره ماه قبل",
            deal_type=Listing.DealType.RENT,
            property_type=Listing.PropertyType.APARTMENT,
            owner=self.owner,
            city=self.tehran,
            district=self.tehran_district,
            area=80,
            deposit=100_000_000,
            monthly_rent=10_000_000,
            status=Listing.Status.CLOSED,
            published_at=previous_month,
        )
        Listing.objects.create(
            title="آگهی بسیار قدیمی",
            sale_price=1_000_000_000,
            owner=self.owner,
            city=self.tehran,
            district=self.tehran_district,
            area=50,
            status=Listing.Status.CLOSED,
            published_at=older_than_window,
        )

        data = self.client.get(reverse("market-statistics")).data
        trend = data["monthly_trend"]
        self.assertEqual(trend[-2]["month"], f"{previous_month.year:04d}-{previous_month.month:02d}")
        self.assertEqual(trend[-2]["count"], 1)
        self.assertEqual(trend[-2]["rent"], 1)
        self.assertEqual(sum(point["count"] for point in trend), 6 + 1)
        # Active-only summary is unaffected by closed listings.
        self.assertEqual(data["summary"]["active_listings"], 4)

    def test_invalid_filters_return_400(self):
        cases = [
            {"deal_type": "nope"},
            {"property_type": "nope"},
            {"city": "unknown-city"},
            {"province": "استان ناموجود"},
        ]
        for params in cases:
            with self.subTest(params=params):
                response = self.client.get(reverse("market-statistics"), params)
                self.assertEqual(response.status_code, 400)
                self.assertIn("detail", response.data)

    def test_empty_filter_result_graceful(self):
        city = City.objects.create(name="بندرعباس", slug="bandarabbas", province="هرمزگان")
        District.objects.create(city=city, number=1, name="مرکز", slug="bandarabbas-1")
        response = self.client.get(reverse("market-statistics"), {"city": "bandarabbas"})
        self.assertEqual(response.status_code, 200)
        data = response.data
        self.assertEqual(data["summary"]["active_listings"], 0)
        self.assertEqual(data["summary"]["avg_sale_price"], None)
        self.assertEqual(data["city_ranking"], [])
        self.assertEqual(data["price_distribution"]["sale_price"]["total"], 0)
        self.assertEqual(data["monthly_trend"][-1]["count"], 0)
