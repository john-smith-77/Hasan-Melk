import json
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from django.utils import timezone

from locations.models import City

from .models import ConsultationRequest


class ConsultationAPITests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.city = City.objects.create(name="تهران", slug="tehran", province="تهران")
        cls.staff = get_user_model().objects.create_user(
            phone="09120000000",
            password="admin12345",
            full_name="مدیر ایران ملک",
            is_staff=True,
        )
        cls.member = get_user_model().objects.create_user(
            phone="09122222222",
            password="member12345",
            full_name="کاربر عادی",
        )

    def valid_payload(self, **overrides):
        payload = {
            "full_name": "سارا احمدی",
            "phone": "0912-345-6789",
            "topic": "buy",
            "city_id": self.city.pk,
            "preferred_channel": "phone",
            "preferred_time": "evening",
            "preferred_date": str(timezone.localdate() + timedelta(days=1)),
            "budget": "تا ۵ میلیارد تومان",
            "message": "دنبال آپارتمان دوخوابه نزدیک مترو در تهران هستم.",
        }
        payload.update(overrides)
        return payload

    def test_create_consultation_request(self):
        response = self.client.post(reverse("consultations"), self.valid_payload(), format="json")
        self.assertEqual(response.status_code, 201)
        data = response.data
        self.assertIn("tracking_code", data["consultation"])
        self.assertTrue(data["consultation"]["tracking_code"].startswith("IRM-"))
        self.assertEqual(data["consultation"]["phone"], "09123456789")
        self.assertEqual(data["consultation"]["city_name"], "تهران")
        self.assertEqual(data["consultation"]["status"], "new")
        self.assertIn(data["consultation"]["tracking_code"], data["detail"])
        request = ConsultationRequest.objects.get()
        self.assertEqual(request.topic, ConsultationRequest.Topic.BUY)
        self.assertIsNone(request.user)

    def test_create_links_logged_in_user(self):
        self.client.force_login(self.member)
        response = self.client.post(
            reverse("consultations"),
            self.valid_payload(phone="09122222222", message=""),
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        request = ConsultationRequest.objects.get()
        self.assertEqual(request.user, self.member)

    def test_validation_errors(self):
        response = self.client.post(
            reverse("consultations"),
            self.valid_payload(
                full_name="ا",
                phone="12345",
                topic="unknown",
                city_id=999999,
                preferred_date=str(timezone.localdate() - timedelta(days=1)),
            ),
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        for field in ("full_name", "phone", "topic", "city_id", "preferred_date"):
            self.assertIn(field, response.data["errors"])
        short_message = self.client.post(
            reverse("consultations"),
            self.valid_payload(message="کم"),
            format="json",
        )
        self.assertEqual(short_message.status_code, 400)
        self.assertIn("message", short_message.data["errors"])
        self.assertEqual(ConsultationRequest.objects.count(), 0)

    def test_duplicate_recent_request_rejected(self):
        first = self.client.post(reverse("consultations"), self.valid_payload(), format="json")
        self.assertEqual(first.status_code, 201)
        second = self.client.post(reverse("consultations"), self.valid_payload(), format="json")
        self.assertEqual(second.status_code, 400)
        self.assertEqual(ConsultationRequest.objects.count(), 1)

    def test_meta_options(self):
        response = self.client.get(reverse("consultations-meta"))
        self.assertEqual(response.status_code, 200)
        values = [item["value"] for item in response.data["topics"]]
        self.assertIn("buy", values)
        self.assertIn("investment", values)
        self.assertIn("valuation", values)
        self.assertEqual(len(response.data["channels"]), 3)
        self.assertIn("response_time", response.data)
        self.assertIn("support_phone", response.data)

    def test_admin_list_update_and_permissions(self):
        self.client.post(reverse("consultations"), self.valid_payload(), format="json")
        request = ConsultationRequest.objects.get()

        self.client.force_login(self.member)
        self.assertEqual(self.client.get(reverse("consultations")).status_code, 403)
        forbidden = self.client.patch(
            reverse("consultation-detail", args=[request.pk]),
            {"status": "completed"},
            format="json",
        )
        self.assertEqual(forbidden.status_code, 403)
        self.client.logout()

        self.client.force_login(self.staff)
        listing = self.client.get(reverse("consultations"), {"status": "new"})
        self.assertEqual(listing.status_code, 200)
        self.assertEqual(listing.data["count"], 1)
        self.assertEqual(listing.data["counts"]["new"], 1)
        self.assertEqual(listing.data["results"][0]["tracking_code"], request.tracking_code)

        updated = self.client.patch(
            reverse("consultation-detail", args=[request.pk]),
            json.dumps(
                {
                    "status": "scheduled",
                    "admin_note": "تماس گرفته شد و جلسه حضوری هماهنگ شد.",
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(updated.status_code, 200, updated.data)
        self.assertEqual(updated.data["consultation"]["status"], "scheduled")
        self.assertEqual(
            updated.data["consultation"]["admin_note"],
            "تماس گرفته شد و جلسه حضوری هماهنگ شد.",
        )

        empty = self.client.get(reverse("consultations"), {"status": "new"})
        self.assertEqual(empty.data["count"], 0)
        self.assertEqual(empty.data["counts"]["scheduled"], 1)

    def test_admin_list_search_and_invalid_filters(self):
        self.client.post(reverse("consultations"), self.valid_payload(), format="json")
        self.client.force_login(self.staff)

        searched = self.client.get(reverse("consultations"), {"status": "", "q": "سارا"})
        self.assertEqual(searched.status_code, 200)
        self.assertEqual(searched.data["count"], 1)

        bad_status = self.client.get(reverse("consultations"), {"status": "nope"})
        self.assertEqual(bad_status.status_code, 400)
        bad_topic = self.client.get(reverse("consultations"), {"status": "", "topic": "nope"})
        self.assertEqual(bad_topic.status_code, 400)
