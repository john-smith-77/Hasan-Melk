from decimal import Decimal, ROUND_HALF_UP

from django.db.models import Q
from rest_framework import serializers

from agencies.models import Agency, AgencyMember
from locations.models import City, District, Neighborhood

from .models import Favorite, Listing, ListingMedia, Report, SavedSearch


def file_url(request, file_field):
    """Return a root-relative media URL.

    Files are served through the same origin as the web app (Next.js proxies
    `/media/*` and `/api/*` to Django in development and production).
    """
    if not file_field:
        return None
    try:
        return file_field.url
    except ValueError:
        return None


def get_active_agency_ids(user) -> set[int]:
    if not getattr(user, "is_authenticated", False):
        return set()
    cached = getattr(user, "_active_agency_ids", None)
    if cached is None:
        cached = set(
            AgencyMember.objects.filter(user=user, is_active=True).values_list("agency_id", flat=True)
        )
        user._active_agency_ids = cached
    return cached


def user_can_manage_listing(user, listing: Listing) -> bool:
    if not getattr(user, "is_authenticated", False):
        return False
    if user.is_staff or listing.owner_id == user.id:
        return True
    if listing.agency_id and listing.agency_id in get_active_agency_ids(user):
        return True
    return False


class ListingMediaSerializer(serializers.ModelSerializer):
    url = serializers.SerializerMethodField()

    class Meta:
        model = ListingMedia
        fields = ["id", "url", "is_cover", "order"]

    def get_url(self, obj):
        return file_url(self.context.get("request"), obj.image)


class MiniCitySerializer(serializers.ModelSerializer):
    class Meta:
        model = City
        fields = ["id", "name", "slug", "province"]


class MiniDistrictSerializer(serializers.ModelSerializer):
    class Meta:
        model = District
        fields = ["id", "number", "name", "slug"]


class MiniNeighborhoodSerializer(serializers.ModelSerializer):
    class Meta:
        model = Neighborhood
        fields = ["id", "name", "slug"]


class MiniAgencySerializer(serializers.ModelSerializer):
    is_verified = serializers.BooleanField(read_only=True)
    is_own_branch = serializers.BooleanField(read_only=True)
    logo_url = serializers.SerializerMethodField()

    class Meta:
        model = Agency
        fields = ["id", "name", "slug", "phone", "is_verified", "is_own_branch", "logo_url"]

    def get_logo_url(self, obj):
        return file_url(self.context.get("request"), obj.logo)


class ListingListSerializer(serializers.ModelSerializer):
    deal_type_label = serializers.CharField(source="get_deal_type_display", read_only=True)
    property_type_label = serializers.CharField(source="get_property_type_display", read_only=True)
    status_label = serializers.CharField(source="get_status_display", read_only=True)
    closure_label = serializers.SerializerMethodField()
    verification_level_label = serializers.CharField(
        source="get_verification_level_display", read_only=True
    )
    is_verified = serializers.SerializerMethodField()
    is_expired = serializers.BooleanField(read_only=True)
    is_favorited = serializers.SerializerMethodField()
    favorites_count = serializers.SerializerMethodField()
    cover_image = serializers.SerializerMethodField()
    image_count = serializers.SerializerMethodField()
    city = MiniCitySerializer(read_only=True)
    district = MiniDistrictSerializer(read_only=True)
    neighborhood = MiniNeighborhoodSerializer(read_only=True)
    agency = MiniAgencySerializer(read_only=True)
    owner_display = serializers.SerializerMethodField()
    rejection_reason = serializers.SerializerMethodField()
    price_per_sqm = serializers.IntegerField(read_only=True)
    can_manage = serializers.SerializerMethodField()

    class Meta:
        model = Listing
        fields = [
            "id",
            "slug",
            "title",
            "deal_type",
            "deal_type_label",
            "property_type",
            "property_type_label",
            "status",
            "status_label",
            "closure",
            "closure_label",
            "is_expired",
            "area",
            "bedrooms",
            "floor",
            "has_parking",
            "has_elevator",
            "has_storage",
            "has_balcony",
            "sale_price",
            "deposit",
            "monthly_rent",
            "negotiable",
            "price_per_sqm",
            "is_featured",
            "is_investment",
            "investment_price_good",
            "investment_growth_potential",
            "investment_note",
            "is_verified",
            "verification_level",
            "verification_level_label",
            "is_favorited",
            "favorites_count",
            "cover_image",
            "image_count",
            "city",
            "district",
            "neighborhood",
            "latitude",
            "longitude",
            "agency",
            "owner_display",
            "published_at",
            "created_at",
            "expires_at",
            "views_count",
            "rejection_reason",
            "can_manage",
        ]

    def get_closure_label(self, obj):
        return obj.get_closure_display() if obj.closure else ""

    def get_is_verified(self, obj):
        return obj.verification_level != Listing.VerificationLevel.NONE

    def get_is_favorited(self, obj):
        annotated = getattr(obj, "favorited_by_me", None)
        if annotated is not None:
            return bool(annotated)
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            return obj.favorites.filter(user=request.user).exists()
        return False

    def get_favorites_count(self, obj):
        annotated = getattr(obj, "favorite_count", None)
        if annotated is not None:
            return annotated
        return obj.favorites.count()

    def get_cover_image(self, obj):
        media = obj.cover_image
        return file_url(self.context.get("request"), media.image) if media else None

    def get_image_count(self, obj):
        if hasattr(obj, "_prefetched_objects_cache") and "media" in obj._prefetched_objects_cache:
            return len(obj.media.all())
        return obj.media.count()

    def get_owner_display(self, obj):
        if obj.agency_id and obj.agency:
            return obj.agency.name
        return obj.owner.full_name or "مالک مستقیم"

    def get_rejection_reason(self, obj):
        request = self.context.get("request")
        if request and user_can_manage_listing(request.user, obj):
            return obj.rejection_reason
        return ""

    def get_can_manage(self, obj):
        request = self.context.get("request")
        return bool(request and user_can_manage_listing(request.user, obj))


class ListingDetailSerializer(ListingListSerializer):
    renovation_label = serializers.SerializerMethodField()
    document_type_label = serializers.SerializerMethodField()
    images = serializers.SerializerMethodField()
    address = serializers.SerializerMethodField()
    owner_phone = serializers.SerializerMethodField()
    leads_count = serializers.SerializerMethodField()

    class Meta(ListingListSerializer.Meta):
        fields = ListingListSerializer.Meta.fields + [
            "description",
            "land_area",
            "bathrooms",
            "total_floors",
            "units_per_floor",
            "build_year",
            "renovation",
            "renovation_label",
            "document_type",
            "document_type_label",
            "amenities",
            "images",
            "address",
            "latitude",
            "longitude",
            "owner_phone",
            "leads_count",
            "submitted_at",
            "closed_at",
            "updated_at",
        ]

    def get_renovation_label(self, obj):
        return obj.get_renovation_display() if obj.renovation else ""

    def get_document_type_label(self, obj):
        return obj.get_document_type_display() if obj.document_type else ""

    def get_images(self, obj):
        media = sorted(obj.media.all(), key=lambda m: (not m.is_cover, m.order, m.id))
        return ListingMediaSerializer(media, many=True, context=self.context).data

    def _can_manage(self, obj):
        request = self.context.get("request")
        return bool(request and user_can_manage_listing(request.user, obj))

    def get_address(self, obj):
        return obj.address if self._can_manage(obj) else None

    def get_owner_phone(self, obj):
        return obj.owner.phone if self._can_manage(obj) else None

    def get_leads_count(self, obj):
        if not self._can_manage(obj):
            return None
        return getattr(obj, "leads_total", None) if hasattr(obj, "leads_total") else obj.leads.count()


class ListingWriteSerializer(serializers.ModelSerializer):
    agency_id = serializers.IntegerField(required=False, allow_null=True, write_only=True)
    city = serializers.PrimaryKeyRelatedField(queryset=City.objects.filter(is_active=True))
    district = serializers.PrimaryKeyRelatedField(queryset=District.objects.all())
    neighborhood = serializers.PrimaryKeyRelatedField(
        queryset=Neighborhood.objects.all(), required=False, allow_null=True
    )
    latitude = serializers.DecimalField(
        max_digits=9, decimal_places=5, required=False, allow_null=True
    )
    longitude = serializers.DecimalField(
        max_digits=9, decimal_places=5, required=False, allow_null=True
    )
    amenities = serializers.ListField(
        child=serializers.CharField(max_length=40), required=False, max_length=25
    )

    class Meta:
        model = Listing
        fields = [
            "title",
            "description",
            "deal_type",
            "property_type",
            "agency_id",
            "city",
            "district",
            "neighborhood",
            "address",
            "latitude",
            "longitude",
            "area",
            "land_area",
            "bedrooms",
            "bathrooms",
            "floor",
            "total_floors",
            "units_per_floor",
            "build_year",
            "has_parking",
            "has_elevator",
            "has_storage",
            "has_balcony",
            "renovation",
            "document_type",
            "amenities",
            "sale_price",
            "deposit",
            "monthly_rent",
            "negotiable",
        ]
        extra_kwargs = {
            "description": {"required": False, "allow_blank": True},
            "address": {"required": False, "allow_blank": True},
            "renovation": {"required": False, "allow_blank": True},
            "document_type": {"required": False, "allow_blank": True},
            "title": {"required": True},
            "deal_type": {"required": True},
            "property_type": {"required": True},
            "area": {"required": True},
            "sale_price": {"required": False, "allow_null": True},
            "deposit": {"required": False, "allow_null": True},
            "monthly_rent": {"required": False, "allow_null": True},
        }

    def validate_title(self, value):
        value = " ".join(value.split())
        if len(value) < 5:
            raise serializers.ValidationError("عنوان آگهی باید حداقل ۵ حرف باشد.")
        if len(value) > 160:
            raise serializers.ValidationError("عنوان آگهی حداکثر ۱۶۰ حرف است.")
        return value

    def validate_description(self, value):
        return (value or "").strip()

    def validate_address(self, value):
        return (value or "").strip()

    def validate_amenities(self, value):
        cleaned = []
        for item in value:
            item = str(item).strip()
            if item and item not in cleaned:
                cleaned.append(item)
        return cleaned[:25]

    def validate(self, attrs):
        instance = self.instance
        city = attrs.get("city") or getattr(instance, "city", None)
        district = attrs.get("district") or getattr(instance, "district", None)
        neighborhood = (
            attrs["neighborhood"] if "neighborhood" in attrs else getattr(instance, "neighborhood", None)
        )
        if city and district and district.city_id != city.id:
            raise serializers.ValidationError({"district": "منطقه انتخاب‌شده متعلق به این شهر نیست."})
        if neighborhood and district and neighborhood.district_id != district.id:
            raise serializers.ValidationError({"neighborhood": "محله انتخاب‌شده متعلق به این منطقه نیست."})

        deal_type = attrs.get("deal_type") or getattr(instance, "deal_type", None)
        property_type = attrs.get("property_type") or getattr(instance, "property_type", None)
        if property_type == Listing.PropertyType.LAND and deal_type != Listing.DealType.SALE:
            raise serializers.ValidationError({"deal_type": "برای زمین فقط نوع معامله «خرید و فروش» مجاز است."})

        deal_changed = bool(instance and deal_type != instance.deal_type)
        for field_name in ("sale_price", "deposit", "monthly_rent"):
            value = attrs.get(field_name)
            if value is not None and value > 1_000_000_000_000_000:
                raise serializers.ValidationError({field_name: "مبلغ واردشده بیش از حد مجاز است."})

        if deal_type == Listing.DealType.SALE:
            if "deposit" in attrs or deal_changed:
                attrs["deposit"] = None
            if "monthly_rent" in attrs or deal_changed:
                attrs["monthly_rent"] = None
            if deal_changed and "sale_price" not in attrs:
                attrs["sale_price"] = None
            if attrs.get("sale_price") is not None and attrs["sale_price"] <= 0:
                raise serializers.ValidationError({"sale_price": "قیمت فروش باید بیشتر از صفر باشد."})
        elif deal_type == Listing.DealType.RENT:
            if "sale_price" in attrs or deal_changed:
                attrs["sale_price"] = None
            if deal_changed:
                attrs.setdefault("deposit", None)
                attrs.setdefault("monthly_rent", None)
            if "deposit" in attrs and attrs["deposit"] is None:
                attrs["deposit"] = 0
            if attrs.get("monthly_rent") is not None and attrs["monthly_rent"] <= 0:
                raise serializers.ValidationError({"monthly_rent": "اجاره ماهانه باید بیشتر از صفر باشد."})
            if attrs.get("deposit") is not None and attrs["deposit"] < 0:
                raise serializers.ValidationError({"deposit": "مبلغ ودیعه نمی‌تواند منفی باشد."})
        elif deal_type == Listing.DealType.FULL_MORTGAGE:
            if "sale_price" in attrs or deal_changed:
                attrs["sale_price"] = None
            if "monthly_rent" in attrs or deal_changed:
                attrs["monthly_rent"] = None
            if deal_changed and "deposit" not in attrs:
                attrs["deposit"] = None
            if attrs.get("deposit") is not None and attrs["deposit"] <= 0:
                raise serializers.ValidationError({"deposit": "مبلغ رهن کامل باید بیشتر از صفر باشد."})

        latitude = attrs.get("latitude", getattr(instance, "latitude", None))
        longitude = attrs.get("longitude", getattr(instance, "longitude", None))
        if (latitude is None) != (longitude is None):
            raise serializers.ValidationError({"latitude": "عرض و طول جغرافیایی باید هر دو وارد شوند."})
        if latitude is not None and longitude is not None:
            if not (Decimal("24") <= latitude <= Decimal("40") and Decimal("43") <= longitude <= Decimal("64")):
                raise serializers.ValidationError({"latitude": "موقعیت انتخاب‌شده باید داخل ایران باشد."})
            # Only store an approximate location (~100m precision); exact addresses are never public.
            attrs["latitude"] = latitude.quantize(Decimal("0.001"), rounding=ROUND_HALF_UP)
            attrs["longitude"] = longitude.quantize(Decimal("0.001"), rounding=ROUND_HALF_UP)

        attrs["_agency"] = self._resolve_agency(attrs)

        if floor_value := attrs.get("floor", getattr(instance, "floor", None)):
            total = attrs.get("total_floors", getattr(instance, "total_floors", None))
            if floor_value > 0 and total and floor_value > total:
                raise serializers.ValidationError({"floor": "طبقه نمی‌تواند از تعداد کل طبقات بیشتر باشد."})
        if attrs.get("build_year") and attrs["build_year"] > 1420:
            raise serializers.ValidationError({"build_year": "سال ساخت معتبر نیست."})
        return attrs

    def _resolve_agency(self, attrs):
        request = self.context["request"]
        user = request.user
        instance = self.instance
        if "agency_id" in attrs:
            agency_id = attrs.pop("agency_id")
            if agency_id is None:
                if user.is_staff:
                    return None
                # Users can always choose to publish as themselves.
                return None
            agency = Agency.objects.filter(pk=agency_id).first()
            if not agency:
                raise serializers.ValidationError({"agency_id": "آژانس انتخاب‌شده یافت نشد."})
            if not AgencyMember.objects.filter(agency=agency, user=user, is_active=True).exists() and not user.is_staff:
                raise serializers.ValidationError({"agency_id": "شما عضو فعال این آژانس نیستید."})
            if agency.status != Agency.Status.VERIFIED and not user.is_staff:
                raise serializers.ValidationError(
                    {"agency_id": "این آژانس هنوز تأیید نشده است؛ آگهی را به‌عنوان مالک مستقیم ثبت کنید."}
                )
            return agency
        return getattr(instance, "agency", None) if instance else None

    def create(self, validated_data):
        request = self.context["request"]
        agency = validated_data.pop("_agency", None)
        owner = request.user
        if validated_data.get("deal_type") == Listing.DealType.RENT and validated_data.get("deposit") is None:
            validated_data["deposit"] = 0
        listing = Listing.objects.create(owner=owner, agency=agency, **validated_data)
        return listing

    def update(self, instance, validated_data):
        request = self.context["request"]
        agency = validated_data.pop("_agency", serializers.empty)
        if instance.status == Listing.Status.PENDING and not request.user.is_staff:
            raise serializers.ValidationError("این آگهی در صف بررسی است و تا پایان بازبینی قابل ویرایش نیست.")
        if instance.status == Listing.Status.ARCHIVED and not request.user.is_staff:
            raise serializers.ValidationError("آگهی بایگانی‌شده قابل ویرایش نیست.")
        old_status = instance.status
        if agency is not serializers.empty:
            instance.agency = agency
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if instance.deal_type == Listing.DealType.RENT and instance.deposit is None:
            instance.deposit = 0
        if not request.user.is_staff and old_status in {Listing.Status.ACTIVE, Listing.Status.REJECTED}:
            instance.status = Listing.Status.DRAFT
            instance.rejection_reason = ""
        instance.save()
        return instance


class ReportCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Report
        fields = ["reason", "description"]

    def validate_description(self, value):
        value = (value or "").strip()
        if len(value) > 1000:
            raise serializers.ValidationError("توضیحات حداکثر ۱۰۰۰ حرف است.")
        return value


class SavedSearchSerializer(serializers.ModelSerializer):
    class Meta:
        model = SavedSearch
        fields = ["id", "title", "query", "alerts_enabled", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_title(self, value):
        value = value.strip()
        if len(value) < 2:
            raise serializers.ValidationError("عنوان جستجو را وارد کنید.")
        return value

    def validate_query(self, value):
        value = (value or "").strip().lstrip("?")
        if len(value) > 1000:
            raise serializers.ValidationError("پارامترهای جستجو بیش از حد طولانی است.")
        return value
