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
