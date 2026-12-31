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
