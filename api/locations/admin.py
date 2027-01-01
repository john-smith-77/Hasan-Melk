from django.contrib import admin

from .models import Amenity, City, District, Neighborhood


class NeighborhoodInline(admin.TabularInline):
    model = Neighborhood
    extra = 0
    prepopulated_fields = {"slug": ("name",)}


@admin.register(City)
class CityAdmin(admin.ModelAdmin):
    list_display = ("name", "province", "is_active")
    prepopulated_fields = {"slug": ("name",)}


@admin.register(District)
class DistrictAdmin(admin.ModelAdmin):
    list_display = ("name", "number", "city")
    list_filter = ("city",)
    prepopulated_fields = {"slug": ("name",)}
    inlines = [NeighborhoodInline]


@admin.register(Neighborhood)
class NeighborhoodAdmin(admin.ModelAdmin):
    list_display = ("name", "district")
    list_filter = ("district",)
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}


@admin.register(Amenity)
class AmenityAdmin(admin.ModelAdmin):
    list_display = ("name", "kind", "city", "neighborhood", "is_active")
    list_filter = ("kind", "city", "is_active")
    search_fields = ("name",)
    autocomplete_fields = ("neighborhood",)
