"""Human-readable interpretation of assistant filters (Persian)."""

from __future__ import annotations

from listings.assistant_core import (
    AMENITY_LABELS,
    DEAL_LABELS,
    FEATURE_LABELS,
    PROPERTY_LABELS,
    RENOVATION_LABELS,
    RESIDENTIAL_TYPES,
    SORT_LABELS,
    fa_num,
    format_distance,
    format_toman,
)

INVESTMENT_TAG_LABELS = {"price": "قیمت مناسب", "growth": "پتانسیل رشد قیمت"}


def _property_phrase(property_types: list[str]) -> str:
    if not property_types:
        return ""
    if sorted(property_types) == sorted(RESIDENTIAL_TYPES):
        return "خانه (آپارتمان یا ویلا)"
    return "، ".join(PROPERTY_LABELS.get(item, item) for item in property_types)


def _location_label(filters: dict) -> str:
    city = filters.get("city_name")
    province = filters.get("province")
    parts: list[str] = []
    if city:
        parts.append(city)
    elif province:
        parts.append(f"استان {province}")
    if filters.get("district_number"):
        parts.append(f"منطقه {fa_num(filters['district_number'])}")
    elif filters.get("district_name") and not filters.get("neighborhood_name"):
        parts.append(filters["district_name"])
    if filters.get("neighborhood_name"):
        parts.append(f"محله {filters['neighborhood_name']}")
    return "، ".join(parts)


def _price_chips(filters: dict) -> list[dict]:
    chips: list[dict] = []

    def add_range(key: str, label: str, min_key: str, max_key: str) -> None:
        low, high = filters.get(min_key), filters.get(max_key)
        if low and high:
            chips.append({"key": key, "label": f"{label} {format_toman(low)} تا {format_toman(high)}"})
        elif high:
            chips.append({"key": key, "label": f"{label} تا {format_toman(high)}"})
        elif low:
            chips.append({"key": key, "label": f"{label} از {format_toman(low)}"})

    add_range("sale_price", "بودجه", "min_sale_price", "max_sale_price")
    add_range("deposit", "ودیعه", "min_deposit", "max_deposit")
    add_range("monthly_rent", "اجاره ماهانه", "min_monthly_rent", "max_monthly_rent")
    return chips


def _area_chip(filters: dict) -> dict | None:
    low, high = filters.get("min_area"), filters.get("max_area")
    if low and high:
        return {"key": "area", "label": f"متراژ {fa_num(low)} تا {fa_num(high)} متر"}
    if low:
        return {"key": "area", "label": f"حداقل {fa_num(low)} متر"}
    if high:
        return {"key": "area", "label": f"حداکثر {fa_num(high)} متر"}
    if filters.get("area_target"):
        return {"key": "area_target", "label": f"متراژ حدود {fa_num(filters['area_target'])} متر"}
    return None


def build_interpretation(filters: dict) -> dict:
    chips: list[dict] = []
    property_phrase = _property_phrase(filters.get("property_types") or [])
    deal_type = filters.get("deal_type")
    location_label = _location_label(filters)
    nearby = filters.get("nearby") or []
    distance_limit = filters.get("nearby_max_distance_m") or 1500

    if property_phrase:
        chips.append({"key": "property_types", "label": property_phrase})
    if deal_type:
        chips.append({"key": "deal_type", "label": DEAL_LABELS.get(deal_type, deal_type)})
    if location_label:
        chips.append({"key": "location", "label": location_label})
    if filters.get("min_bedrooms"):
        chips.append({"key": "min_bedrooms", "label": f"حداقل {fa_num(filters['min_bedrooms'])} خواب"})
    area_chip = _area_chip(filters)
    if area_chip:
        chips.append(area_chip)
    chips.extend(_price_chips(filters))
    for feature in filters.get("features") or []:
        chips.append({"key": f"feature:{feature}", "label": FEATURE_LABELS.get(feature, feature)})
    if filters.get("renovation"):
        chips.append(
            {"key": "renovation", "label": RENOVATION_LABELS.get(filters["renovation"], filters["renovation"])}
        )
    if filters.get("investment"):
        tag = filters.get("investment_tag")
        label = "فرصت سرمایه‌گذاری"
        if tag:
            label += f" · {INVESTMENT_TAG_LABELS.get(tag, tag)}"
        chips.append({"key": "investment", "label": label})
    if filters.get("verified"):
        chips.append({"key": "verified", "label": "آگهی تأییدشده"})
    if filters.get("featured"):
        chips.append({"key": "featured", "label": "آگهی ویژه"})
    nearby_items = []
    for kind in nearby:
        label = AMENITY_LABELS.get(kind, kind)
        nearby_items.append(
            {"kind": kind, "kind_label": label, "max_distance_m": distance_limit}
        )
        chips.append(
            {
                "key": f"nearby:{kind}",
                "label": f"نزدیک {label} (تا {format_distance(distance_limit)})",
            }
        )
    sort = filters.get("sort") or "relevance"
    if sort != "relevance":
        chips.append({"key": "sort", "label": f"مرتب‌سازی: {SORT_LABELS.get(sort, sort)}"})

    has_filters = bool(
        property_phrase
        or deal_type
        or location_label
        or filters.get("min_bedrooms")
        or area_chip
        or _price_chips(filters)
        or filters.get("features")
        or filters.get("renovation")
        or filters.get("investment")
        or filters.get("verified")
        or filters.get("featured")
        or nearby
    )
    if not has_filters:
        summary = (
            "فیلتر مشخصی از درخواست شما تشخیص داده نشد. شهر، نوع ملک، بودجه، تعداد خواب یا "
            "نزدیکی به مدرسه، مترو، پارک و... را کنار هم بنویسید تا نتایج دقیق‌تری ببینید."
        )
    else:
        head = property_phrase or "ملک"
        if deal_type:
            head += f" برای {DEAL_LABELS.get(deal_type, deal_type)}"
        if location_label:
            head += f" در {location_label}"
        details: list[str] = []
        if filters.get("min_bedrooms"):
            details.append(f"حداقل {fa_num(filters['min_bedrooms'])} خواب")
        if area_chip:
            details.append(area_chip["label"])
        details.extend(chip["label"] for chip in _price_chips(filters))
        if filters.get("features"):
            details.append("دارای " + "، ".join(
                FEATURE_LABELS.get(feature, feature) for feature in filters["features"]
            ))
        if filters.get("renovation"):
            details.append(RENOVATION_LABELS.get(filters["renovation"], filters["renovation"]))
        if filters.get("investment"):
            tag = filters.get("investment_tag")
            details.append("فرصت سرمایه‌گذاری" + (f" ({INVESTMENT_TAG_LABELS.get(tag, tag)})" if tag else ""))
        if filters.get("verified"):
            details.append("فقط آگهی‌های تأییدشده")
        if filters.get("featured"):
            details.append("فقط آگهی‌های ویژه")
        if nearby:
            labels = "، ".join(AMENITY_LABELS.get(kind, kind) for kind in nearby)
            details.append(f"در فاصله حداکثر {format_distance(distance_limit)} از {labels}")
        if sort != "relevance":
            details.append(f"مرتب‌شده بر اساس {SORT_LABELS.get(sort, sort)}")
        summary = f"به دنبال {head}" + ("؛ " + "، ".join(details) if details else "") + "."

    return {
        "summary": summary,
        "filters": filters,
        "chips": chips,
        "nearby": nearby_items,
        "sort": sort,
        "sort_label": SORT_LABELS.get(sort, sort),
    }
