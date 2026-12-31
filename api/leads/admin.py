from django.contrib import admin

from .models import Lead


@admin.register(Lead)
class LeadAdmin(admin.ModelAdmin):
    list_display = ("full_name", "listing", "type", "status", "phone", "created_at")
    list_filter = ("type", "status", "created_at")
    search_fields = ("full_name", "phone", "listing__title")
    readonly_fields = ("created_at", "updated_at")
