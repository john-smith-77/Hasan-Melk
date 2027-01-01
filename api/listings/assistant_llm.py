"""Optional OpenAI-compatible LLM enrichment for the listing assistant.

When an API key is configured, this module asks an LLM to extract structured
filters from the Persian request. Values are validated and only fill fields
the local rule engine did not detect; the rule engine remains authoritative.
"""

from __future__ import annotations

import json
import re
import urllib.error
import urllib.request

from django.conf import settings

from listings.assistant_core import AMENITY_LABELS, FEATURE_LABELS, RESIDENTIAL_TYPES, normalize_text
from locations.models import City, District, Neighborhood

SYSTEM_PROMPT = """تو دستیار جستجوی ملک فارسی‌زبان «ایران ملک» هستی.
درخواست آزاد کاربر را به فیلترهای ساخت‌یافته تبدیل کن و فقط یک JSON معتبر برگردان.
کلیدهای مجاز:
deal_type: یکی از sale | rent | full_mortgage | null
property_types: آرایه‌ای از apartment | house | land | commercial | office
city_slug: نامک انگلیسی شهر (مثل tehran، mashhad) یا null
city_name: نام فارسی شهر یا null
district_slug: نامک منطقه یا null
neighborhood_slug: نامک محله یا null
min_bedrooms: عدد یا null
min_area / max_area / area_target: عدد (مترمربع) یا null
max_sale_price / min_sale_price / max_deposit / min_deposit / max_monthly_rent / min_monthly_rent: مبلغ به تومان یا null
features: آرایه‌ای از has_parking | has_elevator | has_storage | has_balcony | negotiable
verified / featured / investment: boolean
investment_tag: price | growth | null
renovation: new | renovated | normal | needs_work | null
nearby_kinds: آرایه‌ای از school | university | hospital | metro | park | supermarket | pharmacy | mosque | gym | bank | mall
nearby_max_distance_m: متر یا null
sort: relevance | price_asc | price_desc | newest | area_desc | most_viewed

قواعد مهم:
- اگر کاربر فقط «خانه» گفته، property_types را ["apartment", "house"] بگذار.
- نزدیکی به مدرسه، مترو، پارک و ... را در nearby_kinds قرار بده (نه در property_types).
- اگر مبلغ بدون واحد بود، آن را حدس نزن؛ null بگذار.
- هیچ متنی بیرون از JSON برنگردان."""

ALLOWED_DEALS = {"sale", "rent", "full_mortgage"}
ALLOWED_PROPERTIES = {"apartment", "house", "land", "commercial", "office"}
ALLOWED_FEATURES = set(FEATURE_LABELS)
ALLOWED_NEARBY = set(AMENITY_LABELS)
ALLOWED_RENOVATIONS = {"new", "renovated", "normal", "needs_work"}
ALLOWED_SORTS = {"relevance", "price_asc", "price_desc", "newest", "area_desc", "most_viewed"}
INT_KEYS = [
    "min_bedrooms",
    "min_area",
    "max_area",
    "area_target",
    "min_sale_price",
    "max_sale_price",
    "min_deposit",
    "max_deposit",
    "min_monthly_rent",
    "max_monthly_rent",
    "nearby_max_distance_m",
]


def _extract_json(text: str) -> dict | None:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```[a-zA-Z]*\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start == -1 or end == -1 or end <= start:
        return None
    try:
        data = json.loads(cleaned[start : end + 1])
        return data if isinstance(data, dict) else None
    except json.JSONDecodeError:
        return None


def _call_llm(query: str) -> dict | None:
    api_key = getattr(settings, "AI_ASSISTANT_API_KEY", "")
    if not api_key:
        return None
    base_url = getattr(settings, "AI_ASSISTANT_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    payload = {
        "model": getattr(settings, "AI_ASSISTANT_MODEL", "gpt-4o-mini"),
        "temperature": 0,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": query[:1200]},
        ],
    }
    request = urllib.request.Request(
        f"{base_url}/chat/completions",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
            "Accept": "application/json",
        },
        method="POST",
    )
    timeout = int(getattr(settings, "AI_ASSISTANT_TIMEOUT", 12))
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            body = json.loads(response.read().decode("utf-8"))
        content = body["choices"][0]["message"]["content"]
        return _extract_json(content)
    except (urllib.error.URLError, ValueError, KeyError, IndexError, TypeError, TimeoutError):
        return None


def _valid_int(value, *, low: int = 0, high: int = 1_000_000_000_000_000) -> int | None:
    if isinstance(value, bool) or value is None:
        return None
    if isinstance(value, str):
        value = normalize_text(value)
    try:
        number = int(float(value))
    except (TypeError, ValueError):
        return None
    if low <= number <= high:
        return number
    return None


def _merge_llm(filters: dict, raw: dict) -> dict:
    result = {**filters}
    result["features"] = list(filters.get("features") or [])
    result["nearby"] = list(filters.get("nearby") or [])
    result["property_types"] = list(filters.get("property_types") or [])

    deal = raw.get("deal_type")
    if result["deal_type"] is None and deal in ALLOWED_DEALS:
        result["deal_type"] = deal

    if not result["property_types"]:
        props = raw.get("property_types")
        if isinstance(props, str):
            props = [props]
        if isinstance(props, list):
            valid = [item for item in props if item in ALLOWED_PROPERTIES]
            if valid:
                result["property_types"] = valid
        if not result["property_types"]:
            guessed = _guess_property_from_text(raw.get("_query", ""))
            if guessed:
                result["property_types"] = guessed
    if result["property_types"] == RESIDENTIAL_TYPES:
        pass

    if not result["city_slug"] and not result["neighborhood_slug"]:
        city_slug = raw.get("city_slug")
        city_name = raw.get("city_name")
        city = None
        if isinstance(city_slug, str):
            city = City.objects.filter(slug=city_slug.strip().lower()).first()
        if city is None and isinstance(city_name, str):
            city = City.objects.filter(name=city_name.strip()).first()
        if city:
            result["city_slug"] = city.slug
            result["city_name"] = city.name
            if not result["district_slug"]:
                district_slug = raw.get("district_slug")
                if isinstance(district_slug, str):
                    district = District.objects.filter(city=city, slug=district_slug.strip()).first()
                    if district:
                        result["district_slug"] = district.slug
                        result["district_name"] = district.name
            if not result["neighborhood_slug"]:
                hood = None
                hood_slug = raw.get("neighborhood_slug")
                if isinstance(hood_slug, str):
                    hood = Neighborhood.objects.filter(
                        district__city=city, slug=hood_slug.strip()
                    ).first()
                if hood is None and isinstance(raw.get("neighborhood_name"), str):
                    hood = Neighborhood.objects.filter(
                        district__city=city, name=raw["neighborhood_name"].strip()
                    ).first()
                if hood:
                    result["neighborhood_slug"] = hood.slug
                    result["neighborhood_name"] = hood.name
                    result["district_slug"] = hood.district.slug
                    result["district_name"] = hood.district.name

    for key in INT_KEYS:
        if result.get(key) is None:
            raw_key = key
            if key == "nearby_max_distance_m":
                raw_key = "nearby_max_distance_m"
            value = _valid_int(
                raw.get(raw_key),
                low=100 if key == "nearby_max_distance_m" else 1,
                high=20000 if key == "nearby_max_distance_m" else 1_000_000_000_000_000,
            )
            if value is not None:
                if key in {"max_area", "min_area", "area_target"} and value > 100000:
                    continue
                if key == "min_bedrooms" and value > 20:
                    continue
                result[key] = value

    features = raw.get("features")
    if isinstance(features, list):
        for item in features:
            if item in ALLOWED_FEATURES and item not in result["features"]:
                result["features"].append(item)

    for flag in ("verified", "featured", "investment"):
        if not result.get(flag) and raw.get(flag) is True:
            result[flag] = True

    tag = raw.get("investment_tag")
    if result["investment_tag"] is None and tag in {"price", "growth"}:
        result["investment_tag"] = tag
        result["investment"] = True

    renovation = raw.get("renovation")
    if result["renovation"] is None and renovation in ALLOWED_RENOVATIONS:
        result["renovation"] = renovation

    nearby_kinds = raw.get("nearby_kinds")
    if isinstance(nearby_kinds, list):
        for item in nearby_kinds:
            if item in ALLOWED_NEARBY and item not in result["nearby"]:
                result["nearby"].append(item)
        if result["nearby"] and result.get("nearby_max_distance_m") is None:
            result["nearby_max_distance_m"] = 1500

    sort = raw.get("sort")
    if result["sort"] == "relevance" and sort in ALLOWED_SORTS and sort != "relevance":
        result["sort"] = sort

    return result


def _guess_property_from_text(text: str) -> list[str]:
    norm = normalize_text(text)
    if any(word in norm for word in ["ویلا", "ویلایی"]):
        return ["house"]
    if any(word in norm for word in ["آپارتمان", "اپارتمان", "برج"]):
        return ["apartment"]
    if any(word in norm for word in ["زمین", "کلنگی"]):
        return ["land"]
    if any(word in norm for word in ["مغازه", "تجاری"]):
        return ["commercial"]
    if any(word in norm for word in ["اداری", "دفتر"]):
        return ["office"]
    if "خانه" in norm or "منزل" in norm:
        return RESIDENTIAL_TYPES
    return []


def enrich_filters_with_llm(query: str, filters: dict) -> dict | None:
    raw = _call_llm(query)
    if not raw:
        return None
    raw = {**raw, "_query": query}
    try:
        return _merge_llm(filters, raw)
    except Exception:
        return None
