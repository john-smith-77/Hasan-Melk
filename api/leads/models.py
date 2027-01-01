import secrets

from django.conf import settings
from django.db import models


class Lead(models.Model):
    class Type(models.TextChoices):
        CONTACT = "contact", "درخواست تماس"
        VIEWING = "viewing", "درخواست بازدید"

    class Status(models.TextChoices):
        NEW = "new", "جدید"
        CONTACTED = "contacted", "تماس گرفته شد"
        CLOSED = "closed", "بسته‌شده"

    listing = models.ForeignKey("listings.Listing", on_delete=models.CASCADE, related_name="leads")
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="sent_leads"
    )
    type = models.CharField("نوع درخواست", max_length=12, choices=Type.choices, default=Type.CONTACT)
    full_name = models.CharField("نام و نام خانوادگی", max_length=120)
    phone = models.CharField("شماره تماس", max_length=11)
    message = models.TextField("پیام", blank=True)
    preferred_date = models.DateField("تاریخ پیشنهادی بازدید", null=True, blank=True)
    preferred_time = models.CharField("بازه زمانی", max_length=20, blank=True)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.NEW, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "درخواست / لید"
        verbose_name_plural = "درخواست‌ها / لیدها"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "created_at"]),
        ]

    def __str__(self):
        return f"{self.full_name} - {self.listing.title}"


class ConsultationRequest(models.Model):
    class Topic(models.TextChoices):
        BUY = "buy", "خرید ملک"
        SELL = "sell", "فروش ملک"
        RENT = "rent", "رهن و اجاره"
        INVESTMENT = "investment", "سرمایه‌گذاری ملک"
        LEGAL = "legal", "حقوقی و اسناد"
        VALUATION = "valuation", "ارزیابی قیمت ملک"

    class Channel(models.TextChoices):
        PHONE = "phone", "تماس تلفنی"
        IN_PERSON = "in_person", "حضوری در شعبه"
        ONLINE = "online", "آنلاین / ویدئویی"

    class PreferredTime(models.TextChoices):
        ANY = "any", "فرقی ندارد"
        MORNING = "morning", "صبح (۹ تا ۱۲)"
        AFTERNOON = "afternoon", "بعدازظهر (۱۲ تا ۱۶)"
        EVENING = "evening", "عصر (۱۶ تا ۱۹)"

    class Status(models.TextChoices):
        NEW = "new", "جدید"
        CONTACTED = "contacted", "تماس گرفته شد"
        SCHEDULED = "scheduled", "زمان‌بندی شد"
        COMPLETED = "completed", "انجام شد"
        CANCELLED = "cancelled", "لغو شد"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="consultation_requests",
        verbose_name="کاربر",
    )
    full_name = models.CharField("نام و نام خانوادگی", max_length=120)
    phone = models.CharField("شماره تماس", max_length=11)
    topic = models.CharField("موضوع مشاوره", max_length=20, choices=Topic.choices, db_index=True)
    city = models.ForeignKey(
        "locations.City",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="consultation_requests",
        verbose_name="شهر",
    )
    preferred_channel = models.CharField(
        "روش مشاوره",
        max_length=12,
        choices=Channel.choices,
        default=Channel.PHONE,
    )
    preferred_time = models.CharField(
        "بازه زمانی مناسب",
        max_length=12,
        choices=PreferredTime.choices,
        default=PreferredTime.ANY,
    )
    preferred_date = models.DateField("تاریخ پیشنهادی", null=True, blank=True)
    budget = models.CharField("بودجه یا بازه قیمتی", max_length=120, blank=True)
    message = models.TextField("توضیحات درخواست", blank=True)
    status = models.CharField(
        "وضعیت",
        max_length=12,
        choices=Status.choices,
        default=Status.NEW,
        db_index=True,
    )
    admin_note = models.TextField("یادداشت کارشناس", blank=True)
    tracking_code = models.CharField("کد پیگیری", max_length=16, unique=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "درخواست مشاوره"
        verbose_name_plural = "درخواست‌های مشاوره"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "created_at"]),
        ]

    def save(self, *args, **kwargs):
        if not self.tracking_code:
            for _ in range(10):
                code = f"IRM-{secrets.token_hex(3).upper()}"
                if not ConsultationRequest.objects.filter(tracking_code=code).exists():
                    self.tracking_code = code
                    break
            else:
                self.tracking_code = f"IRM-{secrets.token_hex(5).upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.full_name} - {self.get_topic_display()} ({self.tracking_code})"


class SupportTicket(models.Model):
    class Category(models.TextChoices):
        ACCOUNT = "account", "حساب کاربری و ورود"
        LISTING = "listing", "ثبت و مدیریت آگهی"
        AGENCY = "agency", "آژانس و پروانه کسب"
        CONSULTATION = "consultation", "مشاوره و درخواست‌ها"
        REPORT = "report", "گزارش تخلف یا آگهی نامناسب"
        TECHNICAL = "technical", "مشکل فنی و نمایش سایت"
        SUGGESTION = "suggestion", "پیشنهاد و انتقاد"
        OTHER = "other", "سایر موضوع‌ها"

    class Status(models.TextChoices):
        NEW = "new", "جدید"
        IN_PROGRESS = "in_progress", "در حال بررسی"
        RESOLVED = "resolved", "پاسخ داده شد"
        CLOSED = "closed", "بسته‌شده"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="support_tickets",
        verbose_name="کاربر",
    )
    full_name = models.CharField("نام و نام خانوادگی", max_length=120)
    phone = models.CharField("شماره تماس", max_length=11)
    category = models.CharField("دسته‌بندی", max_length=20, choices=Category.choices, db_index=True)
    subject = models.CharField("موضوع تیکت", max_length=150)
    message = models.TextField("متن پیام")
    status = models.CharField(
        "وضعیت",
        max_length=12,
        choices=Status.choices,
        default=Status.NEW,
        db_index=True,
    )
    admin_note = models.TextField("یادداشت و پاسخ کارشناس", blank=True)
    tracking_code = models.CharField("کد پیگیری", max_length=16, unique=True, editable=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "تیکت پشتیبانی"
        verbose_name_plural = "تیکت‌های پشتیبانی"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["status", "created_at"]),
            models.Index(fields=["category", "status"]),
        ]

    def save(self, *args, **kwargs):
        if not self.tracking_code:
            for _ in range(10):
                code = f"SUP-{secrets.token_hex(3).upper()}"
                if not SupportTicket.objects.filter(tracking_code=code).exists():
                    self.tracking_code = code
                    break
            else:
                self.tracking_code = f"SUP-{secrets.token_hex(5).upper()}"
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.full_name} - {self.subject} ({self.tracking_code})"
