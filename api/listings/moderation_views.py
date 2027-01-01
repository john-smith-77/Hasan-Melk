from django.contrib.auth import get_user_model
from django.db import transaction
from django.db.models import F, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from agencies.models import Agency
from agencies.serializers import AgencyMeSerializer
from agencies.views import annotated_agencies
from config.pagination import StandardPagination
from listings.moderation_serializers import (
    ListingModerationSerializer,
    ModerationLogSerializer,
    ReportAdminSerializer,
)
from listings.models import Listing, ModerationLog, Report
from listings.services import approve_listing, update_investment_fields
from listings.views import public_listings_queryset

INVESTMENT_REQUEST_FIELDS = (
    "is_investment",
    "investment_price_good",
    "investment_growth_potential",
    "investment_note",
)


def _as_bool(value) -> bool:
    if isinstance(value, str):
        return value.strip().lower() in {"1", "true", "yes", "on"}
    return bool(value)


def _parse_investment_payload(data):
    note = str(data.get("investment_note") or "").strip()
    if len(note) > 300:
        return None, Response(
            {"detail": "توضیح سرمایه‌گذاری حداکثر ۳۰۰ حرف است."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    return (
        {
            "is_investment": _as_bool(data.get("is_investment")),
            "price_good": _as_bool(data.get("investment_price_good")),
            "growth": _as_bool(data.get("investment_growth_potential")),
            "note": note,
        },
        None,
    )


def moderation_listing_queryset():
    return Listing.objects.select_related(
        "owner", "agency", "city", "district", "neighborhood"
    ).prefetch_related("media")


class ModerationSummaryView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        logs = ModerationLog.objects.select_related("listing", "actor").order_by("-created_at")[:8]
        return Response(
            {
                "pending_listings": Listing.objects.filter(status=Listing.Status.PENDING).count(),
                "pending_agencies": Agency.objects.filter(status=Agency.Status.PENDING).count(),
                "new_reports": Report.objects.filter(status=Report.Status.NEW).count(),
                "active_listings": public_listings_queryset().count(),
                "total_listings": Listing.objects.count(),
                "verified_agencies": Agency.objects.filter(status=Agency.Status.VERIFIED).count(),
                "total_users": get_user_model().objects.count(),
                "recent_logs": ModerationLogSerializer(logs, many=True).data,
            }
        )


class ModerationListingListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        status_filter = request.query_params.get("status", Listing.Status.PENDING)
        if status_filter not in Listing.Status.values:
            return Response({"detail": "وضعیت نامعتبر است."}, status=status.HTTP_400_BAD_REQUEST)
        qs = moderation_listing_queryset().filter(status=status_filter)
        if status_filter == Listing.Status.PENDING:
            qs = qs.order_by(F("submitted_at").asc(nulls_last=True), "-created_at")
        else:
            qs = qs.order_by("-created_at")
        paginator = StandardPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        data = ListingModerationSerializer(page, many=True, context={"request": request}).data
        response = paginator.get_paginated_response(data)
        response.data["counts"] = {
            "pending": Listing.objects.filter(status=Listing.Status.PENDING).count(),
            "rejected": Listing.objects.filter(status=Listing.Status.REJECTED).count(),
            "active": public_listings_queryset().count(),
            "closed": Listing.objects.filter(status=Listing.Status.CLOSED).count(),
        }
        return response


class ModerationListingApproveView(APIView):
    permission_classes = [IsAdminUser]

    @transaction.atomic
    def post(self, request, pk):
        listing = get_object_or_404(Listing.objects.select_related("owner", "agency"), pk=pk)
        if listing.status != Listing.Status.PENDING:
            return Response(
                {"detail": "فقط آگهی‌های در انتظار تأیید قابل انتشار هستند."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        verification_level = request.data.get("verification_level", "")
        if verification_level and verification_level not in Listing.VerificationLevel.values:
            return Response(
                {"detail": "سطح تأیید نامعتبر است."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        make_featured = None
        if "is_featured" in request.data:
            make_featured = bool(request.data.get("is_featured"))
        investment_payload = None
        if any(field in request.data for field in INVESTMENT_REQUEST_FIELDS):
            investment_payload, error = _parse_investment_payload(request.data)
            if error:
                return error
        approve_listing(
            listing,
            request.user,
            verification_level=verification_level,
            make_featured=make_featured,
        )
        if investment_payload is not None:
            update_investment_fields(listing, **investment_payload)
            listing.save(
                update_fields=[
                    "is_investment",
                    "investment_price_good",
                    "investment_growth_potential",
                    "investment_note",
                    "updated_at",
                ]
            )
        ModerationLog.objects.create(
            listing=listing,
            actor=request.user,
            action="listing_approved",
            note=(
                f"سطح تأیید: {listing.get_verification_level_display()}"
                + (" | فرصت سرمایه‌گذاری" if listing.is_investment else "")
            ),
        )
        listing = moderation_listing_queryset().get(pk=listing.pk)
        return Response(
            {
                "detail": "آگهی تأیید و منتشر شد.",
                "listing": ListingModerationSerializer(listing, context={"request": request}).data,
            }
        )


class ModerationListingInvestmentView(APIView):
    permission_classes = [IsAdminUser]

    @transaction.atomic
    def post(self, request, pk):
        listing = get_object_or_404(Listing, pk=pk)
        if listing.status == Listing.Status.ARCHIVED:
            return Response(
                {"detail": "آگهی بایگانی‌شده قابل ویرایش نیست."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if "is_investment" not in request.data:
            return Response(
                {"detail": "وضعیت نمایش در تب سرمایه‌گذاری را مشخص کنید."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        payload, error = _parse_investment_payload(request.data)
        if error:
            return error
        update_investment_fields(listing, **payload)
        listing.save(
            update_fields=[
                "is_investment",
                "investment_price_good",
                "investment_growth_potential",
                "investment_note",
                "updated_at",
            ]
        )
        ModerationLog.objects.create(
            listing=listing,
            actor=request.user,
            action="listing_investment_updated",
            note=(
                f"سرمایه‌گذاری فعال شد: {listing.investment_note}"
                if listing.is_investment
                else "از فهرست سرمایه‌گذاری حذف شد."
            )[:500],
        )
        listing = moderation_listing_queryset().get(pk=listing.pk)
        return Response(
            {
                "detail": "تنظیمات سرمایه‌گذاری ذخیره شد."
                if listing.is_investment
                else "آگهی از فهرست سرمایه‌گذاری حذف شد.",
                "listing": ListingModerationSerializer(listing, context={"request": request}).data,
            }
        )


class ModerationListingRejectView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        listing = get_object_or_404(Listing, pk=pk)
        if listing.status != Listing.Status.PENDING:
            return Response(
                {"detail": "فقط آگهی‌های در انتظار تأیید قابل رد هستند."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        reason = (request.data.get("reason") or "").strip()
        if len(reason) < 3:
            return Response(
                {"detail": "دلیل رد آگهی را بنویسید تا برای آگهی‌دهنده نمایش داده شود.",
                 "errors": {"reason": ["دلیل رد الزامی است."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        listing.status = Listing.Status.REJECTED
        listing.rejection_reason = reason[:500]
        listing.save(update_fields=["status", "rejection_reason", "updated_at"])
        ModerationLog.objects.create(
            listing=listing, actor=request.user, action="listing_rejected", note=reason[:500]
        )
        listing = moderation_listing_queryset().get(pk=listing.pk)
        return Response(
            {
                "detail": "آگهی رد شد و دلیل آن برای آگهی‌دهنده ارسال می‌شود.",
                "listing": ListingModerationSerializer(listing, context={"request": request}).data,
            }
        )


class ModerationAgencyListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        status_filter = request.query_params.get("status", Agency.Status.PENDING)
        if status_filter not in Agency.Status.values:
            return Response({"detail": "وضعیت نامعتبر است."}, status=status.HTTP_400_BAD_REQUEST)
        qs = annotated_agencies().filter(status=status_filter)
        if status_filter == Agency.Status.PENDING:
            qs = qs.order_by("created_at")
        else:
            qs = qs.order_by("-created_at")
        paginator = StandardPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        data = AgencyMeSerializer(page, many=True, context={"request": request}).data
        response = paginator.get_paginated_response(data)
        response.data["counts"] = {
            "pending": Agency.objects.filter(status=Agency.Status.PENDING).count(),
            "verified": Agency.objects.filter(status=Agency.Status.VERIFIED).count(),
            "rejected": Agency.objects.filter(status=Agency.Status.REJECTED).count(),
        }
        return response


class ModerationAgencyApproveView(APIView):
    permission_classes = [IsAdminUser]

    @transaction.atomic
    def post(self, request, pk):
        agency = get_object_or_404(Agency, pk=pk)
        if agency.status != Agency.Status.PENDING:
            return Response(
                {"detail": "فقط آژانس‌های در انتظار تأیید قابل بررسی هستند."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        agency.status = Agency.Status.VERIFIED
        agency.verified_at = timezone.now()
        agency.rejection_reason = ""
        agency.save(update_fields=["status", "verified_at", "rejection_reason", "updated_at"])
        Listing.objects.filter(
            agency=agency, status=Listing.Status.ACTIVE, verification_level=Listing.VerificationLevel.PHONE
        ).update(verification_level=Listing.VerificationLevel.LICENSE)
        ModerationLog.objects.create(
            agency=agency,
            actor=request.user,
            action="agency_approved",
            note=f"آژانس «{agency.name}» تأیید شد.",
        )
        agency = annotated_agencies().get(pk=agency.pk)
        return Response(
            {
                "detail": "پروانه آژانس تأیید شد.",
                "agency": AgencyMeSerializer(agency, context={"request": request}).data,
            }
        )


class ModerationAgencyRejectView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        agency = get_object_or_404(Agency, pk=pk)
        if agency.status != Agency.Status.PENDING:
            return Response(
                {"detail": "فقط آژانس‌های در انتظار تأیید قابل رد هستند."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        reason = (request.data.get("reason") or "").strip()
        if len(reason) < 3:
            return Response(
                {"detail": "دلیل رد پروانه آژانس را بنویسید.",
                 "errors": {"reason": ["دلیل رد الزامی است."]}},
                status=status.HTTP_400_BAD_REQUEST,
            )
        agency.status = Agency.Status.REJECTED
        agency.rejection_reason = reason[:500]
        agency.verified_at = None
        agency.save(update_fields=["status", "rejection_reason", "verified_at", "updated_at"])
        ModerationLog.objects.create(
            agency=agency, actor=request.user, action="agency_rejected", note=reason[:500]
        )
        agency = annotated_agencies().get(pk=agency.pk)
        return Response(
            {
                "detail": "آژانس رد شد و دلیل آن برای مدیر آژانس نمایش داده می‌شود.",
                "agency": AgencyMeSerializer(agency, context={"request": request}).data,
            }
        )


class ModerationReportListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        status_filter = request.query_params.get("status", Report.Status.NEW)
        qs = Report.objects.select_related("listing", "reporter", "reviewed_by").prefetch_related(
            "listing__media"
        )
        if status_filter in Report.Status.values:
            qs = qs.filter(status=status_filter)
        qs = qs.order_by("-created_at")
        paginator = StandardPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        data = ReportAdminSerializer(page, many=True, context={"request": request}).data
        response = paginator.get_paginated_response(data)
        response.data["counts"] = {
            "new": Report.objects.filter(status=Report.Status.NEW).count(),
            "reviewed": Report.objects.filter(status=Report.Status.REVIEWED).count(),
            "dismissed": Report.objects.filter(status=Report.Status.DISMISSED).count(),
        }
        return response


class ModerationReportResolveView(APIView):
    permission_classes = [IsAdminUser]

    @transaction.atomic
    def post(self, request, pk):
        report = get_object_or_404(Report.objects.select_related("listing", "reporter"), pk=pk)
        action = request.data.get("action")
        if action not in {"dismiss", "remove_listing", "mark_reviewed"}:
            return Response({"detail": "اقدام انتخاب‌شده معتبر نیست."}, status=status.HTTP_400_BAD_REQUEST)
        note = (request.data.get("note") or "").strip()[:500]
        now = timezone.now()
        if action == "dismiss":
            report.status = Report.Status.DISMISSED
        else:
            report.status = Report.Status.REVIEWED
        if action == "remove_listing":
            listing = report.listing
            if listing.status != Listing.Status.ARCHIVED:
                listing.status = Listing.Status.ARCHIVED
                listing.save(update_fields=["status", "updated_at"])
            report.reviewed_at = now
            report.reviewed_by = request.user
            note = note or "آگهی به دلیل گزارش تخلف بایگانی شد."
        report.admin_note = note
        report.reviewed_by = request.user
        report.reviewed_at = now
        report.save()
        ModerationLog.objects.create(
            listing=report.listing,
            report=report,
            actor=request.user,
            action=f"report_{action}",
            note=note,
        )
        report = Report.objects.select_related("listing", "reporter", "reviewed_by").prefetch_related(
            "listing__media"
        ).get(pk=report.pk)
        return Response(
            {
                "detail": "گزارش بررسی و ثبت شد.",
                "report": ReportAdminSerializer(report, context={"request": request}).data,
            }
        )
