from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.utils import normalize_phone
from agencies.models import AgencyMember
from config.pagination import StandardPagination

from .models import ConsultationRequest, Lead, SupportTicket
from .serializers import (
    ConsultationCreateSerializer,
    ConsultationRequestSerializer,
    ConsultationUpdateSerializer,
    LeadCreateSerializer,
    LeadSerializer,
    LeadUpdateSerializer,
    SupportCreateSerializer,
    SupportTicketSerializer,
    SupportTicketTrackSerializer,
    SupportUpdateSerializer,
)


def received_leads_queryset(user):
    agency_ids = AgencyMember.objects.filter(user=user, is_active=True).values("agency_id")
    return Lead.objects.filter(Q(listing__owner=user) | Q(listing__agency_id__in=agency_ids))


def lead_queryset():
    return Lead.objects.select_related(
        "listing", "listing__city", "listing__district", "sender"
    ).prefetch_related("listing__media")


class LeadListCreateView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        box = request.query_params.get("box", "received")
        if box == "sent":
            qs = lead_queryset().filter(sender=request.user)
        else:
            qs = lead_queryset().filter(
                Q(listing__owner=request.user)
                | Q(
                    listing__agency_id__in=AgencyMember.objects.filter(
                        user=request.user, is_active=True
                    ).values("agency_id")
                )
            )
        status_filter = request.query_params.get("status")
        if status_filter in Lead.Status.values:
            qs = qs.filter(status=status_filter)
        qs = qs.order_by("-created_at")

        paginator = StandardPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        serializer = LeadSerializer(page, many=True, context={"request": request})
        response = paginator.get_paginated_response(serializer.data)
        response.data["box"] = box
        return response

    def post(self, request):
        serializer = LeadCreateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        lead = serializer.save()
        lead = lead_queryset().get(pk=lead.pk)
        return Response(
            {
                "detail": "درخواست شما ثبت شد. آگهی‌دهنده به‌زودی با شما تماس می‌گیرد.",
                "lead": LeadSerializer(lead, context={"request": request}).data,
            },
            status=status.HTTP_201_CREATED,
        )


class LeadDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, pk):
        agency_ids = AgencyMember.objects.filter(user=request.user, is_active=True).values("agency_id")
        lead = get_object_or_404(
            Lead.objects.filter(
                Q(listing__owner=request.user) | Q(listing__agency_id__in=agency_ids)
            ).distinct(),
            pk=pk,
        )
        serializer = LeadUpdateSerializer(lead, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        lead = lead_queryset().get(pk=lead.pk)
        return Response(LeadSerializer(lead, context={"request": request}).data)


def consultation_meta():
    def options(choices):
        return [{"value": value, "label": label} for value, label in choices]

    return {
        "topics": options(ConsultationRequest.Topic.choices),
        "channels": options(ConsultationRequest.Channel.choices),
        "preferred_times": options(ConsultationRequest.PreferredTime.choices),
        "statuses": options(ConsultationRequest.Status.choices),
        "response_time": "کمتر از ۲۴ ساعت کاری",
        "support_hours": "شنبه تا پنجشنبه، ۹ تا ۱۸",
        "support_phone": "021-91000000",
    }


class ConsultationMetaView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(consultation_meta())


class ConsultationListCreateView(APIView):
    def get_permissions(self):
        if self.request.method == "POST":
            return [AllowAny()]
        return [IsAdminUser()]

    def get(self, request):
        qs = ConsultationRequest.objects.select_related("city").order_by("-created_at")
        status_filter = request.query_params.get("status", "new")
        if status_filter and status_filter not in ConsultationRequest.Status.values:
            return Response({"detail": "وضعیت درخواست مشاوره نامعتبر است."}, status=status.HTTP_400_BAD_REQUEST)
        if status_filter:
            qs = qs.filter(status=status_filter)
        topic_filter = request.query_params.get("topic", "")
        if topic_filter:
            if topic_filter not in ConsultationRequest.Topic.values:
                return Response({"detail": "موضوع مشاوره نامعتبر است."}, status=status.HTTP_400_BAD_REQUEST)
            qs = qs.filter(topic=topic_filter)
        query = (request.query_params.get("q") or "").strip()
        if query:
            qs = qs.filter(
                Q(full_name__icontains=query)
                | Q(phone__icontains=query)
                | Q(tracking_code__icontains=query)
                | Q(message__icontains=query)
                | Q(budget__icontains=query)
            )

        paginator = StandardPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        serializer = ConsultationRequestSerializer(page, many=True)
        response = paginator.get_paginated_response(serializer.data)
        response.data["counts"] = {
            value: ConsultationRequest.objects.filter(status=value).count()
            for value in ConsultationRequest.Status.values
        }
        return response

    def post(self, request):
        serializer = ConsultationCreateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        consultation = serializer.save()
        consultation = ConsultationRequest.objects.select_related("city").get(pk=consultation.pk)
        payload = ConsultationRequestSerializer(consultation).data
        return Response(
            {
                "detail": (
                    f"درخواست مشاوره شما با کد پیگیری {consultation.tracking_code} ثبت شد. "
                    "کارشناسان ایران ملک به‌زودی با شما تماس می‌گیرند."
                ),
                "consultation": payload,
            },
            status=status.HTTP_201_CREATED,
        )


class ConsultationDetailView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, pk):
        consultation = get_object_or_404(
            ConsultationRequest.objects.select_related("city"),
            pk=pk,
        )
        serializer = ConsultationUpdateSerializer(consultation, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {
                "detail": "وضعیت درخواست مشاوره به‌روزرسانی شد.",
                "consultation": ConsultationRequestSerializer(consultation).data,
            }
        )


def support_meta():
    def options(choices):
        return [{"value": value, "label": label} for value, label in choices]

    return {
        "categories": options(SupportTicket.Category.choices),
        "statuses": options(SupportTicket.Status.choices),
        "response_time": "حداکثر ۱ روز کاری",
        "support_hours": "شنبه تا چهارشنبه ۹ تا ۱۷، پنجشنبه ۹ تا ۱۳",
        "support_phone": "021-91000000",
        "support_email": "support@iranmalek.ir",
    }


class SupportMetaView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(support_meta())


class SupportTrackView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        raw_phone = (request.query_params.get("phone") or "").strip()
        code = (request.query_params.get("code") or "").strip().upper()
        if not code or not raw_phone:
            return Response(
                {"detail": "کد پیگیری و شماره موبایل را وارد کنید."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        phone = normalize_phone(raw_phone)
        if len(phone) != 11 or not phone.startswith("09") or not phone.isdigit():
            return Response(
                {"detail": "شماره موبایل معتبر نیست."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        ticket = SupportTicket.objects.filter(tracking_code__iexact=code, phone=phone).first()
        if not ticket:
            return Response(
                {"detail": "تیکتی با این کد پیگیری و شماره موبایل پیدا نشد."},
                status=status.HTTP_404_NOT_FOUND,
            )
        return Response({"ticket": SupportTicketTrackSerializer(ticket).data})


class SupportListCreateView(APIView):
    def get_permissions(self):
        if self.request.method == "POST":
            return [AllowAny()]
        return [IsAdminUser()]

    def get(self, request):
        qs = SupportTicket.objects.all().order_by("-created_at")
        status_filter = request.query_params.get("status", "new")
        if status_filter and status_filter not in SupportTicket.Status.values:
            return Response({"detail": "وضعیت تیکت پشتیبانی نامعتبر است."}, status=status.HTTP_400_BAD_REQUEST)
        if status_filter:
            qs = qs.filter(status=status_filter)
        category_filter = request.query_params.get("category", "")
        if category_filter:
            if category_filter not in SupportTicket.Category.values:
                return Response({"detail": "دسته‌بندی تیکت پشتیبانی نامعتبر است."}, status=status.HTTP_400_BAD_REQUEST)
            qs = qs.filter(category=category_filter)
        query = (request.query_params.get("q") or "").strip()
        if query:
            qs = qs.filter(
                Q(full_name__icontains=query)
                | Q(phone__icontains=query)
                | Q(tracking_code__icontains=query)
                | Q(subject__icontains=query)
                | Q(message__icontains=query)
            )

        paginator = StandardPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        serializer = SupportTicketSerializer(page, many=True)
        response = paginator.get_paginated_response(serializer.data)
        response.data["counts"] = {
            value: SupportTicket.objects.filter(status=value).count()
            for value in SupportTicket.Status.values
        }
        return response

    def post(self, request):
        serializer = SupportCreateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        ticket = serializer.save()
        payload = SupportTicketSerializer(ticket).data
        return Response(
            {
                "detail": (
                    f"تیکت پشتیبانی شما با کد پیگیری {ticket.tracking_code} ثبت شد. "
                    "تیم پشتیبانی ایران ملک در کوتاه‌ترین زمان پاسخ می‌دهد."
                ),
                "ticket": payload,
            },
            status=status.HTTP_201_CREATED,
        )


class SupportDetailView(APIView):
    permission_classes = [IsAdminUser]

    def patch(self, request, pk):
        ticket = get_object_or_404(SupportTicket, pk=pk)
        serializer = SupportUpdateSerializer(ticket, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {
                "detail": "تیکت پشتیبانی به‌روزرسانی شد.",
                "ticket": SupportTicketSerializer(ticket).data,
            }
        )
