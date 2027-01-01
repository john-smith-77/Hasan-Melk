from django.contrib import admin

from .models import Listing, ListingMedia, ModerationLog, Report, SavedSearch


class ListingMediaInline(admin.TabularInline):
    model = ListingMedia
    extra = 0


@admin.register(Listing)
class ListingAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "deal_type",
        "property_type",
        "district",
        "sale_price",
        "deposit",
        "monthly_rent",
        "status",
        "is_featured",
        "is_investment",
        "verification_level",
        "created_at",
    )
    list_filter = (
        "status",
        "deal_type",
        "property_type",
        "is_featured",
        "is_investment",
        "investment_price_good",
        "investment_growth_potential",
        "verification_level",
        "district",
    )
    search_fields = ("title", "description", "owner__phone", "owner__full_name", "agency__name")
    readonly_fields = ("slug", "views_count", "created_at", "updated_at")
    inlines = [ListingMediaInline]
    autocomplete_fields = ("owner", "agency", "neighborhood")


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = ("listing", "reason", "reporter", "status", "created_at")
    list_filter = ("status", "reason")
    search_fields = ("listing__title", "reporter__phone")
    readonly_fields = ("created_at", "reviewed_at")


@admin.register(SavedSearch)
class SavedSearchAdmin(admin.ModelAdmin):
    list_display = ("title", "user", "alerts_enabled", "created_at")
    search_fields = ("title", "user__phone")


@admin.register(ModerationLog)
class ModerationLogAdmin(admin.ModelAdmin):
    list_display = ("action", "actor", "listing", "agency", "created_at")
    list_filter = ("action",)
    search_fields = ("note", "actor__phone")
    readonly_fields = ("created_at",)
