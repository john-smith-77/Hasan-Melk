from datetime import timedelta

from django.utils import timezone
from rest_framework import serializers

from accounts.utils import normalize_phone
from listings.models import Listing
from listings.serializers import file_url, user_can_manage_listing

from .models import Lead


class LeadListingSerializer(serializers.ModelSerializer):
    deal_type_label = serializers.CharField(source="get_deal_type_display", read_only=True)
    cover_image = serializers.SerializerMethodField()
    city_name = serializers.CharField(source="city.name", read_only=True)
    district_name = serializers.CharField(source="district.name", read_only=True)

    class Meta:
        model = Listing
        fields = [
            "id",
            "slug",
            "title",
            "deal_type",
            "deal_type_label",
            "cover_image",
            "city_name",
            "district_name",
        ]

    def get_cover_image(self, obj):
        media = obj.cover_image
        return file_url(self.context.get("request"), media.image) if media else None


class LeadSerializer(serializers.ModelSerializer):
    listing = LeadListingSerializer(read_only=True)
    type_label = serializers.CharField(source="get_type_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = Lead
        fields = [
            "id",
            "listing",
            "type",
            "type_label",
            "full_name",
            "phone",
            "message",
            "preferred_date",
            "preferred_time",
            "status",
            "status_label",
            "created_at",
            "updated_at",
        ]


class LeadCreateSerializer(serializers.Serializer):
    listing_id = serializers.IntegerField()
    type = serializers.ChoiceField(choices=Lead.Type.choices, default=Lead.Type.CONTACT)
    full_name = serializers.CharField(max_length=120)
    phone = serializers.CharField(max_length=20)
    message = serializers.CharField(required=False, allow_blank=True, max_length=1500)
    preferred_date = serializers.DateField(required=False, allow_null=True)
    preferred_time = serializers.CharField(required=False, allow_blank=True, max_length=20)

    def validate_full_name(self, value):
        value = " ".join(value.split())
        if len(value) < 3:
            raise serializers.ValidationError("نام و نام خانوادگی را کامل وارد کنید.")
        return value

    def validate_phone(self, value):
        phone = normalize_phone(value)
        if len(phone) != 11 or not phone.startswith("09") or not phone.isdigit():
            raise serializers.ValidationError("شماره تماس معتبر نیست.")
        return phone

    def validate_phone_note(self):
        return None

    def validate(self, attrs):
        request = self.context["request"]
        listing = Listing.objects.filter(pk=attrs["listing_id"]).first()
        if not listing or not listing.publicly_visible:
            raise serializers.ValidationError("این آگهی در حال حاضر فعال نیست.")
        if user_can_manage_listing(request.user, listing):
            raise serializers.ValidationError("امکان ارسال درخواست برای آگهی خودتان وجود ندارد.")
        if attrs.get("type") == Lead.Type.VIEWING and not attrs.get("preferred_date"):
            raise serializers.ValidationError({"preferred_date": "برای درخواست بازدید، تاریخ پیشنهادی را انتخاب کنید."})
        if attrs.get("preferred_date") and attrs["preferred_date"] < timezone.localdate():
            raise serializers.ValidationError({"preferred_date": "تاریخ بازدید نمی‌تواند در گذشته باشد."})
        attrs["message"] = (attrs.get("message") or "").strip()
        attrs["preferred_time"] = (attrs.get("preferred_time") or "").strip()
        if not attrs["message"] and attrs.get("type") == Lead.Type.CONTACT:
            raise serializers.ValidationError({"message": "لطفاً پیام یا درخواست خود را بنویسید."})
        duplicate = Lead.objects.filter(
            listing=listing,
            sender=request.user,
            created_at__gte=timezone.now() - timedelta(minutes=3),
        ).exists()
        if duplicate:
            raise serializers.ValidationError("درخواست شما اخیراً ثبت شده است. لطفاً چند دقیقه دیگر دوباره تلاش کنید.")
        attrs["listing"] = listing
        return attrs

    def create(self, validated_data):
        validated_data.pop("listing_id", None)
        listing = validated_data.pop("listing")
        return Lead.objects.create(listing=listing, sender=self.context["request"].user, **validated_data)


class LeadUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Lead
        fields = ["status"]

    def validate_status(self, value):
        if value not in {Lead.Status.NEW, Lead.Status.CONTACTED, Lead.Status.CLOSED}:
            raise serializers.ValidationError("وضعیت درخواست معتبر نیست.")
        return value
