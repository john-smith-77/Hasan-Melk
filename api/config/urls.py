from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path, re_path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.routers import DefaultRouter

from accounts.views import CSRFView, LogoutView, MeView, OTPRequestView, OTPVerifyView
from agencies.views import AgencyViewSet, BranchViewSet, MyAgencyView
from blog.views import (
    BlogAdminDetailView,
    BlogAdminListCreateView,
    BlogMetaView,
    BlogPostDetailView,
    BlogPostListView,
)
from leads.views import (
    ConsultationDetailView,
    ConsultationListCreateView,
    ConsultationMetaView,
    LeadDetailView,
    LeadListCreateView,
    SupportDetailView,
    SupportListCreateView,
    SupportMetaView,
    SupportTrackView,
)
from listings.moderation_views import (
    ModerationAgencyApproveView,
    ModerationAgencyListView,
    ModerationAgencyRejectView,
    ModerationListingApproveView,
    ModerationListingInvestmentView,
    ModerationListingListView,
    ModerationListingRejectView,
    ModerationReportListView,
    ModerationReportResolveView,
    ModerationSummaryView,
)
from listings.views import (
    AssistantView,
    DashboardSummaryView,
    FavoriteListView,
    HomeView,
    InvestmentOverviewView,
    ListingViewSet,
    MarketStatisticsView,
    SavedSearchViewSet,
)
from locations.views import LocationsView

router = DefaultRouter()
router.register("listings", ListingViewSet, basename="listing")
router.register("agencies", AgencyViewSet, basename="agency")
router.register("branches", BranchViewSet, basename="branch")
router.register("saved-searches", SavedSearchViewSet, basename="saved-search")


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    return Response({"status": "ok", "service": "iran-malek-api", "version": "1.0.0"})


api_v1 = [
    path("health/", health, name="health"),
    path("home/", HomeView.as_view(), name="home"),
    path("investment/", InvestmentOverviewView.as_view(), name="investment-overview"),
    path("statistics/", MarketStatisticsView.as_view(), name="market-statistics"),
    path("assistant/", AssistantView.as_view(), name="assistant"),
    path("locations/", LocationsView.as_view(), name="locations"),
    path("dashboard/summary/", DashboardSummaryView.as_view(), name="dashboard-summary"),
    # Auth
    path("auth/csrf/", CSRFView.as_view(), name="auth-csrf"),
    path("auth/otp/request/", OTPRequestView.as_view(), name="auth-otp-request"),
    path("auth/otp/verify/", OTPVerifyView.as_view(), name="auth-otp-verify"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    # Agencies & favorites
    path("my-agency/", MyAgencyView.as_view(), name="my-agency"),
    path("favorites/", FavoriteListView.as_view(), name="favorites"),
    # Leads
    path("leads/", LeadListCreateView.as_view(), name="leads"),
    path("leads/<int:pk>/", LeadDetailView.as_view(), name="lead-detail"),
    # Property consultations
    path("consultations/meta/", ConsultationMetaView.as_view(), name="consultations-meta"),
    path("consultations/", ConsultationListCreateView.as_view(), name="consultations"),
    path("consultations/<int:pk>/", ConsultationDetailView.as_view(), name="consultation-detail"),
    # Blog (public)
    path("blog/meta/", BlogMetaView.as_view(), name="blog-meta"),
    path("blog/manage/", BlogAdminListCreateView.as_view(), name="blog-admin-list"),
    path("blog/manage/<int:pk>/", BlogAdminDetailView.as_view(), name="blog-admin-detail"),
    path("blog/", BlogPostListView.as_view(), name="blog-list"),
    re_path(r"^blog/(?P<slug>[^/]+)/$", BlogPostDetailView.as_view(), name="blog-detail"),
    # Support tickets
    path("support/meta/", SupportMetaView.as_view(), name="support-meta"),
    path("support/track/", SupportTrackView.as_view(), name="support-track"),
    path("support/", SupportListCreateView.as_view(), name="support-tickets"),
    path("support/<int:pk>/", SupportDetailView.as_view(), name="support-ticket-detail"),
    # Moderation
    path("moderation/summary/", ModerationSummaryView.as_view(), name="moderation-summary"),
    path("moderation/listings/", ModerationListingListView.as_view(), name="moderation-listings"),
    path(
        "moderation/listings/<int:pk>/approve/",
        ModerationListingApproveView.as_view(),
        name="moderation-listing-approve",
    ),
    path(
        "moderation/listings/<int:pk>/reject/",
        ModerationListingRejectView.as_view(),
        name="moderation-listing-reject",
    ),
    path(
        "moderation/listings/<int:pk>/investment/",
        ModerationListingInvestmentView.as_view(),
        name="moderation-listing-investment",
    ),
    path("moderation/agencies/", ModerationAgencyListView.as_view(), name="moderation-agencies"),
    path(
        "moderation/agencies/<int:pk>/approve/",
        ModerationAgencyApproveView.as_view(),
        name="moderation-agency-approve",
    ),
    path(
        "moderation/agencies/<int:pk>/reject/",
        ModerationAgencyRejectView.as_view(),
        name="moderation-agency-reject",
    ),
    path("moderation/reports/", ModerationReportListView.as_view(), name="moderation-reports"),
    path(
        "moderation/reports/<int:pk>/resolve/",
        ModerationReportResolveView.as_view(),
        name="moderation-report-resolve",
    ),
    path("", include(router.urls)),
]

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/", include(api_v1)),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
