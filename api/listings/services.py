"""Domain helpers shared between views, admin actions and the demo seeder."""

from datetime import timedelta

from django.conf import settings
from django.utils import timezone

from .models import Listing


def listing_submission_errors(listing: Listing) -> list[str]:
    errors: list[str] = []
    if len((listing.title or "").strip()) < 5:
        errors.append("عنوان آگهی را کامل وارد کنید.")
    if len((listing.description or "").strip()) < 20:
        errors.append("توضیحات آگهی باید حداقل ۲۰ حرف باشد.")
    if not listing.area or listing.area < 1:
        errors.append("متراژ ملک را وارد کنید.")
    if not listing.district_id:
        errors.append("منطقه ملک را انتخاب کنید.")
    if listing.latitude is None or listing.longitude is None:
        errors.append("موقعیت تقریبی ملک را روی نقشه مشخص کنید.")

    if listing.deal_type == Listing.DealType.SALE:
        if not listing.sale_price or listing.sale_price <= 0:
            errors.append("قیمت فروش را وارد کنید.")
    elif listing.deal_type == Listing.DealType.RENT:
        if not listing.monthly_rent or listing.monthly_rent <= 0:
            errors.append("مبلغ اجاره ماهانه را وارد کنید.")
        if listing.deposit is None or listing.deposit < 0:
            errors.append("مبلغ ودیعه را وارد کنید (در صورت نداشتن ودیعه، صفر).")
    elif listing.deal_type == Listing.DealType.FULL_MORTGAGE:
        if not listing.deposit or listing.deposit <= 0:
            errors.append("مبلغ رهن کامل را وارد کنید.")

    if listing.property_type in {Listing.PropertyType.APARTMENT, Listing.PropertyType.HOUSE}:
        if listing.bedrooms is None:
            errors.append("تعداد خواب را وارد کنید.")
    if listing.property_type == Listing.PropertyType.APARTMENT:
        if listing.floor is None:
            errors.append("طبقه واحد را وارد کنید.")
        if not listing.total_floors:
            errors.append("تعداد کل طبقات ساختمان را وارد کنید.")

    if not listing.media.exists():
        errors.append("حداقل یک تصویر برای آگهی بارگذاری کنید.")
    return errors


def submit_listing(listing: Listing) -> None:
    listing.status = Listing.Status.PENDING
    listing.submitted_at = timezone.now()
    listing.rejection_reason = ""
    listing.save(update_fields=["status", "submitted_at", "rejection_reason", "updated_at"])


def approve_listing(listing: Listing, actor, *, verification_level: str = "", make_featured: bool | None = None) -> None:
    now = timezone.now()
    listing.status = Listing.Status.ACTIVE
    listing.published_at = now
    listing.expires_at = now + timedelta(days=settings.LISTING_EXPIRY_DAYS)
    listing.rejection_reason = ""
    listing.closure = ""
    listing.closed_at = None
    if verification_level:
        listing.verification_level = verification_level
    elif listing.agency_id and listing.agency.status == "verified":
        listing.verification_level = Listing.VerificationLevel.LICENSE
    else:
        listing.verification_level = Listing.VerificationLevel.PHONE
    if make_featured is not None:
        listing.is_featured = make_featured
    listing.save()


def update_investment_fields(
    listing: Listing,
    *,
    is_investment: bool,
    price_good: bool = False,
    growth: bool = False,
    note: str = "",
) -> None:
    """Apply admin-curated investment flags. Tags and note are only kept while enabled."""
    enabled = bool(is_investment)
    listing.is_investment = enabled
    listing.investment_price_good = enabled and bool(price_good)
    listing.investment_growth_potential = enabled and bool(growth)
    cleaned_note = (note or "").strip()[:300]
    listing.investment_note = cleaned_note if enabled else ""


def renew_listing(listing: Listing) -> None:
    now = timezone.now()
    listing.status = Listing.Status.ACTIVE
    listing.closure = ""
    listing.closed_at = None
    listing.published_at = listing.published_at or now
    listing.expires_at = now + timedelta(days=settings.LISTING_EXPIRY_DAYS)
    listing.save()
