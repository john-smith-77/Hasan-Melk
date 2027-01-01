from django.conf import settings
from django.db.models import Count, Exists, F, IntegerField, OuterRef, Q, Subquery, Sum, Value
from django.db.models.functions import Coalesce
from django.http import Http404
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.utils import normalize_digits
from agencies.models import Agency, AgencyMember
from leads.models import Lead
from leads.serializers import LeadSerializer
from listings.models import Favorite, Listing, ListingMedia, Report, SavedSearch
from listings.serializers import (
    ListingDetailSerializer,
    ListingListSerializer,
    ListingMediaSerializer,
    ListingWriteSerializer,
    ReportCreateSerializer,
    SavedSearchSerializer,
    file_url,
    user_can_manage_listing,
)
from listings.services import (
    listing_submission_errors,
    renew_listing,
    submit_listing,
)
from listings.images import optimize_listing_image

ALLOWED_ORDERINGS = {"newest", "oldest", "price_asc", "price_desc", "area_desc", "area_asc", "most_viewed"}


def truthy(value) -> bool:
    return str(value or "").strip().lower() in {"1", "true", "yes", "on"}


def to_int(value):
    try:
        return int(normalize_digits(str(value)))
    except (TypeError, ValueError):
        return None


def public_listings_queryset():
    now = timezone.now()
    return Listing.objects.filter(status=Listing.Status.ACTIVE).filter(
        Q(expires_at__isnull=True) | Q(expires_at__gt=now)
    )


def manageable_listings_queryset(user):
    agency_ids = AgencyMember.objects.filter(user=user, is_active=True).values("agency_id")
    return Listing.objects.filter(Q(owner=user) | Q(agency_id__in=agency_ids))


def annotate_listing_queryset(qs, user):
    qs = qs.select_related("city", "district", "neighborhood", "agency", "owner").prefetch_related("media")
    favorite_count = Coalesce(
        Subquery(
            Favorite.objects.filter(listing_id=OuterRef("pk"))
            .values("listing_id")
            .annotate(total=Count("id"))
            .values("total")[:1],
            output_field=IntegerField(),
        ),
        Value(0),
    )
    qs = qs.annotate(
        favorite_count=favorite_count,
        sort_price=Coalesce("sale_price", "monthly_rent", "deposit"),
    )
    if getattr(user, "is_authenticated", False):
        qs = qs.annotate(
            favorited_by_me=Exists(
                Favorite.objects.filter(listing_id=OuterRef("pk"), user_id=user.id)
            )
        )
    else:
        qs = qs.annotate(favorited_by_me=Value(False))
    return qs


def filter_listing_queryset(qs, params):
    deal_type = params.get("deal_type")
    if deal_type in Listing.DealType.values:
        qs = qs.filter(deal_type=deal_type)
    property_type = params.get("property_type")
    if property_type in Listing.PropertyType.values:
        qs = qs.filter(property_type=property_type)
    listing_status = params.get("status")
    if listing_status in Listing.Status.values:
        qs = qs.filter(status=listing_status)
    if params.get("city"):
        qs = qs.filter(city__slug=params["city"])
    if params.get("province"):
        qs = qs.filter(city__province=params["province"])
    if params.get("district"):
        district = params["district"]
        if str(district).isdigit():
            qs = qs.filter(district_id=int(district))
        else:
            qs = qs.filter(district__slug=district)
    if params.get("neighborhood"):
        neighborhood = params["neighborhood"]
        if str(neighborhood).isdigit():
            qs = qs.filter(neighborhood_id=int(neighborhood))
        else:
            qs = qs.filter(neighborhood__slug=neighborhood)
    if params.get("agency"):
        qs = qs.filter(agency__slug=params["agency"])
    if truthy(params.get("featured")):
        qs = qs.filter(is_featured=True)
    if truthy(params.get("verified")):
        qs = qs.exclude(verification_level=Listing.VerificationLevel.NONE)
    if truthy(params.get("investment")):
        qs = qs.filter(is_investment=True)
    investment_tag = (params.get("investment_tag") or "").strip().lower()
    if investment_tag == "price":
        qs = qs.filter(is_investment=True, investment_price_good=True)
    elif investment_tag == "growth":
        qs = qs.filter(is_investment=True, investment_growth_potential=True)

    q = (params.get("q") or "").strip()[:120]
    if q:
        qs = qs.filter(
            Q(title__icontains=q)
            | Q(description__icontains=q)
            | Q(district__name__icontains=q)
            | Q(neighborhood__name__icontains=q)
            | Q(city__name__icontains=q)
            | Q(agency__name__icontains=q)
        )

    for param, field in (
        ("min_sale_price", "sale_price__gte"),
        ("max_sale_price", "sale_price__lte"),
        ("min_deposit", "deposit__gte"),
        ("max_deposit", "deposit__lte"),
        ("min_monthly_rent", "monthly_rent__gte"),
        ("max_monthly_rent", "monthly_rent__lte"),
        ("min_area", "area__gte"),
        ("max_area", "area__lte"),
    ):
        value = to_int(params.get(param))
        if value is not None and value >= 0:
            qs = qs.filter(**{field: value})

    min_bedrooms = to_int(params.get("min_bedrooms"))
    if min_bedrooms is not None and min_bedrooms > 0:
        qs = qs.filter(bedrooms__gte=min_bedrooms)

    for param, field in (
        ("has_parking", "has_parking"),
        ("has_elevator", "has_elevator"),
        ("has_storage", "has_storage"),
        ("has_balcony", "has_balcony"),
        ("negotiable", "negotiable"),
    ):
        if truthy(params.get(param)):
            qs = qs.filter(**{field: True})

    return qs


def apply_ordering(qs, ordering, *, mine=False):
    ordering = ordering if ordering in ALLOWED_ORDERINGS else ""
    if not ordering:
        return qs.order_by("-created_at") if mine else qs.order_by("-is_featured", "-published_at", "-created_at")
    if ordering == "newest":
        return qs.order_by("-created_at") if mine else qs.order_by("-published_at", "-created_at")
    if ordering == "oldest":
        return qs.order_by("created_at") if mine else qs.order_by("published_at", "created_at")
    if ordering == "price_asc":
        return qs.order_by(F("sort_price").asc(nulls_last=True), "-created_at")
    if ordering == "price_desc":
        return qs.order_by(F("sort_price").desc(nulls_last=True), "-created_at")
    if ordering == "area_asc":
        return qs.order_by("area", "-created_at")
    if ordering == "area_desc":
        return qs.order_by("-area", "-created_at")
    if ordering == "most_viewed":
        return qs.order_by("-views_count", "-created_at")
    return qs.order_by("-created_at")


class ListingViewSet(viewsets.GenericViewSet):
    lookup_field = "slug"
    lookup_value_regex = "[^/]+"

    def get_permissions(self):
        if self.action in {"list", "retrieve"}:
            return [AllowAny()]
        return [IsAuthenticated()]

    def _base_queryset(self, user):
        return annotate_listing_queryset(Listing.objects.all(), user)

    def _assert_can_manage(self, listing, user):
        if not user_can_manage_listing(user, listing):
            raise PermissionDenied("شما به این آگهی دسترسی ندارید.")

    def _detail_payload(self, slug, user):
        listing = get_object_or_404(self._base_queryset(user), slug=slug)
        listing.leads_total = listing.leads.count()
        return ListingDetailSerializer(listing, context=self.get_serializer_context()).data

    def get_serializer_context(self):
        return {"request": self.request, "format": self.format_kwarg, "view": self}

    def get_serializer(self, *args, **kwargs):
        kwargs.setdefault("context", self.get_serializer_context())
        return super().get_serializer(*args, **kwargs)

    def list(self, request):
        params = request.query_params
        mine = truthy(params.get("mine"))
        if mine:
            if not request.user.is_authenticated:
                return Response(
                    {"detail": "برای مشاهده آگهی‌های خود ابتدا وارد حساب شوید."},
                    status=status.HTTP_401_UNAUTHORIZED,
                )
            qs = manageable_listings_queryset(request.user)
            if params.get("include_archived") not in {"1", "true"}:
                qs = qs.exclude(status=Listing.Status.ARCHIVED)
        else:
            qs = public_listings_queryset()
        qs = filter_listing_queryset(qs, params)
        qs = annotate_listing_queryset(qs, request.user)
        qs = apply_ordering(qs, params.get("ordering"), mine=mine)

        page = self.paginate_queryset(qs)
        serializer = ListingListSerializer(page, many=True, context=self.get_serializer_context())
        return self.get_paginated_response(serializer.data)

    def retrieve(self, request, slug=None):
        qs = self._base_queryset(request.user)
        listing = get_object_or_404(qs, slug=slug)
        can_manage = user_can_manage_listing(request.user, listing)
        if not listing.publicly_visible and not can_manage:
            raise Http404
        if listing.publicly_visible and not can_manage:
            Listing.objects.filter(pk=listing.pk).update(views_count=F("views_count") + 1)
            listing.views_count += 1
        listing.leads_total = listing.leads.count() if can_manage else None
        serializer = ListingDetailSerializer(listing, context=self.get_serializer_context())
        return Response(serializer.data)

    def create(self, request):
        serializer = ListingWriteSerializer(data=request.data, context=self.get_serializer_context())
        serializer.is_valid(raise_exception=True)
        listing = serializer.save()
        return Response(self._detail_payload(listing.slug, request.user), status=status.HTTP_201_CREATED)

    def update(self, request, slug=None, partial=False):
        listing = get_object_or_404(Listing.objects.all(), slug=slug)
        self._assert_can_manage(listing, request.user)
        serializer = ListingWriteSerializer(
            listing, data=request.data, partial=partial, context=self.get_serializer_context()
        )
        serializer.is_valid(raise_exception=True)
        listing = serializer.save()
        return Response(self._detail_payload(listing.slug, request.user))

    def partial_update(self, request, slug=None):
        return self.update(request, slug=slug, partial=True)

    def destroy(self, request, slug=None):
        listing = get_object_or_404(Listing.objects.all(), slug=slug)
        self._assert_can_manage(listing, request.user)
        if not request.user.is_staff and listing.status not in {
            Listing.Status.DRAFT,
            Listing.Status.REJECTED,
            Listing.Status.ARCHIVED,
        }:
            return Response(
                {"detail": "فقط آگهی‌های پیش‌نویس، ردشده یا بایگانی‌شده قابل حذف هستند. ابتدا آگهی را بایگانی کنید."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        listing.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"])
    def submit(self, request, slug=None):
        listing = get_object_or_404(Listing.objects.select_related("owner", "agency"), slug=slug)
        self._assert_can_manage(listing, request.user)
        if listing.status not in {Listing.Status.DRAFT, Listing.Status.REJECTED}:
            return Response(
                {"detail": "فقط آگهی پیش‌نویس یا ردشده قابل ارسال برای بررسی است."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        errors = listing_submission_errors(listing)
        if errors:
            return Response(
                {"detail": "برای ارسال آگهی، موارد زیر را تکمیل کنید.", "errors": errors},
                status=status.HTTP_400_BAD_REQUEST,
            )
        submit_listing(listing)
        return Response(self._detail_payload(listing.slug, request.user))

    @action(detail=True, methods=["post"])
    def close(self, request, slug=None):
        listing = get_object_or_404(Listing.objects.select_related("owner", "agency"), slug=slug)
        self._assert_can_manage(listing, request.user)
        closure = request.data.get("closure")
        if closure not in Listing.Closure.values:
            return Response(
                {"detail": "مشخص کنید ملک فروش رفته یا اجاره داده شده است.", "errors": {"closure": ["مقدار نامعتبر"]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if listing.status not in {Listing.Status.ACTIVE, Listing.Status.CLOSED}:
            return Response(
                {"detail": "فقط آگهی فعال قابل بستن است."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        listing.status = Listing.Status.CLOSED
        listing.closure = closure
        listing.closed_at = timezone.now()
        listing.save(update_fields=["status", "closure", "closed_at", "updated_at"])
        return Response(self._detail_payload(listing.slug, request.user))

    @action(detail=True, methods=["post"])
    def renew(self, request, slug=None):
        listing = get_object_or_404(Listing.objects.select_related("owner", "agency"), slug=slug)
        self._assert_can_manage(listing, request.user)
        can_renew = listing.status == Listing.Status.CLOSED or (
            listing.status == Listing.Status.ACTIVE and listing.is_expired
        )
        if not can_renew:
            return Response(
                {"detail": "این آگهی هنوز معتبر است و نیازی به تمدید ندارد."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        renew_listing(listing)
        return Response(self._detail_payload(listing.slug, request.user))

    @action(detail=True, methods=["post"])
    def archive(self, request, slug=None):
        listing = get_object_or_404(Listing.objects.select_related("owner", "agency"), slug=slug)
        self._assert_can_manage(listing, request.user)
        if listing.status == Listing.Status.PENDING and not request.user.is_staff:
            return Response(
                {"detail": "آگهی در صف بررسی است و فعلاً قابل بایگانی نیست."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        listing.status = Listing.Status.ARCHIVED
        listing.save(update_fields=["status", "updated_at"])
        return Response(self._detail_payload(listing.slug, request.user))

    @action(detail=True, methods=["post"], permission_classes=[IsAuthenticated])
    def favorite(self, request, slug=None):
        listing = get_object_or_404(public_listings_queryset(), slug=slug)
        favorite, created = Favorite.objects.get_or_create(user=request.user, listing=listing)
        if not created:
            favorite.delete()
        count = listing.favorites.count()
        return Response({"is_favorited": created, "favorites_count": count})

    @action(detail=True, methods=["post"], permission_classes=[IsAuthenticated])
    def report(self, request, slug=None):
        listing = get_object_or_404(public_listings_queryset(), slug=slug)
        serializer = ReportCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        report = Report.objects.filter(
            listing=listing, reporter=request.user, status=Report.Status.NEW
        ).first()
        if report:
            report.reason = serializer.validated_data["reason"]
            report.description = serializer.validated_data.get("description", "")
            report.save(update_fields=["reason", "description"])
        else:
            Report.objects.create(
                listing=listing, reporter=request.user, **serializer.validated_data
            )
        return Response(
            {"detail": "گزارش شما ثبت شد و توسط تیم بررسی محتوا بررسی می‌شود."},
            status=status.HTTP_201_CREATED,
        )

    # --- Media management -------------------------------------------------
    def _mark_media_edit(self, listing, user):
        if not user.is_staff and listing.status in {Listing.Status.ACTIVE, Listing.Status.REJECTED}:
            listing.status = Listing.Status.DRAFT
            listing.rejection_reason = ""
            listing.save(update_fields=["status", "rejection_reason", "updated_at"])

    @action(
        detail=True,
        methods=["post"],
        url_path="images",
        parser_classes=[MultiPartParser, FormParser],
    )
    def upload_image(self, request, slug=None):
        listing = get_object_or_404(Listing.objects.select_related("owner", "agency"), slug=slug)
        self._assert_can_manage(listing, request.user)
        if listing.status == Listing.Status.PENDING and not request.user.is_staff:
            return Response(
                {"detail": "آگهی در صف بررسی است و تا پایان بازبینی قابل ویرایش نیست."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        upload = request.FILES.get("image")
        if not upload:
            return Response(
                {"detail": "فایل تصویر ارسال نشده است.", "errors": {"image": ["فایل الزامی است."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        existing_count = listing.media.count()
        if existing_count >= settings.LISTING_MAX_IMAGES:
            return Response(
                {"detail": f"حداکثر {settings.LISTING_MAX_IMAGES} تصویر برای هر آگهی مجاز است."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            optimized = optimize_listing_image(upload)
        except ValueError as exc:
            return Response(
                {"detail": str(exc), "errors": {"image": [str(exc)]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        media = ListingMedia(listing=listing, order=existing_count, is_cover=existing_count == 0)
        media.image.save(optimized.name, optimized, save=True)
        self._mark_media_edit(listing, request.user)
        return Response(
            ListingMediaSerializer(media, context=self.get_serializer_context()).data,
            status=status.HTTP_201_CREATED,
        )

    @action(
        detail=True,
        methods=["patch", "delete"],
        url_path=r"images/(?P<image_id>\d+)",
        parser_classes=[JSONParser],
    )
    def image_detail(self, request, slug=None, image_id=None):
        listing = get_object_or_404(Listing.objects.select_related("owner", "agency"), slug=slug)
        self._assert_can_manage(listing, request.user)
        if listing.status == Listing.Status.PENDING and not request.user.is_staff:
            return Response(
                {"detail": "آگهی در صف بررسی است و تا پایان بازبینی قابل ویرایش نیست."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        media = get_object_or_404(ListingMedia, pk=image_id, listing=listing)

        if request.method == "DELETE":
            was_cover = media.is_cover
            if media.image:
                media.image.delete(save=False)
            media.delete()
            if was_cover:
                replacement = listing.media.order_by("order", "id").first()
                if replacement:
                    replacement.is_cover = True
                    replacement.save(update_fields=["is_cover"])
            self._mark_media_edit(listing, request.user)
            return Response(status=status.HTTP_204_NO_CONTENT)

        if truthy(request.data.get("is_cover")):
            ListingMedia.objects.filter(listing=listing).update(is_cover=False)
            media.is_cover = True
        if "order" in request.data:
            order = to_int(request.data.get("order"))
            if order is not None and 0 <= order <= 999:
                media.order = order
        media.save(update_fields=["is_cover", "order"])
        self._mark_media_edit(listing, request.user)
        return Response(ListingMediaSerializer(media, context=self.get_serializer_context()).data)


class FavoriteListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        qs = (
            public_listings_queryset()
            .filter(favorites__user=request.user)
            .order_by("-favorites__created_at")
        )
        qs = annotate_listing_queryset(qs, request.user)
        data = ListingListSerializer(qs, many=True, context={"request": request}).data
        return Response({"count": len(data), "results": data})


class SavedSearchViewSet(viewsets.ModelViewSet):
    serializer_class = SavedSearchSerializer
    permission_classes = [IsAuthenticated]
    pagination_class = None
    lookup_field = "id"

    def get_queryset(self):
        return SavedSearch.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class HomeView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        public = public_listings_queryset()
        featured_qs = annotate_listing_queryset(public.filter(is_featured=True), request.user)[:6]
        featured = list(featured_qs)
        featured_ids = [item.id for item in featured]
        latest_qs = annotate_listing_queryset(public.exclude(id__in=featured_ids), request.user)[:8]
        latest = list(latest_qs)
        if len(featured) < 4:
            extra_qs = annotate_listing_queryset(public.exclude(id__in=featured_ids), request.user)[: 4 - len(featured)]
            featured.extend(list(extra_qs))
            extra_ids = [item.id for item in featured]
            latest_qs = annotate_listing_queryset(public.exclude(id__in=extra_ids), request.user)[:8]
            latest = list(latest_qs)

        top_districts = []
        district_rows = (
            public.values(
                "district_id",
                "district__number",
                "district__name",
                "district__slug",
                "district__city_id",
                "district__city__name",
                "district__city__slug",
            )
            .annotate(listing_count=Count("id"))
            .order_by("-listing_count")[:8]
        )
        for row in district_rows:
            sample = (
                annotate_listing_queryset(public.filter(district_id=row["district_id"]), request.user)
                .order_by("-is_featured", "-published_at")
                .first()
            )
            cover = None
            if sample and sample.cover_image:
                cover = file_url(request, sample.cover_image.image)
            city_slug = row["district__city__slug"]
            label = (
                f"منطقه {row['district__number']} - {row['district__name']}"
                if city_slug == "tehran"
                else row["district__name"]
            )
            top_districts.append(
                {
                    "id": row["district_id"],
                    "number": row["district__number"],
                    "name": row["district__name"],
                    "label": label,
                    "slug": row["district__slug"],
                    "city_id": row["district__city_id"],
                    "city_name": row["district__city__name"],
                    "city_slug": city_slug,
                    "listing_count": row["listing_count"],
                    "cover_image": cover,
                }
            )

        top_cities = []
        city_rows = (
            public.values("city_id", "city__name", "city__slug", "city__province")
            .annotate(listing_count=Count("id"))
            .order_by("-listing_count")[:8]
        )
        for row in city_rows:
            sample = (
                annotate_listing_queryset(public.filter(city_id=row["city_id"]), request.user)
                .order_by("-is_featured", "-published_at")
                .first()
            )
            cover = None
            if sample and sample.cover_image:
                cover = file_url(request, sample.cover_image.image)
            top_cities.append(
                {
                    "id": row["city_id"],
                    "name": row["city__name"],
                    "slug": row["city__slug"],
                    "province": row["city__province"],
                    "listing_count": row["listing_count"],
                    "cover_image": cover,
                }
            )

        stats = {
            "active_listings": public.count(),
            "verified_agencies": Agency.objects.filter(
                status=Agency.Status.VERIFIED, is_own_branch=False
            ).count(),
            "cities": public.values("city_id").distinct().count(),
            "districts": public.values("district_id").distinct().count(),
            "neighborhoods": public.exclude(neighborhood=None).values("neighborhood_id").distinct().count(),
            "total_leads": Lead.objects.count(),
            "investment_listings": public.filter(is_investment=True).count(),
        }
        context = {"request": request}
        return Response(
            {
                "featured": ListingListSerializer(featured, many=True, context=context).data,
                "latest": ListingListSerializer(latest, many=True, context=context).data,
                "top_districts": top_districts,
                "top_cities": top_cities,
                "stats": stats,
            }
        )


class MarketStatisticsView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        from listings.statistics import StatisticsFilterError, build_market_statistics

        try:
            payload = build_market_statistics(request.query_params)
        except StatisticsFilterError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(payload)


class InvestmentOverviewView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        public = public_listings_queryset().filter(is_investment=True)
        return Response(
            {
                "total": public.count(),
                "price_good": public.filter(investment_price_good=True).count(),
                "growth": public.filter(investment_growth_potential=True).count(),
                "cities_count": public.values("city_id").distinct().count(),
            }
        )


class AssistantView(APIView):
    """Natural-language property search assistant."""

    permission_classes = [AllowAny]

    def get(self, request):
        from listings.assistant import assistant_meta

        return Response(assistant_meta())

    def post(self, request):
        from listings.assistant import DEFAULT_LIMIT, search_listings

        raw_query = request.data.get("query", request.data.get("q", ""))
        if not isinstance(raw_query, str) or not raw_query.strip():
            return Response(
                {"detail": "لطفاً درخواست خود را به فارسی و کامل بنویسید."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            limit = int(request.data.get("limit") or DEFAULT_LIMIT)
        except (TypeError, ValueError):
            limit = DEFAULT_LIMIT
        use_llm = request.data.get("use_llm")
        if use_llm is not None:
            use_llm = truthy(use_llm) if not isinstance(use_llm, bool) else use_llm
        try:
            payload = search_listings(
                raw_query,
                request=request,
                limit=limit,
                use_llm=use_llm,
            )
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(payload)


class DashboardSummaryView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        listings = manageable_listings_queryset(user)
        counts = {
            "total": listings.count(),
            "active": listings.filter(status=Listing.Status.ACTIVE).filter(
                Q(expires_at__isnull=True) | Q(expires_at__gt=timezone.now())
            ).count(),
            "pending": listings.filter(status=Listing.Status.PENDING).count(),
            "draft": listings.filter(status=Listing.Status.DRAFT).count(),
            "rejected": listings.filter(status=Listing.Status.REJECTED).count(),
            "closed": listings.filter(status=Listing.Status.CLOSED).count(),
        }
        total_views = listings.aggregate(total=Sum("views_count"))["total"] or 0
        received_leads = Lead.objects.filter(
            Q(listing__owner=user)
            | Q(listing__agency_id__in=AgencyMember.objects.filter(user=user, is_active=True).values("agency_id"))
        )
        new_leads = received_leads.filter(status=Lead.Status.NEW).count()

        membership = (
            AgencyMember.objects.filter(user=user, is_active=True)
            .select_related("agency", "agency__city")
            .first()
        )
        agency_payload = None
        if membership:
            agency = membership.agency
            agency_payload = {
                "id": agency.id,
                "name": agency.name,
                "slug": agency.slug,
                "status": agency.status,
                "status_label": agency.get_status_display(),
                "role": membership.role,
                "role_label": membership.get_role_display(),
            }
        context = {"request": request}
        recent_listings = annotate_listing_queryset(listings.order_by("-updated_at"), user)[:4]
        recent_leads = received_leads.select_related("listing").order_by("-created_at")[:5]
        return Response(
            {
                "user": {
                    "id": user.id,
                    "full_name": user.full_name,
                    "phone": user.phone,
                    "is_staff": user.is_staff,
                },
                "listings": counts,
                "total_views": total_views,
                "new_leads": new_leads,
                "favorites_count": Favorite.objects.filter(user=user).count(),
                "saved_searches_count": SavedSearch.objects.filter(user=user).count(),
                "agency": agency_payload,
                "recent_listings": ListingListSerializer(recent_listings, many=True, context=context).data,
                "recent_leads": LeadSerializer(recent_leads, many=True, context=context).data,
            }
        )
