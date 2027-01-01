from django.db.models import Count, Q
from django.db.models.functions import Now
from django.shortcuts import get_object_or_404
from rest_framework import status, viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Agency, AgencyMember
from .serializers import (
    AgencyMeSerializer,
    AgencyPublicSerializer,
    AgencyWriteSerializer,
    BranchPublicSerializer,
)


def annotated_agencies():
    active_q = Q(listings__status="active") & (
        Q(listings__expires_at__isnull=True) | Q(listings__expires_at__gt=Now())
    )
    return Agency.objects.select_related("city").annotate(
        active_listings_count=Count("listings", filter=active_q, distinct=True)
    )


class AgencyViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AgencyPublicSerializer
    permission_classes = [AllowAny]
    lookup_field = "slug"
    pagination_class = None

    def get_queryset(self):
        return annotated_agencies().filter(
            status=Agency.Status.VERIFIED, is_own_branch=False
        )


class BranchViewSet(viewsets.ReadOnlyModelViewSet):
    """Public official branches owned and operated by Hasan Malek."""

    serializer_class = BranchPublicSerializer
    permission_classes = [AllowAny]
    lookup_field = "slug"
    pagination_class = None

    def get_queryset(self):
        return (
            annotated_agencies()
            .filter(status=Agency.Status.VERIFIED, is_own_branch=True)
            .order_by("id")
        )


class MyAgencyView(APIView):
    permission_classes = [IsAuthenticated]

    def _membership(self, user):
        return (
            AgencyMember.objects.filter(user=user, is_active=True)
            .select_related("agency", "agency__city")
            .first()
        )

    def _payload(self, agency, role, role_label):
        agency = annotated_agencies().get(pk=agency.pk)
        return {
            "agency": AgencyMeSerializer(agency, context={"request": self.request}).data,
            "role": role,
            "role_label": role_label,
        }

    def get(self, request):
        membership = self._membership(request.user)
        if not membership:
            return Response({"agency": None, "role": None, "role_label": None})
        return Response(self._payload(membership.agency, membership.role, membership.get_role_display()))

    def post(self, request):
        if self._membership(request.user):
            return Response(
                {"detail": "شما در حال حاضر عضو یک آژانس هستید."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        serializer = AgencyWriteSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        agency = serializer.save()
        return Response(
            self._payload(agency, AgencyMember.Role.OWNER, "مدیر"),
            status=status.HTTP_201_CREATED,
        )

    def patch(self, request):
        return self._update(request)

    def put(self, request):
        return self._update(request)

    def _update(self, request):
        membership = self._membership(request.user)
        if not membership:
            return Response(
                {"detail": "هنوز آژانسی برای شما ثبت نشده است."},
                status=status.HTTP_404_NOT_FOUND,
            )
        agency = membership.agency
        can_edit = agency.owner_id == request.user.id or membership.role in {
            AgencyMember.Role.OWNER,
            AgencyMember.Role.MANAGER,
        }
        if not can_edit:
            raise PermissionDenied("فقط مدیر آژانس می‌تواند اطلاعات آژانس را ویرایش کند.")
        serializer = AgencyWriteSerializer(
            agency, data=request.data, partial=True, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        agency = serializer.save()
        return Response(self._payload(agency, membership.role, membership.get_role_display()))
