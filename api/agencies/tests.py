from django.test import TestCase
from django.urls import reverse

from accounts.models import User
from locations.models import City

from .models import Agency


class BranchAPITests(TestCase):
    def setUp(self):
        self.city = City.objects.create(name="تهران", slug="tehran")
        self.owner = User.objects.create_user(phone="09120001111", full_name="ایران ملک")
        self.partner_owner = User.objects.create_user(phone="09121234567", full_name="آژانس همکار")

        self.branch = Agency.objects.create(
            owner=self.owner,
            name="دفتر مرکزی ایران ملک",
            slug="central-office",
            license_number="HM-HQ-001",
            city=self.city,
            phone="02191000000",
            address="تهران، ولیعصر",
            status=Agency.Status.VERIFIED,
            is_own_branch=True,
            working_hours="شنبه تا پنجشنبه ۹ تا ۲۰",
            services=["خرید و فروش خانه و زمین", "رهن و اجاره"],
            latitude="35.74230",
            longitude="51.41060",
        )
        self.pending_branch = Agency.objects.create(
            owner=self.owner,
            name="شعبه در انتظار",
            slug="pending-branch",
            license_number="HM-BR-999",
            city=self.city,
            status=Agency.Status.PENDING,
            is_own_branch=True,
        )
        self.partner = Agency.objects.create(
            owner=self.partner_owner,
            name="املاک همکار",
            slug="partner-agency",
            license_number="PARTNER-001",
            city=self.city,
            status=Agency.Status.VERIFIED,
            is_own_branch=False,
        )

    def test_branches_list_only_verified_own_branches(self):
        response = self.client.get(reverse("branch-list"))

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual([item["slug"] for item in data], [self.branch.slug])
        branch = data[0]
        self.assertTrue(branch["is_own_branch"])
        self.assertEqual(branch["working_hours"], "شنبه تا پنجشنبه ۹ تا ۲۰")
        self.assertEqual(branch["services"], ["خرید و فروش خانه و زمین", "رهن و اجاره"])
        self.assertEqual(branch["active_listings_count"], 0)

    def test_branch_detail_is_public_for_verified_own_branch_only(self):
        ok_response = self.client.get(reverse("branch-detail", kwargs={"slug": self.branch.slug}))
        self.assertEqual(ok_response.status_code, 200)
        self.assertEqual(ok_response.json()["name"], self.branch.name)

        hidden_slugs = [self.pending_branch.slug, self.partner.slug, "missing-branch"]
        for slug in hidden_slugs:
            response = self.client.get(reverse("branch-detail", kwargs={"slug": slug}))
            self.assertEqual(response.status_code, 404)

    def test_agencies_list_excludes_own_branches(self):
        response = self.client.get(reverse("agency-list"))

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual([item["slug"] for item in data], [self.partner.slug])
        self.assertFalse(data[0]["is_own_branch"])
