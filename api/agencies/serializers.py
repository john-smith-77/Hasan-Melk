import re

from django.db import transaction
from rest_framework import serializers

from locations.models import City

from .models import Agency, AgencyMember


class AgencyPublicSerializer(serializers.ModelSerializer):
    city_name = serializers.CharField(source="city.name", read_only=True)
    city_slug = serializers.CharField(source="city.slug", read_only=True)
    is_verified = serializers.BooleanField(read_only=True)
    logo_url = serializers.SerializerMethodField()
    active_listings_count = serializers.IntegerField(read_only=True, default=0)

    class Meta:
        model = Agency
        fields = [
            "id",
            "name",
            "slug",
            "city_name",
            "city_slug",
            "phone",
            "address",
            "bio",
            "logo_url",
            "license_number",
            "is_verified",
            "is_own_branch",
            "working_hours",
            "services",
            "latitude",
            "longitude",
            "active_listings_count",
            "verified_at",
            "created_at",
        ]

    def get_logo_url(self, obj):
        if not obj.logo:
            return None
        try:
            return obj.logo.url
        except ValueError:
            return None


class BranchPublicSerializer(AgencyPublicSerializer):
    class Meta(AgencyPublicSerializer.Meta):
        model = Agency
        fields = AgencyPublicSerializer.Meta.fields


class AgencyMeSerializer(AgencyPublicSerializer):
    city_id = serializers.IntegerField(read_only=True)
    license_image_url = serializers.SerializerMethodField()
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    owner_name = serializers.CharField(source="owner.full_name", read_only=True)
    owner_phone = serializers.CharField(source="owner.phone", read_only=True)

    class Meta(AgencyPublicSerializer.Meta):
        fields = AgencyPublicSerializer.Meta.fields + [
            "city_id",
            "license_image_url",
            "status",
            "status_label",
            "rejection_reason",
            "owner_name",
            "owner_phone",
            "updated_at",
        ]

    def get_license_image_url(self, obj):
        if not obj.license_image:
            return None
        try:
            return obj.license_image.url
        except ValueError:
            return None


class AgencyWriteSerializer(serializers.ModelSerializer):
    city = serializers.PrimaryKeyRelatedField(queryset=City.objects.filter(is_active=True))
    logo = serializers.ImageField(required=False, allow_null=True, write_only=True)
    license_image = serializers.ImageField(required=False, allow_null=True, write_only=True)

    class Meta:
        model = Agency
        fields = [
            "name",
            "license_number",
            "city",
            "phone",
            "address",
            "bio",
            "logo",
            "license_image",
        ]

    def validate_name(self, value):
        value = value.strip()
        if len(value) < 3:
            raise serializers.ValidationError("نام آژانس باید حداقل ۳ حرف باشد.")
        return value

    def validate_license_number(self, value):
        value = (value or "").strip()
        if len(value) < 3:
            raise serializers.ValidationError("شماره پروانه کسب را کامل وارد کنید.")
        return value

    def validate_logo(self, value):
        return self._validate_upload(value)

    def validate_license_image(self, value):
        return self._validate_upload(value)

    @staticmethod
    def _validate_upload(value):
        if value is None:
            return value
        from listings.images import validate_image_upload

        try:
            validate_image_upload(value)
        except ValueError as exc:
            raise serializers.ValidationError(str(exc)) from exc
        return value

    def validate_phone(self, value):
        from accounts.utils import normalize_digits

        value = normalize_digits(value)
        compact = re.sub(r"[\s\-()]", "", value)
        if compact and not re.fullmatch(r"0\d{9,10}", compact):
            raise serializers.ValidationError("شماره تلفن دفتر معتبر نیست. مثال: ۰۲۱۸۸۷۷۶۶۵۵")
        return compact

    @transaction.atomic
    def create(self, validated_data):
        from .images import optimize_agency_image

        logo = validated_data.pop("logo", None)
        license_image = validated_data.pop("license_image", None)
        user = self.context["request"].user
        agency = Agency(owner=user, **validated_data)
        if logo:
            agency.logo.save("logo.jpg", optimize_agency_image(logo), save=False)
        if license_image:
            agency.license_image.save("license.jpg", optimize_agency_image(license_image, (1400, 1400)), save=False)
        agency.save()
        AgencyMember.objects.create(agency=agency, user=user, role=AgencyMember.Role.OWNER)
        return agency

    @transaction.atomic
    def update(self, instance, validated_data):
        from .images import optimize_agency_image

        logo = validated_data.pop("logo", serializers.empty)
        license_image = validated_data.pop("license_image", serializers.empty)
        license_changed = False
        if "license_number" in validated_data and validated_data["license_number"] != instance.license_number:
            license_changed = True

        for attr, value in validated_data.items():
            setattr(instance, attr, value)

        if logo is not serializers.empty:
            if logo is None:
                instance.logo = None
            else:
                instance.logo.save("logo.jpg", optimize_agency_image(logo), save=False)
        if license_image is not serializers.empty:
            license_changed = True
            if license_image is None:
                instance.license_image = None
            else:
                instance.license_image.save(
                    "license.jpg", optimize_agency_image(license_image, (1400, 1400)), save=False
                )

        if instance.status == Agency.Status.REJECTED:
            instance.status = Agency.Status.PENDING
            instance.rejection_reason = ""
        elif instance.status == Agency.Status.VERIFIED and license_changed:
            instance.status = Agency.Status.PENDING
            instance.verified_at = None
            instance.rejection_reason = ""

        instance.save()
        return instance
