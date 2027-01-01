from django.contrib import admin

from .models import Agency, AgencyMember


class AgencyMemberInline(admin.TabularInline):
    model = AgencyMember
    extra = 0


@admin.register(Agency)
class AgencyAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "is_own_branch",
        "owner",
        "city",
        "license_number",
        "status",
        "verified_at",
        "created_at",
    )
    list_filter = ("status", "is_own_branch", "city")
    search_fields = ("name", "license_number", "owner__phone", "owner__full_name")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [AgencyMemberInline]
