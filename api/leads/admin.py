from django.contrib import admin

from .models import ConsultationRequest, Lead, SupportTicket


@admin.register(Lead)
class LeadAdmin(admin.ModelAdmin):
    list_display = ("full_name", "listing", "type", "status", "phone", "created_at")
    list_filter = ("type", "status", "created_at")
    search_fields = ("full_name", "phone", "listing__title")
    readonly_fields = ("created_at", "updated_at")


@admin.register(ConsultationRequest)
class ConsultationRequestAdmin(admin.ModelAdmin):
    list_display = (
        "tracking_code",
        "full_name",
        "phone",
        "topic",
        "city",
        "preferred_channel",
        "status",
        "created_at",
    )
    list_filter = ("status", "topic", "preferred_channel", "preferred_time", "created_at")
    search_fields = ("tracking_code", "full_name", "phone", "message", "budget")
    list_select_related = ("city",)
    readonly_fields = ("tracking_code", "created_at", "updated_at")
    fieldsets = (
        (
            "درخواست‌کننده",
            {"fields": ("tracking_code", "user", "full_name", "phone", "city", "created_at")},
        ),
        (
            "درخواست مشاوره",
            {
                "fields": (
                    "topic",
                    "preferred_channel",
                    "preferred_time",
                    "preferred_date",
                    "budget",
                    "message",
                )
            },
        ),
        ("پیگیری", {"fields": ("status", "admin_note", "updated_at")}),
    )


@admin.register(SupportTicket)
class SupportTicketAdmin(admin.ModelAdmin):
    list_display = (
        "tracking_code",
        "subject",
        "full_name",
        "phone",
        "category",
        "status",
        "created_at",
    )
    list_filter = ("status", "category", "created_at")
    search_fields = ("tracking_code", "subject", "full_name", "phone", "message", "admin_note")
    readonly_fields = ("tracking_code", "created_at", "updated_at")
    fieldsets = (
        (
            "ثبت‌کننده",
            {"fields": ("tracking_code", "user", "full_name", "phone", "created_at")},
        ),
        ("تیکت", {"fields": ("category", "subject", "message")}),
        ("پیگیری", {"fields": ("status", "admin_note", "updated_at")}),
    )
