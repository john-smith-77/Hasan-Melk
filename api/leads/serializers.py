from datetime import timedelta

from django.utils import timezone
from rest_framework import serializers

from accounts.utils import normalize_phone
from listings.models import Listing
from listings.serializers import file_url, user_can_manage_listing
from locations.models import City

from .models import ConsultationRequest, Lead, SupportTicket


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


class ConsultationRequestSerializer(serializers.ModelSerializer):
    topic_label = serializers.CharField(source="get_topic_display", read_only=True)
    preferred_channel_label = serializers.CharField(source="get_preferred_channel_display", read_only=True)
    preferred_time_label = serializers.CharField(source="get_preferred_time_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    city_name = serializers.CharField(source="city.name", read_only=True, default="")

    class Meta:
        model = ConsultationRequest
        fields = [
            "id",
            "tracking_code",
            "full_name",
            "phone",
            "topic",
            "topic_label",
            "city",
            "city_name",
            "preferred_channel",
            "preferred_channel_label",
            "preferred_time",
            "preferred_time_label",
            "preferred_date",
            "budget",
            "message",
            "status",
            "status_label",
            "admin_note",
            "created_at",
            "updated_at",
        ]


class ConsultationCreateSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=120)
    phone = serializers.CharField(max_length=20)
    topic = serializers.ChoiceField(choices=ConsultationRequest.Topic.choices)
    city_id = serializers.IntegerField(required=False, allow_null=True)
    preferred_channel = serializers.ChoiceField(
        choices=ConsultationRequest.Channel.choices,
        required=False,
        default=ConsultationRequest.Channel.PHONE,
    )
    preferred_time = serializers.ChoiceField(
        choices=ConsultationRequest.PreferredTime.choices,
        required=False,
        default=ConsultationRequest.PreferredTime.ANY,
    )
    preferred_date = serializers.DateField(required=False, allow_null=True)
    budget = serializers.CharField(required=False, allow_blank=True, max_length=120)
    message = serializers.CharField(required=False, allow_blank=True, max_length=1500)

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

    def validate_city_id(self, value):
        if value is None:
            return None
        if not City.objects.filter(pk=value, is_active=True).exists():
            raise serializers.ValidationError("شهر انتخاب‌شده معتبر نیست.")
        return value

    def validate_preferred_date(self, value):
        if value and value < timezone.localdate():
            raise serializers.ValidationError("تاریخ پیشنهادی نمی‌تواند در گذشته باشد.")
        return value

    def validate(self, attrs):
        attrs["budget"] = (attrs.get("budget") or "").strip()
        attrs["message"] = (attrs.get("message") or "").strip()
        if len(attrs["message"]) > 0 and len(attrs["message"]) < 10:
            raise serializers.ValidationError({"message": "توضیحات را کمی کامل‌تر بنویسید (حداقل ۱۰ حرف)."})
        duplicate = ConsultationRequest.objects.filter(
            phone=attrs["phone"],
            topic=attrs["topic"],
            created_at__gte=timezone.now() - timedelta(minutes=2),
        ).exists()
        if duplicate:
            raise serializers.ValidationError("درخواست مشاوره شما اخیراً ثبت شده است. لطفاً چند دقیقه دیگر دوباره تلاش کنید.")
        return attrs

    def create(self, validated_data):
        city_id = validated_data.pop("city_id", None)
        city = City.objects.filter(pk=city_id).first() if city_id else None
        request = self.context["request"]
        user = request.user if request.user.is_authenticated else None
        return ConsultationRequest.objects.create(user=user, city=city, **validated_data)


class ConsultationUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ConsultationRequest
        fields = ["status", "admin_note"]

    def validate_status(self, value):
        if value not in ConsultationRequest.Status.values:
            raise serializers.ValidationError("وضعیت درخواست مشاوره معتبر نیست.")
        return value

    def validate_admin_note(self, value):
        value = (value or "").strip()
        if len(value) > 2000:
            raise serializers.ValidationError("یادداشت کارشناس حداکثر ۲۰۰۰ حرف است.")
        return value


class SupportTicketSerializer(serializers.ModelSerializer):
    category_label = serializers.CharField(source="get_category_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = SupportTicket
        fields = [
            "id",
            "tracking_code",
            "full_name",
            "phone",
            "category",
            "category_label",
            "subject",
            "message",
            "status",
            "status_label",
            "admin_note",
            "created_at",
            "updated_at",
        ]


class SupportTicketTrackSerializer(serializers.ModelSerializer):
    category_label = serializers.CharField(source="get_category_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = SupportTicket
        fields = [
            "tracking_code",
            "category",
            "category_label",
            "subject",
            "status",
            "status_label",
            "created_at",
            "updated_at",
        ]


class SupportCreateSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=120)
    phone = serializers.CharField(max_length=20)
    category = serializers.ChoiceField(choices=SupportTicket.Category.choices)
    subject = serializers.CharField(max_length=150)
    message = serializers.CharField(max_length=2000)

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

    def validate_subject(self, value):
        value = " ".join(value.split())
        if len(value) < 5:
            raise serializers.ValidationError("موضوع تیکت را کمی کامل‌تر بنویسید (حداقل ۵ حرف).")
        return value

    def validate_message(self, value):
        value = value.strip()
        if len(value) < 10:
            raise serializers.ValidationError("توضیحات مشکل یا پرسش خود را کامل‌تر بنویسید (حداقل ۱۰ حرف).")
        return value

    def validate(self, attrs):
        duplicate = SupportTicket.objects.filter(
            phone=attrs["phone"],
            category=attrs["category"],
            subject=attrs["subject"],
            created_at__gte=timezone.now() - timedelta(minutes=2),
        ).exists()
        if duplicate:
            raise serializers.ValidationError("تیکت شما اخیراً ثبت شده است. لطفاً چند دقیقه دیگر دوباره تلاش کنید.")
        return attrs

    def create(self, validated_data):
        request = self.context["request"]
        user = request.user if request.user.is_authenticated else None
        return SupportTicket.objects.create(user=user, **validated_data)


class SupportUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = SupportTicket
        fields = ["status", "admin_note"]

    def validate_status(self, value):
        if value not in SupportTicket.Status.values:
            raise serializers.ValidationError("وضعیت تیکت پشتیبانی معتبر نیست.")
        return value

    def validate_admin_note(self, value):
        value = (value or "").strip()
        if len(value) > 2000:
            raise serializers.ValidationError("یادداشت کارشناس حداکثر ۲۰۰۰ حرف است.")
        return value
