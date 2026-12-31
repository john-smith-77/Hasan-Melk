from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from agencies.models import AgencyMember
from config.pagination import StandardPagination

from .models import Lead
from .serializers import LeadCreateSerializer, LeadSerializer, LeadUpdateSerializer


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
