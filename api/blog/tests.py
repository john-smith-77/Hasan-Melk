import json
import shutil
import tempfile
from datetime import timedelta
from io import BytesIO

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from django.urls import reverse
from django.utils import timezone
from PIL import Image

from .models import BlogPost


def make_png(name="cover.png"):
    buffer = BytesIO()
    Image.new("RGB", (40, 30), (225, 29, 46)).save(buffer, format="PNG")
    return SimpleUploadedFile(name, buffer.getvalue(), content_type="image/png")


VALID_CONTENT = (
    "## مقدمه\n\n"
    "خرید خانه یکی از مهم‌ترین تصمیم‌های زندگی هر خانواده است و بررسی دقیق اطلاعات ملک "
    "پیش از پرداخت بیعانه اهمیت زیادی دارد.\n\n"
    "- بررسی سند مالکیت\n"
    "- بازدید حضوری از ملک\n"
    "- استعلام قیمت منطقه\n"
)


class BlogAPITests(TestCase):
    @classmethod
    def setUpClass(cls):
        cls._media_root = tempfile.mkdtemp(prefix="iranmalek-blog-tests-")
        cls._media_override = override_settings(MEDIA_ROOT=cls._media_root)
        cls._media_override.enable()
        super().setUpClass()

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        cls._media_override.disable()
        shutil.rmtree(cls._media_root, ignore_errors=True)

    @classmethod
    def setUpTestData(cls):
        cls.now = timezone.now()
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

        def make(title, **kwargs):
            defaults = dict(
                category=BlogPost.Category.MARKET,
                content=VALID_CONTENT,
                status=BlogPost.Status.PUBLISHED,
                published_at=cls.now - timedelta(days=3),
            )
            defaults.update(kwargs)
            return BlogPost.objects.create(title=title, **defaults)

        cls.featured = make(
            "راهنمای خرید آپارتمان در تهران",
            category=BlogPost.Category.BUYING,
            tags=["خرید آپارتمان", "تهران"],
            is_featured=True,
            published_at=cls.now - timedelta(days=2),
            views_count=10,
        )
        cls.renting = make(
            "رهن کامل یا رهن و اجاره",
            category=BlogPost.Category.RENTING,
            tags=["رهن کامل"],
            content=VALID_CONTENT + "\nودیعه و اجاره ماهانه را با دقت مقایسه کنید.",
            published_at=cls.now - timedelta(days=5),
        )
        cls.buying_new = make(
            "سرمایه‌گذاری در ملک و بررسی سند",
            category=BlogPost.Category.BUYING,
            tags=["سرمایه‌گذاری"],
            published_at=cls.now - timedelta(days=1),
        )
        cls.draft = make(
            "مقاله در حال نگارش",
            category=BlogPost.Category.BUYING,
            status=BlogPost.Status.DRAFT,
            published_at=None,
        )
        cls.future = make(
            "مقاله زمان‌بندی‌شده آینده",
            category=BlogPost.Category.NEWS,
            published_at=cls.now + timedelta(days=1),
        )

    def test_public_list_only_published_and_ordered(self):
        response = self.client.get(reverse("blog-list"))
        self.assertEqual(response.status_code, 200)
        data = response.data
        self.assertEqual(data["count"], 3)
        self.assertEqual(
            [item["slug"] for item in data["results"]],
            [self.featured.slug, self.buying_new.slug, self.renting.slug],
        )
        self.assertEqual(data["filters"], {"category": None, "q": "", "tag": ""})
        first = data["results"][0]
        self.assertEqual(first["category_label"], "راهنمای خرید")
        self.assertNotIn("content", first)
        self.assertTrue(first["excerpt"])
        self.assertTrue(first["tags"])

    def test_public_list_filters_search_and_errors(self):
        by_category = self.client.get(reverse("blog-list"), {"category": "buying"})
        self.assertEqual(by_category.status_code, 200)
        self.assertEqual(by_category.data["count"], 2)
        self.assertEqual(by_category.data["filters"]["category"], "buying")

        by_tag = self.client.get(reverse("blog-list"), {"tag": "تهران"})
        self.assertEqual(by_tag.data["count"], 1)
        self.assertEqual(by_tag.data["results"][0]["slug"], self.featured.slug)

        by_search = self.client.get(reverse("blog-list"), {"q": "ودیعه"})
        self.assertEqual(by_search.data["count"], 1)
        self.assertEqual(by_search.data["results"][0]["slug"], self.renting.slug)
        self.assertEqual(by_search.data["filters"]["q"], "ودیعه")

        only_featured = self.client.get(reverse("blog-list"), {"featured": "true"})
        self.assertEqual(only_featured.data["count"], 1)
        self.assertTrue(only_featured.data["results"][0]["is_featured"])

        non_featured = self.client.get(reverse("blog-list"), {"featured": "false"})
        self.assertEqual(non_featured.data["count"], 2)
        self.assertFalse(any(item["is_featured"] for item in non_featured.data["results"]))

        invalid_category = self.client.get(reverse("blog-list"), {"category": "unknown"})
        self.assertEqual(invalid_category.status_code, 400)
        self.assertIn("detail", invalid_category.data)

        invalid_featured = self.client.get(reverse("blog-list"), {"featured": "maybe"})
        self.assertEqual(invalid_featured.status_code, 400)
        self.assertIn("detail", invalid_featured.data)

    def test_public_detail_increments_views_and_returns_related(self):
        url = reverse("blog-detail", args=[self.renting.slug])
        first = self.client.get(url)
        self.assertEqual(first.status_code, 200)
        self.assertEqual(first.data["views_count"], 1)
        self.assertIn("ودیعه و اجاره ماهانه", first.data["content"])
        self.assertEqual(len(first.data["related"]), 2)
        related_slugs = {item["slug"] for item in first.data["related"]}
        self.assertNotIn(self.renting.slug, related_slugs)
        self.assertEqual(related_slugs, {self.featured.slug, self.buying_new.slug})

        second = self.client.get(url)
        self.assertEqual(second.data["views_count"], 2)
        self.renting.refresh_from_db()
        self.assertEqual(self.renting.views_count, 2)

        same_category = self.client.get(reverse("blog-detail", args=[self.featured.slug]))
        self.assertEqual(
            {item["slug"] for item in same_category.data["related"]},
            {self.buying_new.slug, self.renting.slug},
        )

        self.assertEqual(self.client.get(reverse("blog-detail", args=[self.draft.slug])).status_code, 404)
        self.assertEqual(self.client.get(reverse("blog-detail", args=["missing-post"])).status_code, 404)

    def test_meta_counts_categories_and_tags(self):
        response = self.client.get(reverse("blog-meta"))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total"], 3)
        categories = {item["value"]: item for item in response.data["categories"]}
        self.assertEqual(categories["buying"]["count"], 2)
        self.assertEqual(categories["renting"]["count"], 1)
        self.assertEqual(categories["news"]["count"], 0)
        self.assertEqual(len(response.data["categories"]), len(BlogPost.Category.choices))
        tags = {item["value"]: item["count"] for item in response.data["tags"]}
        self.assertEqual(tags["تهران"], 1)
        self.assertEqual(tags["رهن کامل"], 1)

    def test_admin_permissions_and_list(self):
        url = reverse("blog-admin-list")
        self.assertEqual(self.client.get(url).status_code, 403)
        self.assertEqual(
            self.client.post(url, {"title": "مقاله تست", "content": VALID_CONTENT}).status_code,
            403,
        )
        self.client.force_login(self.member)
        self.assertEqual(self.client.get(url).status_code, 403)
        self.assertEqual(
            self.client.patch(
                reverse("blog-admin-detail", args=[self.draft.pk]),
                json.dumps({"title": "تغییر غیرمجاز"}),
                content_type="application/json",
            ).status_code,
            403,
        )
        self.client.logout()

        self.client.force_login(self.staff)
        listing = self.client.get(url)
        self.assertEqual(listing.status_code, 200)
        self.assertEqual(listing.data["count"], 5)
        self.assertEqual(listing.data["counts"], {"draft": 1, "published": 4, "all": 5})

        drafts = self.client.get(url, {"status": "draft"})
        self.assertEqual(drafts.data["count"], 1)
        self.assertEqual(drafts.data["results"][0]["slug"], self.draft.slug)

        searched = self.client.get(url, {"status": "all", "q": "ودیعه"})
        self.assertEqual(searched.data["count"], 1)
        self.assertEqual(searched.data["results"][0]["slug"], self.renting.slug)

        self.assertEqual(self.client.get(url, {"status": "invalid"}).status_code, 400)
        self.assertEqual(self.client.get(url, {"category": "invalid"}).status_code, 400)

    def test_admin_create_and_validation(self):
        self.client.force_login(self.staff)
        payload = {
            "title": "راهنمای کامل رهن و اجاره در ایران",
            "category": "renting",
            "content": VALID_CONTENT * 2,
            "tags": ["رهن", "اجاره", "رهن", "  اجاره  "],
            "status": "published",
            "is_featured": True,
            "author_name": "سارا محمدی",
            "author_role": "کارشناس مسکن",
        }
        response = self.client.post(
            reverse("blog-admin-list"), json.dumps(payload), content_type="application/json"
        )
        self.assertEqual(response.status_code, 201, response.data)
        post = response.data["post"]
        self.assertEqual(post["category_label"], "رهن و اجاره")
        self.assertEqual(post["tags"], ["رهن", "اجاره"])
        self.assertTrue(post["slug"])
        self.assertTrue(post["published_at"])
        self.assertGreaterEqual(post["read_time_minutes"], 2)
        self.assertTrue(post["excerpt"])
        self.assertEqual(post["status"], "published")

        # Duplicate title gets a unique slug suffix.
        duplicate = self.client.post(
            reverse("blog-admin-list"),
            json.dumps({**payload, "status": "draft", "is_featured": False}),
            content_type="application/json",
        )
        self.assertEqual(duplicate.status_code, 201, duplicate.data)
        self.assertNotEqual(duplicate.data["post"]["slug"], post["slug"])
        self.assertIsNone(duplicate.data["post"]["published_at"])

        invalid = self.client.post(
            reverse("blog-admin-list"),
            json.dumps(
                {
                    "title": "کم",
                    "category": "unknown",
                    "content": "خیلی کوتاه",
                    "status": "unknown",
                    "read_time_minutes": 500,
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(invalid.status_code, 400)
        errors = invalid.data["errors"]
        for field in ("title", "category", "content", "status", "read_time_minutes"):
            self.assertIn(field, errors)
        self.assertEqual(BlogPost.objects.count(), 7)

    def test_admin_create_with_cover_and_update_remove(self):
        self.client.force_login(self.staff)
        create = self.client.post(
            reverse("blog-admin-list"),
            {
                "title": "مقاله با تصویر کاور اختصاصی",
                "category": "home",
                "content": VALID_CONTENT * 2,
                "tags": "چیدمان، خانه",
                "status": "draft",
                "cover_image": make_png(),
                "cover_alt": "تصویر نمونه",
            },
        )
        self.assertEqual(create.status_code, 201, create.data)
        post = create.data["post"]
        self.assertTrue(post["cover_image"].startswith("/media/blog/"))
        self.assertEqual(post["tags"], ["چیدمان", "خانه"])
        post_id = post["id"]

        patched = self.client.patch(
            reverse("blog-admin-detail", args=[post_id]),
            json.dumps(
                {
                    "title": "عنوان ویرایش‌شده مقاله",
                    "content": VALID_CONTENT * 2,
                    "status": "published",
                    "is_featured": True,
                }
            ),
            content_type="application/json",
        )
        self.assertEqual(patched.status_code, 200, patched.data)
        updated = patched.data["post"]
        self.assertEqual(updated["title"], "عنوان ویرایش‌شده مقاله")
        self.assertEqual(updated["status"], "published")
        self.assertTrue(updated["published_at"])
        self.assertTrue(updated["is_featured"])
        self.assertEqual(updated["slug"], post["slug"])
        self.assertTrue(updated["cover_image"])

        removed = self.client.patch(
            reverse("blog-admin-detail", args=[post_id]),
            json.dumps({"remove_cover": True, "status": "draft"}),
            content_type="application/json",
        )
        self.assertEqual(removed.status_code, 200, removed.data)
        self.assertIsNone(removed.data["post"]["cover_image"])
        self.assertEqual(removed.data["post"]["status"], "draft")

        invalid_patch = self.client.patch(
            reverse("blog-admin-detail", args=[post_id]),
            json.dumps({"content": "کوتاه"}),
            content_type="application/json",
        )
        self.assertEqual(invalid_patch.status_code, 400)
        self.assertIn("content", invalid_patch.data["errors"])
        self.assertEqual(
            self.client.patch(
                reverse("blog-admin-detail", args=[999999]),
                json.dumps({"title": "مقاله ناموجود"}),
                content_type="application/json",
            ).status_code,
            404,
        )

        deleted = self.client.delete(reverse("blog-admin-detail", args=[post_id]))
        self.assertEqual(deleted.status_code, 204)
        self.assertFalse(BlogPost.objects.filter(pk=post_id).exists())
