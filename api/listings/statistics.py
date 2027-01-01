"""Aggregated public market statistics for the Iran Malek statistics page."""

from datetime import timedelta

from django.db.models import (
    Avg,
    Count,
    ExpressionWrapper,
    F,
    FloatField,
    Max,
    Q,
)
from django.db.models.functions import TruncMonth
from django.utils import timezone

from agencies.models import Agency
from locations.models import City

from .models import Listing


class StatisticsFilterError(ValueError):
    """Raised when a statistics query parameter is not valid."""


FA_DIGITS = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")

SALE_PSM_EXPR = ExpressionWrapper(F("sale_price") * 1.0 / F("area"), output_field=FloatField())
DEPOSIT_PSM_EXPR = ExpressionWrapper(F("deposit") * 1.0 / F("area"), output_field=FloatField())

SALE_PRICE_BANDS = [
    ("under_2b", "زیر ۲ میلیارد تومان", None, 2_000_000_000),
    ("2b_5b", "۲ تا ۵ میلیارد تومان", 2_000_000_000, 5_000_000_000),
    ("5b_10b", "۵ تا ۱۰ میلیارد تومان", 5_000_000_000, 10_000_000_000),
    ("10b_20b", "۱۰ تا ۲۰ میلیارد تومان", 10_000_000_000, 20_000_000_000),
    ("over_20b", "بیش از ۲۰ میلیارد تومان", 20_000_000_000, None),
]

DEPOSIT_BANDS = [
    ("under_200m", "زیر ۲۰۰ میلیون تومان", None, 200_000_000),
    ("200m_500m", "۲۰۰ تا ۵۰۰ میلیون تومان", 200_000_000, 500_000_000),
    ("500m_1b", "۵۰۰ میلیون تا ۱ میلیارد تومان", 500_000_000, 1_000_000_000),
    ("1b_3b", "۱ تا ۳ میلیارد تومان", 1_000_000_000, 3_000_000_000),
    ("over_3b", "بیش از ۳ میلیارد تومان", 3_000_000_000, None),
]

METRIC_ANNOTATIONS = {
    "avg_sale_price": Avg("sale_price", filter=Q(sale_price__gt=0)),
    "avg_deposit": Avg("deposit", filter=Q(deposit__gt=0)),
    "avg_monthly_rent": Avg("monthly_rent", filter=Q(monthly_rent__gt=0)),
    "avg_sale_psm": Avg(SALE_PSM_EXPR, filter=Q(sale_price__gt=0, area__gt=0)),
    "avg_deposit_psm": Avg(DEPOSIT_PSM_EXPR, filter=Q(deposit__gt=0, area__gt=0)),
    "avg_area": Avg("area", filter=Q(area__gt=0)),
}


def active_listings_queryset():
    now = timezone.now()
    return Listing.objects.filter(status=Listing.Status.ACTIVE).filter(
        Q(expires_at__isnull=True) | Q(expires_at__gt=now)
    )


def _share(count, total):
    if not total:
        return 0.0
    return round((count / total) * 100, 1)


def _as_int(value):
    if value is None:
        return None
    return int(round(float(value)))


def _as_float(value, digits=1):
    if value is None:
        return None
    return round(float(value), digits)


def _metric_payload(row):
    return {
        "avg_sale_price": _as_int(row.get("avg_sale_price")),
        "avg_deposit": _as_int(row.get("avg_deposit")),
        "avg_monthly_rent": _as_int(row.get("avg_monthly_rent")),
        "avg_sale_psm": _as_int(row.get("avg_sale_psm")),
        "avg_deposit_psm": _as_int(row.get("avg_deposit_psm")),
        "avg_area": _as_float(row.get("avg_area")),
    }


def parse_statistics_filters(params):
    deal_type = (params.get("deal_type") or "").strip()
    if deal_type and deal_type not in Listing.DealType.values:
        raise StatisticsFilterError("نوع معامله انتخاب‌شده معتبر نیست.")

    property_type = (params.get("property_type") or "").strip()
    if property_type and property_type not in Listing.PropertyType.values:
        raise StatisticsFilterError("نوع ملک انتخاب‌شده معتبر نیست.")

    city = (params.get("city") or "").strip()
    if city and not City.objects.filter(slug=city, is_active=True).exists():
        raise StatisticsFilterError("شهر انتخاب‌شده معتبر نیست.")

    province = (params.get("province") or "").strip()
    if province and not City.objects.filter(province=province, is_active=True).exists():
        raise StatisticsFilterError("استان انتخاب‌شده معتبر نیست.")

    return {
        "deal_type": deal_type,
        "property_type": property_type,
        "city": city,
        "province": province,
    }


def _apply_filters(queryset, filters):
    if filters["deal_type"]:
        queryset = queryset.filter(deal_type=filters["deal_type"])
    if filters["property_type"]:
        queryset = queryset.filter(property_type=filters["property_type"])
    if filters["city"]:
        queryset = queryset.filter(city__slug=filters["city"])
    if filters["province"]:
        queryset = queryset.filter(city__province=filters["province"])
    return queryset


def _build_options(active):
    deal_counts = {
        row["deal_type"]: row["listing_count"]
        for row in active.values("deal_type").annotate(listing_count=Count("id"))
    }
    property_counts = {
        row["property_type"]: row["listing_count"]
        for row in active.values("property_type").annotate(listing_count=Count("id"))
    }
    city_rows = (
        active.values("city_id", "city__name", "city__slug", "city__province")
        .annotate(listing_count=Count("id"))
        .order_by("-listing_count", "city__name")
    )
    province_rows = (
        active.values("city__province")
        .annotate(listing_count=Count("id"))
        .order_by("-listing_count", "city__province")
    )
    return {
        "deal_types": [
            {"value": value, "label": label, "count": deal_counts.get(value, 0)}
            for value, label in Listing.DealType.choices
        ],
        "property_types": [
            {"value": value, "label": label, "count": property_counts.get(value, 0)}
            for value, label in Listing.PropertyType.choices
        ],
        "cities": [
            {
                "id": row["city_id"],
                "name": row["city__name"],
                "slug": row["city__slug"],
                "province": row["city__province"],
                "listing_count": row["listing_count"],
            }
            for row in city_rows
        ],
        "provinces": [
            {"name": row["city__province"], "listing_count": row["listing_count"]}
            for row in province_rows
        ],
    }


def _grouped_breakdown(base, field, choices, total):
    rows = {
        row[field]: row
        for row in base.values(field).annotate(listing_count=Count("id"), **METRIC_ANNOTATIONS)
    }
    result = []
    for value, label in choices:
        row = rows.get(value)
        count = row["listing_count"] if row else 0
        result.append(
            {
                "value": value,
                "label": label,
                "count": count,
                "share": _share(count, total),
                **_metric_payload(row or {}),
            }
        )
    return result


def _price_bands(base, field, bands):
    aggregates = {}
    for key, _label, low, high in bands:
        condition = Q(**{f"{field}__gt": 0})
        if low is not None:
            condition &= Q(**{f"{field}__gte": low})
        if high is not None:
            condition &= Q(**{f"{field}__lt": high})
        aggregates[f"band_{key}"] = Count("id", filter=condition)
    row = base.aggregate(**aggregates)
    band_total = sum(row.values())
    return {
        "total": band_total,
        "bands": [
            {
                "key": key,
                "label": label,
                "min": low,
                "max": high,
                "count": row[f"band_{key}"],
                "share": _share(row[f"band_{key}"], band_total),
            }
            for key, label, low, high in bands
        ],
    }


def _build_monthly_trend(filters, now):
    local_now = timezone.localtime(now)
    month_start = local_now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    month_starts = []
    cursor = month_start
    for _ in range(12):
        month_starts.append(cursor)
        if cursor.month == 1:
            cursor = cursor.replace(year=cursor.year - 1, month=12)
        else:
            cursor = cursor.replace(month=cursor.month - 1)
    month_starts.reverse()
    trend_start = month_starts[0]
    months = [(value.year, value.month) for value in month_starts]

    trend_qs = Listing.objects.filter(
        published_at__gte=trend_start, published_at__lte=now
    ).exclude(
        status__in=[Listing.Status.DRAFT, Listing.Status.PENDING, Listing.Status.REJECTED]
    )
    trend_qs = _apply_filters(trend_qs, filters)
    rows = (
        trend_qs.annotate(month=TruncMonth("published_at"))
        .values("month")
        .annotate(
            count=Count("id"),
            sale=Count("id", filter=Q(deal_type=Listing.DealType.SALE)),
            rent=Count("id", filter=Q(deal_type=Listing.DealType.RENT)),
            full_mortgage=Count("id", filter=Q(deal_type=Listing.DealType.FULL_MORTGAGE)),
        )
        .order_by("month")
    )
    counts = {
        (timezone.localtime(row["month"]).year, timezone.localtime(row["month"]).month): row
        for row in rows
        if row["month"] is not None
    }
    trend = []
    for year, month in months:
        row = counts.get((year, month))
        trend.append(
            {
                "month": f"{year:04d}-{month:02d}",
                "count": row["count"] if row else 0,
                "sale": row["sale"] if row else 0,
                "rent": row["rent"] if row else 0,
                "full_mortgage": row["full_mortgage"] if row else 0,
            }
        )
    return trend


def build_market_statistics(params):
    filters = parse_statistics_filters(params)
    now = timezone.now()
    active = active_listings_queryset()
    options = _build_options(active)

    base = _apply_filters(active, filters)
    total = base.count()

    summary_agg = base.aggregate(
        latest_update=Max("updated_at"),
        **METRIC_ANNOTATIONS,
    )

    summary = {
        "active_listings": total,
        "verified_agencies": Agency.objects.filter(
            status=Agency.Status.VERIFIED, is_own_branch=False
        ).count(),
        "official_branches": Agency.objects.filter(
            status=Agency.Status.VERIFIED, is_own_branch=True
        ).count(),
        "covered_cities": base.values("city_id").distinct().count(),
        "covered_provinces": base.values("city__province").distinct().count(),
        "covered_districts": base.values("district_id").distinct().count(),
        "covered_neighborhoods": base.exclude(neighborhood=None)
        .values("neighborhood_id")
        .distinct()
        .count(),
        "investment_listings": base.filter(is_investment=True).count(),
        "featured_listings": base.filter(is_featured=True).count(),
        "added_last_30_days": base.filter(
            published_at__gte=now - timedelta(days=30)
        ).count(),
        "average_area": _as_float(summary_agg["avg_area"]),
        "avg_sale_price": _as_int(summary_agg["avg_sale_price"]),
        "avg_sale_psm": _as_int(summary_agg["avg_sale_psm"]),
        "avg_deposit": _as_int(summary_agg["avg_deposit"]),
        "avg_deposit_psm": _as_int(summary_agg["avg_deposit_psm"]),
        "avg_monthly_rent": _as_int(summary_agg["avg_monthly_rent"]),
    }

    deal_type_breakdown = _grouped_breakdown(
        base, "deal_type", Listing.DealType.choices, total
    )
    property_type_breakdown = _grouped_breakdown(
        base, "property_type", Listing.PropertyType.choices, total
    )

    province_breakdown = []
    for row in (
        base.values("city__province")
        .annotate(
            listing_count=Count("id"),
            cities_count=Count("city_id", distinct=True),
            **METRIC_ANNOTATIONS,
        )
        .order_by("-listing_count", "city__province")
    ):
        province_breakdown.append(
            {
                "name": row["city__province"],
                "listing_count": row["listing_count"],
                "cities_count": row["cities_count"],
                "share": _share(row["listing_count"], total),
                **_metric_payload(row),
            }
        )

    city_ranking = []
    for row in (
        base.values("city_id", "city__name", "city__slug", "city__province")
        .annotate(listing_count=Count("id"), **METRIC_ANNOTATIONS)
        .order_by("-listing_count", "city__name")[:20]
    ):
        city_ranking.append(
            {
                "id": row["city_id"],
                "name": row["city__name"],
                "slug": row["city__slug"],
                "province": row["city__province"],
                "listing_count": row["listing_count"],
                "share": _share(row["listing_count"], total),
                **_metric_payload(row),
            }
        )

    district_ranking = []
    for row in (
        base.values(
            "district_id",
            "district__number",
            "district__name",
            "district__slug",
            "city__name",
            "city__slug",
        )
        .annotate(listing_count=Count("id"), **METRIC_ANNOTATIONS)
        .order_by("-listing_count", "district__name")[:12]
    ):
        label = (
            f"منطقه {str(row['district__number']).translate(FA_DIGITS)} - {row['district__name']}"
            if row["city__slug"] == "tehran"
            else row["district__name"]
        )
        district_ranking.append(
            {
                "id": row["district_id"],
                "number": row["district__number"],
                "name": row["district__name"],
                "label": label,
                "slug": row["district__slug"],
                "city_name": row["city__name"],
                "city_slug": row["city__slug"],
                "listing_count": row["listing_count"],
                "share": _share(row["listing_count"], total),
                **_metric_payload(row),
            }
        )

    latest_update = summary_agg["latest_update"]
    return {
        "generated_at": now.isoformat(),
        "last_updated": (
            timezone.localtime(latest_update).isoformat() if latest_update else None
        ),
        "filters": {
            "deal_type": filters["deal_type"] or None,
            "property_type": filters["property_type"] or None,
            "city": filters["city"] or None,
            "province": filters["province"] or None,
        },
        "options": options,
        "summary": summary,
        "deal_type_breakdown": deal_type_breakdown,
        "property_type_breakdown": property_type_breakdown,
        "province_breakdown": province_breakdown,
        "city_ranking": city_ranking,
        "district_ranking": district_ranking,
        "price_distribution": {
            "sale_price": _price_bands(base, "sale_price", SALE_PRICE_BANDS),
            "deposit": _price_bands(base, "deposit", DEPOSIT_BANDS),
        },
        "monthly_trend": _build_monthly_trend(filters, now),
    }
