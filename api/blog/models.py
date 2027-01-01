import math
import uuid
from pathlib import Path

from django.db import models
from django.utils import timezone
from django.utils.text import slugify


def blog_cover_path(instance: "BlogPost", filename: str) -> str:
    ext = Path(filename).suffix.lower() or ".jpg"
    folder = instance.slug or "post"
    return f"blog/{folder}/{uuid.uuid4().hex}{ext}"


def clean_tags(raw) -> list[str]:
    """Normalize a list (or comma separated string) of tags into a unique list."""
    if raw is None:
        return []
    if isinstance(raw, str):
        raw = raw.replace("،", ",").split(",")
    tags: list[str] = []
    seen: set[str] = set()
    for item in raw:
        if item is None:
            continue
        value = " ".join(str(item).split()).strip(" #،,")
        if not value:
            continue
        value = value[:40]
        key = value.casefold()
        if key in seen:
            continue
        seen.add(key)
        tags.append(value)
        if len(tags) >= 8:
            break
    return tags


def estimate_read_time(content: str) -> int:
    words = len((content or "").split())
    return max(2, math.ceil(words / 180))


class BlogPost(models.Model):
    class Category(models.TextChoices):
        MARKET = "market", "تحلیل بازار مسکن"
        BUYING = "buying", "راهنمای خرید"
        RENTING = "renting", "رهن و اجاره"
        INVESTMENT = "investment", "سرمایه‌گذاری"
        LEGAL = "legal", "حقوقی و اسناد"
        HOME = "home", "خانه و زندگی"
        NEWS = "news", "اخبار ایران ملک"

    class Status(models.TextChoices):
        DRAFT = "draft", "پیش‌نویس"
        PUBLISHED = "published", "منتشرشده"

    title = models.CharField("عنوان مقاله", max_length=180)
    slug = models.SlugField("نامک", max_length=200, unique=True, allow_unicode=True, blank=True)
    category = models.CharField(
        "دسته‌بندی", max_length=16, choices=Category.choices, default=Category.MARKET, db_index=True
    )
    excerpt = models.CharField("خلاصه مقاله", max_length=320, blank=True)
    content = models.TextField("متن مقاله")
    cover_image = models.ImageField(
        "تصویر کاور", upload_to=blog_cover_path, blank=True, null=True
    )
    cover_alt = models.CharField("متن جایگزین تصویر", max_length=200, blank=True)
    author_name = models.CharField("نام نویسنده", max_length=120, default="تحریریه ایران ملک")
    author_role = models.CharField(
        "سمت نویسنده", max_length=120, blank=True, default="کارشناس محتوای مسکن"
    )
    tags = models.JSONField("برچسب‌ها", default=list, blank=True)
    read_time_minutes = models.PositiveSmallIntegerField("زمان مطالعه (دقیقه)", null=True, blank=True)
    status = models.CharField(
        "وضعیت", max_length=12, choices=Status.choices, default=Status.DRAFT, db_index=True
    )
    is_featured = models.BooleanField("مقاله ویژه", default=False, db_index=True)
    published_at = models.DateTimeField("تاریخ انتشار", null=True, blank=True, db_index=True)
    views_count = models.PositiveIntegerField("تعداد بازدید", default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "مقاله بلاگ"
        verbose_name_plural = "مقالات بلاگ"
        ordering = ["-is_featured", "-published_at", "-created_at"]
        indexes = [
            models.Index(fields=["status", "published_at"]),
            models.Index(fields=["category", "status", "published_at"]),
        ]

    def __str__(self):
        return self.title

    @property
    def is_published(self) -> bool:
        return bool(
            self.status == self.Status.PUBLISHED
            and self.published_at
            and self.published_at <= timezone.now()
        )

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.title, allow_unicode=True)[:150] or "blog-post"
            slug = base
            counter = 2
            while BlogPost.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base}-{counter}"
                counter += 1
            self.slug = slug
        self.tags = clean_tags(self.tags)
        if not (self.excerpt or "").strip():
            plain = " ".join((self.content or "").replace("#", " ").replace(">", " ").split())
            self.excerpt = plain[:200].rstrip() + ("…" if len(plain) > 200 else "")
        if not self.read_time_minutes:
            self.read_time_minutes = estimate_read_time(self.content)
        if self.status == self.Status.PUBLISHED and self.published_at is None:
            self.published_at = timezone.now()
        super().save(*args, **kwargs)
