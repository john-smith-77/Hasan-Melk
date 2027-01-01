from django.db import models


class City(models.Model):
    name = models.CharField("نام شهر", max_length=80)
    slug = models.SlugField("نامک", max_length=80, unique=True)
    province = models.CharField("استان", max_length=80, default="تهران")
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        verbose_name = "شهر"
        verbose_name_plural = "شهرها"
        ordering = ["name"]

    def __str__(self):
        return self.name


class District(models.Model):
    city = models.ForeignKey(City, on_delete=models.CASCADE, related_name="districts")
    number = models.PositiveSmallIntegerField("شماره منطقه")
    name = models.CharField("نام منطقه", max_length=100)
    slug = models.SlugField("نامک", max_length=100, unique=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)

    class Meta:
        verbose_name = "منطقه"
        verbose_name_plural = "مناطق"
        ordering = ["number"]
        constraints = [
            models.UniqueConstraint(fields=["city", "number"], name="unique_district_number_per_city")
        ]

    def __str__(self):
        return self.name


class Neighborhood(models.Model):
    district = models.ForeignKey(District, on_delete=models.CASCADE, related_name="neighborhoods")
    name = models.CharField("نام محله", max_length=100)
    slug = models.SlugField("نامک", max_length=120, unique=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)

    class Meta:
        verbose_name = "محله"
        verbose_name_plural = "محله‌ها"
        ordering = ["name"]

    def __str__(self):
        return f"{self.name} ({self.district.name})"


class Amenity(models.Model):
    """A public point of interest used by the AI assistant for proximity search."""

    class Kind(models.TextChoices):
        SCHOOL = "school", "مدرسه"
        UNIVERSITY = "university", "دانشگاه"
        HOSPITAL = "hospital", "بیمارستان و مرکز درمانی"
        METRO = "metro", "ایستگاه مترو"
        PARK = "park", "پارک و فضای سبز"
        SUPERMARKET = "supermarket", "سوپرمارکت"
        PHARMACY = "pharmacy", "داروخانه"
        MOSQUE = "mosque", "مسجد"
        GYM = "gym", "باشگاه ورزشی"
        BANK = "bank", "بانک"
        MALL = "mall", "مرکز خرید"

    name = models.CharField("نام", max_length=140)
    kind = models.CharField("نوع", max_length=20, choices=Kind.choices, db_index=True)
    city = models.ForeignKey(City, on_delete=models.CASCADE, related_name="amenities")
    neighborhood = models.ForeignKey(
        Neighborhood,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="amenities",
    )
    latitude = models.DecimalField("عرض جغرافیایی", max_digits=9, decimal_places=6)
    longitude = models.DecimalField("طول جغرافیایی", max_digits=9, decimal_places=6)
    is_active = models.BooleanField("فعال", default=True)

    class Meta:
        verbose_name = "نقطه شاخص محله"
        verbose_name_plural = "نقاط شاخص محله"
        ordering = ["kind", "name"]
        indexes = [
            models.Index(fields=["city", "kind"]),
            models.Index(fields=["kind", "is_active"]),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=["city", "neighborhood", "kind", "name"],
                name="unique_amenity_per_neighborhood",
            )
        ]

    def __str__(self):
        return f"{self.name} ({self.get_kind_display()})"
