from rest_framework import serializers

from .models import Listing, ModerationLog, Report
from .serializers import ListingDetailSerializer, MiniAgencySerializer, file_url


class ListingModerationSerializer(ListingDetailSerializer):
    owner_full_name = serializers.CharField(source="owner.full_name", read_only=True)
    owner_phone_number = serializers.CharField(source="owner.phone", read_only=True)
    owner_id = serializers.IntegerField(source="owner.id", read_only=True)

    class Meta(ListingDetailSerializer.Meta):
        fields = ListingDetailSerializer.Meta.fields + [
            "owner_full_name",
            "owner_phone_number",
            "owner_id",
        ]


class ReportAdminSerializer(serializers.ModelSerializer):
    listing_title = serializers.CharField(source="listing.title", read_only=True)
    listing_slug = serializers.CharField(source="listing.slug", read_only=True)
    listing_status = serializers.CharField(source="listing.status", read_only=True)
    listing_cover = serializers.SerializerMethodField()
    reporter_phone = serializers.SerializerMethodField()
    reason_label = serializers.CharField(source="get_reason_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    reviewed_by_name = serializers.SerializerMethodField()

    class Meta:
        model = Report
        fields = [
            "id",
            "listing",
            "listing_title",
            "listing_slug",
            "listing_status",
            "listing_cover",
            "reporter",
            "reporter_phone",
            "reason",
            "reason_label",
            "description",
            "status",
            "status_label",
            "admin_note",
            "created_at",
            "reviewed_at",
            "reviewed_by_name",
        ]

    def get_listing_cover(self, obj):
        media = obj.listing.cover_image
        return file_url(self.context.get("request"), media.image) if media else None

    def get_reporter_phone(self, obj):
        return obj.reporter.phone if obj.reporter else ""

    def get_reviewed_by_name(self, obj):
        if not obj.reviewed_by:
            return ""
        return obj.reviewed_by.full_name or obj.reviewed_by.phone


class ModerationLogSerializer(serializers.ModelSerializer):
    listing_title = serializers.SerializerMethodField()
    actor_name = serializers.SerializerMethodField()

    class Meta:
        model = ModerationLog
        fields = ["id", "action", "note", "listing_title", "actor_name", "created_at"]

    def get_listing_title(self, obj):
        return obj.listing.title if obj.listing_id else ""

    def get_actor_name(self, obj):
        if not obj.actor:
            return "سیستم"
        return obj.actor.full_name or obj.actor.phone
