from django.conf import settings
from django.db import models
from django.utils import timezone
from django.utils.text import slugify


class Agency(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "در انتظار تأیید"
        VERIFIED = "verified", "تأییدشده"
        REJECTED = "rejected", "ردشده"
        SUSPENDED = "suspended", "معلق"

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="owned_agencies",
        verbose_name="مالک حساب",
    )
    name = models.CharField("نام آژانس", max_length=120)
    slug = models.SlugField("نامک", max_length=140, unique=True, allow_unicode=True)
    license_number = models.CharField("شماره پروانه کسب", max_length=60)
    license_image = models.ImageField(
        "تصویر پروانه کسب", upload_to="agencies/licenses/", blank=True, null=True
    )
    city = models.ForeignKey("locations.City", on_delete=models.PROTECT, related_name="agencies")
    phone = models.CharField("تلفن دفتر", max_length=20, blank=True)
    address = models.CharField("نشانی دفتر", max_length=255, blank=True)
    bio = models.TextField("معرفی", blank=True)
    logo = models.ImageField("لوگو", upload_to="agencies/logos/", blank=True, null=True)
    is_own_branch = models.BooleanField("شعبه رسمی ایران ملک", default=False, db_index=True)
    working_hours = models.CharField("ساعات کاری", max_length=120, blank=True)
    services = models.JSONField("خدمات شعبه", default=list, blank=True)
    latitude = models.DecimalField(
        "عرض جغرافیایی", max_digits=9, decimal_places=5, null=True, blank=True
    )
    longitude = models.DecimalField(
        "طول جغرافیایی", max_digits=9, decimal_places=5, null=True, blank=True
    )
    status = models.CharField(
        "وضعیت", max_length=12, choices=Status.choices, default=Status.PENDING, db_index=True
    )
    rejection_reason = models.CharField("دلیل رد", max_length=300, blank=True)
    verified_at = models.DateTimeField("تاریخ تأیید", null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "آژانس املاک"
        verbose_name_plural = "آژانس‌های املاک"
        ordering = ["-created_at"]

    def __str__(self):
        return self.name

    @property
    def is_verified(self) -> bool:
        return self.status == self.Status.VERIFIED

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name, allow_unicode=True) or "agency"
            slug = base
            counter = 2
            while Agency.objects.filter(slug=slug).exclude(pk=self.pk).exists():
                slug = f"{base}-{counter}"
                counter += 1
            self.slug = slug
        super().save(*args, **kwargs)


class AgencyMember(models.Model):
    class Role(models.TextChoices):
        OWNER = "owner", "مدیر"
        MANAGER = "manager", "مدیر دفتر"
        AGENT = "agent", "مشاور"

    agency = models.ForeignKey(Agency, on_delete=models.CASCADE, related_name="members")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="agency_memberships"
    )
    role = models.CharField(max_length=12, choices=Role.choices, default=Role.AGENT)
    is_active = models.BooleanField(default=True)
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "عضو آژانس"
        verbose_name_plural = "اعضای آژانس"
        constraints = [
            models.UniqueConstraint(fields=["agency", "user"], name="unique_agency_member")
        ]

    def __str__(self):
        return f"{self.user} - {self.agency}"

    @property
    def is_agency_admin(self) -> bool:
        return self.role in {self.Role.OWNER, self.Role.MANAGER}
