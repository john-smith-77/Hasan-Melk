"""Search orchestrator for the Hasan Malek natural-language listing assistant.

Turns parsed filters into database queries, computes real geographic proximity
to amenities (schools, metro stations, hospitals, parks, ...), scores each
listing against the request, and applies a progressive relaxation plan when no
listing matches every constraint.
"""

from __future__ import annotations

from django.db.models import Count, Exists, IntegerField, OuterRef, Q, Subquery, Value
from django.db.models.functions import Coalesce
from django.utils import timezone

from listings.assistant_core import (
    AMENITY_LABELS,
    DEAL_LABELS,
    FEATURE_LABELS,
    PROPERTY_LABELS,
    RENOVATION_LABELS,
    build_search_query,
    fa_num,
    format_distance,
    format_toman,
    haversine_m,
)
from listings.assistant_interpret import INVESTMENT_TAG_LABELS, build_interpretation
from listings.assistant_parser import parse_query
from listings.models import Favorite, Listing
from listings.serializers import ListingListSerializer
from locations.models import Amenity, City, Neighborhood

DEFAULT_LIMIT = 12
MAX_LIMIT = 24
MAX_QUERY_LENGTH = 600
DEFAULT_NEARBY_DISTANCE_M = 1500
SOFT_FILTER_KEYS = [
    "min_sale_price",
    "max_sale_price",
    "min_deposit",
    "max_deposit",
    "min_monthly_rent",
    "max_monthly_rent",
    "min_area",
    "max_area",
    "area_target",
    "min_bedrooms",
    "renovation",
]

EXAMPLES = [
    "یک خانه می‌خواهم که در نزدیکی یک مدرسه باشد",
    "آپارتمان سه‌خوابه اجاره‌ای در تهران نزدیک مترو تا ۳۰ میلیون",
    "خانه ۱۵۰ متری نوساز برای خرید در سعادت‌آباد با پارکینگ",
    "مغازه نزدیک بازار در شیراز",
    "آپارتمان سرمایه‌گذاری با پتانسیل رشد قیمت زیر ۱۰ میلیارد",
    "ویلا نزدیک بیمارستان در مشهد تا ۸ میلیارد",
    "آپارتمان نزدیک دانشگاه در اصفهان",
]


def _public_queryset(user=None):
    now = timezone.now()
    qs = Listing.objects.filter(status=Listing.Status.ACTIVE).filter(
        Q(expires_at__isnull=True) | Q(expires_at__gt=now)
    )
    qs = qs.select_related("city", "district", "neighborhood", "agency", "owner").prefetch_related(
        "media"
    )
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
    qs = qs.annotate(favorite_count=favorite_count)
    if getattr(user, "is_authenticated", False):
        qs = qs.annotate(
            favorited_by_me=Exists(
                Favorite.objects.filter(listing_id=OuterRef("pk"), user_id=user.id)
            )
        )
    else:
        qs = qs.annotate(favorited_by_me=Value(False))
    return qs


def _clone(filters: dict) -> dict:
    copy = {**filters}
    copy["property_types"] = list(filters.get("property_types") or [])
    copy["features"] = list(filters.get("features") or [])
    copy["nearby"] = list(filters.get("nearby") or [])
    return copy


def _area_bounds(filters: dict) -> tuple[int | None, int | None]:
    low, high = filters.get("min_area"), filters.get("max_area")
    target = filters.get("area_target")
    if target and not low and not high:
        low = max(1, int(round(target * 0.8)))
        high = int(round(target * 1.2))
    return low, high


def _apply_filters(qs, filters: dict):
    deal_type = filters.get("deal_type")
    if deal_type in Listing.DealType.values:
        qs = qs.filter(deal_type=deal_type)
    property_types = [item for item in filters.get("property_types") or [] if item in Listing.PropertyType.values]
    if property_types:
        qs = qs.filter(property_type__in=property_types)
    if filters.get("city_slug"):
        qs = qs.filter(city__slug=filters["city_slug"])
    elif filters.get("province"):
        qs = qs.filter(city__province=filters["province"])
    if filters.get("district_slug"):
        qs = qs.filter(district__slug=filters["district_slug"])
    if filters.get("neighborhood_slug"):
        qs = qs.filter(neighborhood__slug=filters["neighborhood_slug"])

    low_area, high_area = _area_bounds(filters)
    if low_area:
        qs = qs.filter(area__gte=low_area)
    if high_area:
        qs = qs.filter(area__lte=high_area)
    if filters.get("min_bedrooms"):
        qs = qs.filter(bedrooms__gte=filters["min_bedrooms"])

    for key, field in (
        ("min_sale_price", "sale_price__gte"),
        ("max_sale_price", "sale_price__lte"),
        ("min_deposit", "deposit__gte"),
        ("max_deposit", "deposit__lte"),
        ("min_monthly_rent", "monthly_rent__gte"),
        ("max_monthly_rent", "monthly_rent__lte"),
    ):
        if filters.get(key):
            qs = qs.filter(**{field: filters[key]})

    for feature in filters.get("features") or []:
        if feature in FEATURE_LABELS:
            qs = qs.filter(**{feature: True})

    if filters.get("renovation") in RENOVATION_LABELS:
        qs = qs.filter(renovation=filters["renovation"])
    if filters.get("verified"):
        qs = qs.exclude(verification_level=Listing.VerificationLevel.NONE)
    if filters.get("featured"):
        qs = qs.filter(is_featured=True)
    if filters.get("investment"):
        qs = qs.filter(is_investment=True)
        tag = filters.get("investment_tag")
        if tag == "price":
            qs = qs.filter(investment_price_good=True)
        elif tag == "growth":
            qs = qs.filter(investment_growth_potential=True)
    return qs


class _GeoIndex:
    """Caches amenity coordinates and location fallbacks for one request."""

    def __init__(self):
        self.city_coords: dict[int, tuple[float, float]] = {}
        for row in City.objects.filter(is_active=True).values("id", "latitude", "longitude"):
            if row["latitude"] is not None and row["longitude"] is not None:
                self.city_coords[row["id"]] = (float(row["latitude"]), float(row["longitude"]))
        self.hood_coords: dict[int, tuple[float, float]] = {}
        for row in Neighborhood.objects.values("id", "latitude", "longitude"):
            if row["latitude"] is not None and row["longitude"] is not None:
                self.hood_coords[row["id"]] = (float(row["latitude"]), float(row["longitude"]))
        self.by_city_kind: dict[tuple[int, str], list[tuple[float, float, str]]] = {}
        self.by_kind: dict[str, list[tuple[float, float, str]]] = {}
        for row in Amenity.objects.filter(is_active=True).values(
            "city_id", "kind", "name", "latitude", "longitude"
        ):
            point = (float(row["latitude"]), float(row["longitude"]), row["name"])
            self.by_city_kind.setdefault((row["city_id"], row["kind"]), []).append(point)
            self.by_kind.setdefault(row["kind"], []).append(point)
        self.available_kinds = set(self.by_kind)

    def listing_point(self, listing) -> tuple[float, float] | None:
        if listing.latitude is not None and listing.longitude is not None:
            return float(listing.latitude), float(listing.longitude)
        if listing.neighborhood_id and listing.neighborhood_id in self.hood_coords:
            return self.hood_coords[listing.neighborhood_id]
        return self.city_coords.get(listing.city_id)

    def nearest(self, listing, kind: str) -> dict | None:
        point = self.listing_point(listing)
        candidates = self.by_city_kind.get((listing.city_id, kind))
        if not candidates:
            candidates = self.by_kind.get(kind)
        if not point or not candidates:
            return None
        best = None
        for lat, lng, name in candidates:
            distance = haversine_m(point[0], point[1], lat, lng)
            if best is None or distance < best[0]:
                best = (distance, name)
        if best is None:
            return None
        return {"distance_m": int(round(best[0])), "name": best[1]}


def _relaxation_plan(filters: dict) -> list[tuple[dict, list[str]]]:
    """Return (filters, cumulative_labels) attempts in order of specificity."""
    attempts: list[tuple[dict, list[str]]] = [(filters, [])]

    soft = _clone(filters)
    soft_labels: list[str] = []
    changed = False
    for key in SOFT_FILTER_KEYS:
        if soft.get(key) is not None:
            soft[key] = None
            changed = True
    if soft.get("features"):
        soft["features"] = []
        changed = True
    if changed:
        soft_labels = ["محدودیت‌های بودجه، متراژ، تعداد خواب، امکانات و وضعیت بازسازی نادیده گرفته شد."]
        if _state_key(soft) != _state_key(filters):
            attempts.append((soft, soft_labels))

    accumulated_labels = list(soft_labels)

    widened = _clone(soft)
    if widened.get("nearby"):
        current = widened.get("nearby_max_distance_m") or DEFAULT_NEARBY_DISTANCE_M
        widened["nearby_max_distance_m"] = min(15000, max(current * 3, current + 1500))
        widened_labels = [
            *accumulated_labels,
            f"محدوده فاصله تا امکانات تا {format_distance(widened['nearby_max_distance_m'])} افزایش یافت.",
        ]
        if _state_key(widened) != _state_key(soft):
            attempts.append((widened, widened_labels))
        accumulated_labels = widened_labels
    else:
        widened = soft

    loose = _clone(widened)
    loose_changed = False
    for key in ("property_types", "features"):
        if loose.get(key):
            loose[key] = []
            loose_changed = True
    for key in ("verified", "featured", "investment", "investment_tag"):
        if loose.get(key):
            loose[key] = False if key != "investment_tag" else None
            loose_changed = True
    if loose_changed:
        loose_labels = [
            *accumulated_labels,
            "نوع ملک و برخی محدودیت‌های تکمیلی حذف شد.",
        ]
        if _state_key(loose) != _state_key(widened):
            attempts.append((loose, loose_labels))
        accumulated_labels = loose_labels
    else:
        loose = widened

    if loose.get("nearby"):
        far = _clone(loose)
        far["nearby"] = []
        far_labels = [*accumulated_labels, "شرط نزدیکی به امکانات حذف شد."]
        if _state_key(far) != _state_key(loose):
            attempts.append((far, far_labels))
        loose = far

    return attempts


def _state_key(filters: dict) -> tuple:
    return tuple(
        (key, tuple(value) if isinstance(value, list) else value)
        for key, value in sorted(filters.items())
        if key != "sort"
    )


def _evaluate(listings, filters: dict, geo: _GeoIndex):
    requested_nearby = [kind for kind in filters.get("nearby") or [] if kind in geo.available_kinds]
    distance_limit = filters.get("nearby_max_distance_m") or DEFAULT_NEARBY_DISTANCE_M
    evaluations = []
    for listing in listings:
        nearest: dict[str, dict] = {}
        for kind in requested_nearby:
            info = geo.nearest(listing, kind)
            if info is None:
                continue
            info.update(
                {
                    "kind": kind,
                    "kind_label": AMENITY_LABELS.get(kind, kind),
                    "max_distance_m": distance_limit,
                    "distance_label": format_distance(info["distance_m"]),
                }
            )
            nearest[kind] = info
        if requested_nearby:
            if len(nearest) < len(requested_nearby):
                continue
            if any(info["distance_m"] > distance_limit for info in nearest.values()):
                continue
        evaluations.append((listing, nearest))
    return evaluations


def _price_parts(listing) -> list[str]:
    parts: list[str] = []
    if listing.sale_price:
        parts.append(f"قیمت {format_toman(listing.sale_price)}")
    if listing.deposit:
        parts.append(f"ودیعه {format_toman(listing.deposit)}")
    if listing.monthly_rent:
        parts.append(f"اجاره ماهانه {format_toman(listing.monthly_rent)}")
    return parts


def _score_listing(listing, filters: dict, nearest: dict) -> tuple[int, list[str]]:
    score = 12
    reasons: list[str] = []
    has_criteria = False

    if filters.get("property_types"):
        has_criteria = True
        score += 8
        reasons.append(
            f"{PROPERTY_LABELS.get(listing.property_type, listing.get_property_type_display())}"
        )
    if filters.get("deal_type"):
        has_criteria = True
        score += 6
        deal_label = DEAL_LABELS.get(listing.deal_type, listing.get_deal_type_display())
        if reasons:
            reasons[-1] = f"{reasons[-1]} برای {deal_label}"
        else:
            reasons.append(f"مناسب برای {deal_label}")

    location_bits = []
    if filters.get("neighborhood_name"):
        has_criteria = True
        location_bits = [
            listing.city.name,
            f"محله {listing.neighborhood.name if listing.neighborhood else filters['neighborhood_name']}",
        ]
        score += 8
    elif filters.get("district_name") or filters.get("district_slug"):
        has_criteria = True
        location_bits = [listing.city.name, listing.district.name]
        score += 6
    elif filters.get("city_slug") or filters.get("province"):
        has_criteria = True
        location_bits = [listing.city.name]
        score += 4
    if location_bits:
        reasons.append("در " + "، ".join(location_bits))

    if filters.get("min_bedrooms"):
        has_criteria = True
        score += 4
        if listing.bedrooms is not None:
            reasons.append(f"{fa_num(listing.bedrooms)} خواب")

    area_low, area_high = _area_bounds(filters)
    if area_low or area_high:
        has_criteria = True
        score += 5
        reasons.append(f"متراژ {fa_num(listing.area)} متر")

    price_filtered = any(
        filters.get(key)
        for key in (
            "min_sale_price",
            "max_sale_price",
            "min_deposit",
            "max_deposit",
            "min_monthly_rent",
            "max_monthly_rent",
        )
    )
    if price_filtered:
        has_criteria = True
        score += 5
        parts = _price_parts(listing)
        if parts:
            reasons.append("، ".join(parts))

    for feature in filters.get("features") or []:
        if getattr(listing, feature, False):
            has_criteria = True
            score += 3
            reasons.append(f"دارای {FEATURE_LABELS.get(feature, feature)}")

    if filters.get("renovation"):
        has_criteria = True
        score += 3
        reasons.append(RENOVATION_LABELS.get(listing.renovation, listing.renovation or ""))

    if filters.get("verified") and listing.verification_level != Listing.VerificationLevel.NONE:
        has_criteria = True
        score += 3
        reasons.append("آگهی تأییدشده")
    if filters.get("featured") and listing.is_featured:
        has_criteria = True
        score += 2
        reasons.append("آگهی ویژه")
    if filters.get("investment") and listing.is_investment:
        has_criteria = True
        score += 4
        tag = filters.get("investment_tag")
        if tag:
            reasons.append(f"فرصت سرمایه‌گذاری ({INVESTMENT_TAG_LABELS.get(tag, tag)})")
        else:
            reasons.append("فرصت سرمایه‌گذاری")

    if nearest:
        has_criteria = True
        distance_limit = max(
            1,
            next(iter(nearest.values())).get("max_distance_m") or DEFAULT_NEARBY_DISTANCE_M,
        )
        for kind, info in nearest.items():
            closeness = max(0.0, min(1.0, 1 - info["distance_m"] / distance_limit))
            score += 18 + 12 * closeness
        closest = sorted(nearest.values(), key=lambda item: item["distance_m"])
        for info in closest:
            reasons.append(
                f"{info['distance_label']} تا {info['kind_label']} ({info['name']})"
            )

    if not has_criteria:
        reasons.append("پیشنهاد پیش‌فرض دستیار برای این درخواست")

    score = max(0, min(100, int(round(score))))
    return score, reasons[:6]


def _sort_price(listing):
    return listing.sale_price or listing.monthly_rent or listing.deposit


def _sort_rows(rows: list[dict], sort: str) -> list[dict]:
    def newest_key(row):
        listing = row["listing"]
        moment = listing.published_at or listing.created_at
        return moment.timestamp() if moment else 0

    if sort == "price_asc":
        return sorted(rows, key=lambda row: (_sort_price(row["listing"]) is None, _sort_price(row["listing"]) or 0, -row["score"]))
    if sort == "price_desc":
        return sorted(rows, key=lambda row: (-(_sort_price(row["listing"]) or 0), -row["score"]))
    if sort == "newest":
        return sorted(rows, key=lambda row: (newest_key(row), row["score"]), reverse=True)
    if sort == "area_desc":
        return sorted(rows, key=lambda row: (-row["listing"].area, -row["score"]))
    if sort == "most_viewed":
        return sorted(rows, key=lambda row: (-row["listing"].views_count, -row["score"]))
    rows = sorted(
        rows,
        key=lambda row: (
            row["listing"].published_at or row["listing"].created_at,
            row["listing"].id,
        ),
        reverse=True,
    )
    return sorted(rows, key=lambda row: (-row["score"], -int(row["listing"].is_featured)))


def _run_attempt(base_qs, filters: dict, geo: _GeoIndex, sort: str):
    qs = _apply_filters(base_qs, filters)
    listings = list(qs)
    evaluations = _evaluate(listings, filters, geo)
    rows = []
    for listing, nearest in evaluations:
        score, reasons = _score_listing(listing, filters, nearest)
        rows.append(
            {
                "listing": listing,
                "score": score,
                "reasons": reasons,
                "nearest": nearest,
            }
        )
    rows = _sort_rows(rows, sort)
    return rows


def _effective_filters(filters: dict) -> dict:
    effective = _clone(filters)
    low, high = _area_bounds(effective)
    if low and not effective.get("min_area"):
        effective["min_area"] = low
    if high and not effective.get("max_area"):
        effective["max_area"] = high
    return effective


def search_listings(query: str, *, request=None, limit: int = DEFAULT_LIMIT, use_llm: bool | None = None):
    query = (query or "").strip()[:MAX_QUERY_LENGTH]
    if not query:
        raise ValueError("درخواست خود را بنویسید.")
    limit = max(1, min(int(limit or DEFAULT_LIMIT), MAX_LIMIT))

    filters, engine = parse_query(query, use_llm=use_llm)
    interpretation = build_interpretation(filters)

    geo = _GeoIndex()
    requested_nearby = list(filters.get("nearby") or [])
    unavailable = [kind for kind in requested_nearby if kind not in geo.available_kinds]
    if unavailable:
        labels = "، ".join(AMENITY_LABELS.get(kind, kind) for kind in unavailable)
        interpretation.setdefault("notes", []).append(
            f"داده مکانی برای {labels} ثبت نشده است؛ این شرط در نتایج لحاظ نشد."
        )

    user = getattr(request, "user", None) if request else None
    base_qs = _public_queryset(user)
    sort = filters.get("sort") or "relevance"

    chosen = None
    chosen_filters = filters
    chosen_labels: list[str] = []
    for attempt_filters, labels in _relaxation_plan(filters):
        rows = _run_attempt(base_qs, attempt_filters, geo, sort)
        if rows:
            chosen = rows
            chosen_filters = attempt_filters
            chosen_labels = labels
            break

    rows = chosen or []
    total = len(rows)
    page_rows = rows[:limit]

    serializer = ListingListSerializer(
        [row["listing"] for row in page_rows],
        many=True,
        context={"request": request},
    )
    results = []
    for item, row in zip(serializer.data, page_rows):
        item["match_score"] = row["score"]
        item["match_reasons"] = row["reasons"]
        nearest_items = sorted(row["nearest"].values(), key=lambda info: info["distance_m"])
        item["nearest_amenities"] = nearest_items
        item["nearest_amenity"] = nearest_items[0] if nearest_items else None
        results.append(item)

    relaxed = bool(chosen_labels) and _state_key(chosen_filters) != _state_key(filters)
    if relaxed:
        interpretation["summary"] = (
            "با فیلترهای دقیق درخواست نتیجه‌ای یافت نشد؛ نتایج زیر با کمی تسهیل در شرایط نمایش داده می‌شوند. "
            + interpretation["summary"]
        )

    effective = _effective_filters(chosen_filters)
    search_query = build_search_query(effective)
    if chosen_filters.get("nearby"):
        # Proximity is explained as sort=relevance; the advanced search doesn't have
        # geographic amenity filters, so keep the rest and let the user refine there.
        pass

    return {
        "query": query,
        "interpretation": interpretation,
        "count": len(results),
        "total": total,
        "limit": limit,
        "relaxed": relaxed,
        "relaxed_labels": chosen_labels if relaxed else [],
        "effective_filters": effective,
        "results": results,
        "search_query": search_query,
        "engine": engine,
        "ai_enabled": engine == "local+ai" or bool(settings_ai_key()),
        "suggestions": [] if rows else [
            "نام شهر یا محله را دقیق‌تر بنویسید.",
            "محدوده بودجه یا متراژ را بازتر در نظر بگیرید.",
            "تعداد خواب یا امکانات را کاهش دهید.",
        ],
    }


def settings_ai_key():
    try:
        from django.conf import settings

        return getattr(settings, "AI_ASSISTANT_API_KEY", "")
    except Exception:
        return ""


def assistant_meta() -> dict:
    ai_enabled = bool(settings_ai_key())
    from listings.assistant_core import amenity_kind_options

    return {
        "examples": [*EXAMPLES, "مغازه نزدیک مترو در تبریز"],
        "engine": "local+ai" if ai_enabled else "local",
        "ai_enabled": ai_enabled,
        "amenity_kinds": amenity_kind_options(),
        "limits": {
            "max_query_length": MAX_QUERY_LENGTH,
            "default_limit": DEFAULT_LIMIT,
            "max_limit": MAX_LIMIT,
            "default_nearby_distance_m": DEFAULT_NEARBY_DISTANCE_M,
        },
    }
