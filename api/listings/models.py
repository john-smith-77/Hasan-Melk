import uuid
from pathlib import Path

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Q
from django.utils import timezone
from django.utils.text import slugify


def listing_image_path(instance: "ListingMedia", filename: str) -> str:
    ext = Path(filename).suffix.lower() or ".jpg"
    return f"listings/{instance.listing_id}/{uuid.uuid4().hex}{ext}"


class Listing(models.Model):
    class DealType(models.TextChoices):
        SALE = "sale", "خرید و فروش"
        RENT = "rent", "رهن و اجاره"
        FULL_MORTGAGE = "full_mortgage", "رهن کامل"

    class PropertyType(models.TextChoices):
        APARTMENT = "apartment", "آپارتمان"
        HOUSE = "house", "ویلا و خانه"
        LAND = "land", "زمین"
        COMMERCIAL = "commercial", "مغازه و تجاری"
        OFFICE = "office", "اداری"

    class Status(models.TextChoices):
        DRAFT = "draft", "پیش‌نویس"
        PENDING = "pending", "در انتظار تأیید"
        ACTIVE = "active", "فعال"
        REJECTED = "rejected", "ردشده"
        CLOSED = "closed", "بسته‌شده"
        ARCHIVED = "archived", "بایگانی"

    class Closure(models.TextChoices):
        SOLD = "sold", "فروش رفت"
        RENTED = "rented", "اجاره رفت"

    class DocumentType(models.TextChoices):
        SINGLE_PAGE = "single_page", "سند تک‌برگ"
        OLD_DEED = "old_deed", "سند منگوله‌دار"
        CONTRACT = "contract", "قولنامه‌ای"
        LEASEHOLD = "leasehold", "اوقافی / اجاره‌ای"
        UNKNOWN = "unknown", "نامشخص"

    class Renovation(models.TextChoices):
        NEW = "new", "نوساز"
        RENOVATED = "renovated", "بازسازی‌شده"
        NORMAL = "normal", "معمولی"
        NEEDS_WORK = "needs_work", "نیاز به بازسازی"

    class VerificationLevel(models.TextChoices):
        NONE = "none", "تأییدنشده"
        PHONE = "phone", "شماره تأییدشده"
        LICENSE = "license", "پروانه آژانس تأییدشده"
        DOCUMENT = "document", "مدرک مالکیت بررسی‌شده"

    title = models.CharField("عنوان آگهی", max_length=160)
    slug = models.SlugField("نامک", max_length=190, unique=True, allow_unicode=True, blank=True)
    description = models.TextField("توضیحات", blank=True)

    deal_type = models.CharField("نوع معامله", max_length=20, choices=DealType.choices, db_index=True)
    property_type = models.CharField(
        "نوع ملک", max_length=20, choices=PropertyType.choices, db_index=True
    )

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="listings",
        verbose_name="ثبت‌کننده",
    )
    agency = models.ForeignKey(
        "agencies.Agency",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="listings",
        verbose_name="آژانس",
    )

    city = models.ForeignKey("locations.City", on_delete=models.PROTECT, related_name="listings")
    district = models.ForeignKey("locations.District", on_delete=models.PROTECT, related_name="listings")
    neighborhood = models.ForeignKey(
        "locations.Neighborhood",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="listings",
    )
    address = models.CharField(
        "نشانی دقیق (محرمانه)", max_length=255, blank=True,
        help_text="این نشانی هرگز به‌صورت عمومی نمایش داده نمی‌شود.",
    )
    latitude = models.DecimalField(
        "عرض جغرافیایی (تقریبی)", max_digits=9, decimal_places=5, null=True, blank=True
    )
    longitude = models.DecimalField(
        "طول جغرافیایی (تقریبی)", max_digits=9, decimal_places=5, null=True, blank=True
    )

    area = models.PositiveIntegerField(
        "متراژ", validators=[MinValueValidator(1), MaxValueValidator(100000)]
    )
    land_area = models.PositiveIntegerField("متراژ زمین", null=True, blank=True)
    bedrooms = models.PositiveSmallIntegerField(
        "تعداد خواب", null=True, blank=True, validators=[MaxValueValidator(20)]
    )
    bathrooms = models.PositiveSmallIntegerField(
        "تعداد سرویس", null=True, blank=True, validators=[MaxValueValidator(20)]
    )
    floor = models.SmallIntegerField(
        "طبقه", null=True, blank=True, validators=[MinValueValidator(-3), MaxValueValidator(100)]
    )
    total_floors = models.PositiveSmallIntegerField("تعداد طبقات", null=True, blank=True)
    units_per_floor = models.PositiveSmallIntegerField("واحد در هر طبقه", null=True, blank=True)
    build_year = models.PositiveSmallIntegerField(
        "سال ساخت", null=True, blank=True,
        validators=[MinValueValidator(1300), MaxValueValidator(1420)],
    )

    has_parking = models.BooleanField("پارکینگ", default=False)
    has_elevator = models.BooleanField("آسانسور", default=False)
    has_storage = models.BooleanField("انباری", default=False)
    has_balcony = models.BooleanField("بالکن", default=False)
    renovation = models.CharField(
        "وضعیت بازسازی", max_length=16, choices=Renovation.choices, blank=True
    )
    document_type = models.CharField(
        "نوع سند", max_length=16, choices=DocumentType.choices, blank=True
    )
    amenities = models.JSONField("امکانات", default=list, blank=True)

    sale_price = models.BigIntegerField(
        "قیمت فروش (تومان)", null=True, blank=True, validators=[MinValueValidator(0)]
    )
    deposit = models.BigIntegerField(
        "ودیعه / رهن (تومان)", null=True, blank=True, validators=[MinValueValidator(0)]
    )
    monthly_rent = models.BigIntegerField(
        "اجاره ماهانه (تومان)", null=True, blank=True, validators=[MinValueValidator(0)]
    )
    negotiable = models.BooleanField("قابل مذاکره", default=False)

    status = models.CharField(
        "وضعیت", max_length=12, choices=Status.choices, default=Status.DRAFT, db_index=True
    )
    closure = models.CharField("نتیجه", max_length=10, choices=Closure.choices, blank=True)
    rejection_reason = models.CharField("دلیل رد", max_length=500, blank=True)
    verification_level = models.CharField(
        "سطح تأیید", max_length=12, choices=VerificationLevel.choices, default=VerificationLevel.NONE
    )
    is_featured = models.BooleanField("آگهی ویژه", default=False, db_index=True)
    is_investment = models.BooleanField("فرصت سرمایه‌گذاری", default=False, db_index=True)
    investment_price_good = models.BooleanField("قیمت مناسب برای سرمایه‌گذاری", default=False)
    investment_growth_potential = models.BooleanField("پتانسیل رشد قیمت", default=False)
    investment_note = models.CharField("تحلیل سرمایه‌گذاری", max_length=300, blank=True)
    submitted_at = models.DateTimeField("تاریخ ارسال", null=True, blank=True)
    published_at = models.DateTimeField("تاریخ انتشار", null=True, blank=True, db_index=True)
    expires_at = models.DateTimeField("تاریخ انقضا", null=True, blank=True, db_index=True)
    closed_at = models.DateTimeField("تاریخ بسته‌شدن", null=True, blank=True)

    views_count = models.PositiveIntegerField("تعداد بازدید", default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "آگهی ملک"
        verbose_name_plural = "آگهی‌های ملک"
        ordering = ["-is_featured", "-published_at", "-created_at"]
        indexes = [
            models.Index(fields=["status", "published_at"]),
            models.Index(fields=["status", "deal_type", "property_type"]),
            models.Index(fields=["city", "district", "deal_type"]),
            models.Index(fields=["status", "expires_at"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(area__gte=1), name="listing_area_positive"
            ),
        ]

    def __str__(self):
        return self.title

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.title, allow_unicode=True)[:120] or "listing"
            slug = base
            counter = 2
            while Listing.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base}-{counter}"
                counter += 1
            self.slug = slug
        super().save(*args, **kwargs)

    @property
    def is_expired(self) -> bool:
        return bool(self.expires_at and self.expires_at <= timezone.now())

    @property
    def publicly_visible(self) -> bool:
        return self.status == self.Status.ACTIVE and not self.is_expired

    @property
    def cover_image(self) -> "ListingMedia | None":
        media = list(self.media.all())
        if not media:
            return None
        for item in media:
            if item.is_cover:
                return item
        return media[0]

    @property
    def price_per_sqm(self) -> int | None:
        if not self.area:
            return None
        if self.deal_type == self.DealType.SALE and self.sale_price:
            return self.sale_price // self.area
        if self.deal_type in {self.DealType.RENT, self.DealType.FULL_MORTGAGE} and self.deposit:
            return self.deposit // self.area
        return None


class ListingMedia(models.Model):
    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name="media")
    image = models.ImageField("تصویر", upload_to=listing_image_path)
    is_cover = models.BooleanField("تصویر اصلی", default=False)
    order = models.PositiveSmallIntegerField("ترتیب", default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "تصویر آگهی"
        verbose_name_plural = "تصاویر آگهی"
        ordering = ["-is_cover", "order", "id"]

    def __str__(self):
        return f"تصویر {self.listing_id}"


class Favorite(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="favorites"
    )
    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name="favorites")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "علاقه‌مندی"
        verbose_name_plural = "علاقه‌مندی‌ها"
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["user", "listing"], name="unique_user_favorite")
        ]


class SavedSearch(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="saved_searches"
    )
    title = models.CharField("عنوان", max_length=160)
    query = models.CharField("پارامترهای جستجو", max_length=1000, blank=True)
    alerts_enabled = models.BooleanField("اعلان آگهی‌های جدید", default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "جستجوی ذخیره‌شده"
        verbose_name_plural = "جستجوهای ذخیره‌شده"
        ordering = ["-created_at"]

    def __str__(self):
        return self.title


class Report(models.Model):
    class Reason(models.TextChoices):
        FAKE = "fake", "آگهی غیرواقعی یا تکراری"
        SOLD = "sold", "ملک دیگر موجود نیست"
        WRONG_INFO = "wrong_info", "اطلاعات یا قیمت نادرست"
        OFFENSIVE = "offensive", "محتوای نامناسب"
        OTHER = "other", "سایر موارد"

    class Status(models.TextChoices):
        NEW = "new", "جدید"
        REVIEWED = "reviewed", "بررسی‌شده"
        DISMISSED = "dismissed", "رد گزارش"

    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name="reports")
    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="reports"
    )
    reason = models.CharField("دلیل گزارش", max_length=20, choices=Reason.choices)
    description = models.TextField("توضیحات", blank=True)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.NEW, db_index=True)
    admin_note = models.CharField("یادداشت ادمین", max_length=500, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="reviewed_reports"
    )

    class Meta:
        verbose_name = "گزارش تخلف"
        verbose_name_plural = "گزارش‌های تخلف"
        ordering = ["-created_at"]


class ModerationLog(models.Model):
    listing = models.ForeignKey(
        Listing, on_delete=models.SET_NULL, null=True, blank=True, related_name="moderation_logs"
    )
    agency = models.ForeignKey(
        "agencies.Agency", on_delete=models.SET_NULL, null=True, blank=True, related_name="moderation_logs"
    )
    report = models.ForeignKey(
        Report, on_delete=models.SET_NULL, null=True, blank=True, related_name="logs"
    )
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name="moderation_actions"
    )
    action = models.CharField("اقدام", max_length=40)
    note = models.CharField("یادداشت", max_length=500, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "لاگ بازبینی"
        verbose_name_plural = "لاگ‌های بازبینی"
        ordering = ["-created_at"]
