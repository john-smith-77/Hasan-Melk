"""Rule-based Persian query interpreter for the AI assistant."""

from __future__ import annotations

import re

from listings.assistant_core import (
    AMENITY_LABELS,
    FEATURE_LABELS,
    has_term,
    load_location_rows,
    nearby_preposition,
    normalize_text,
    parse_number_word,
    term_pattern,
)

UNIT_MULTIPLIERS = {
    "همت": 1_000_000_000_000,
    "میلیارد": 1_000_000_000,
    "میلیون": 1_000_000,
    "هزار": 1_000,
    "تومان": 1,
}

AMOUNT_RE = re.compile(r"(\d+(?:\.\d+)?)\s*(همت|میلیارد|میلیون|هزار|تومان)")
RANGE_RE = re.compile(
    r"(?:بین|از)\s*(\d+(?:\.\d+)?)\s*(همت|میلیارد|میلیون|هزار|تومان)?\s*(?:تا|الی)\s*"
    r"(\d+(?:\.\d+)?)\s*(همت|میلیارد|میلیون|هزار|تومان)"
)
PLAIN_RANGE_RE = re.compile(
    r"(?<![\w.])(\d+(?:\.\d+)?)\s*(همت|میلیارد|میلیون|هزار|تومان)?\s*(?:تا|الی)\s*"
    r"(\d+(?:\.\d+)?)\s*(همت|میلیارد|میلیون|هزار|تومان)"
)

AREA_RANGE_RE = re.compile(r"(?:بین\s+|از\s+)?(\d+)\s*(?:تا|الی)\s*(\d+)\s*متر")
AREA_MIN_RE = re.compile(r"(?:بالای|بیش\s*از|بیشتر\s*از|حداقل)\s*(\d+)\s*متر")
AREA_MAX_RE = re.compile(r"(?:زیر|کمتر\s*از|حداکثر|تا)\s*(\d+)\s*متر")
AREA_TARGET_RE = re.compile(r"(\d+)\s*متری")
AREA_LABEL_RE = re.compile(r"متراژ\s*(?:حدود\s*)?(\d+)")
BEDROOM_RE = re.compile(
    r"(?:(\d+)|(یک|دو|سه|چهار|پنج|شش|هفت|هشت|نه|ده))\s*(?:خواب|خوابه|اتاق)"
)
DISTRICT_NUM_RE = re.compile(
    r"(?:منطقه|ناحیه)\s*(?:شماره\s*)?(\d+|[\u0600-\u06FF]+(?:\s+و\s+[\u0600-\u06FF]+)?)"
)

NEARBY_TERMS: list[tuple[str, list[str]]] = [
    ("university", ["دانشگاه", "دانشگاهی", "کالج", "مرکز آموزش عالی"]),
    ("hospital", ["بیمارستان", "درمانگاه", "کلینیک", "مرکز درمانی", "مرکز پزشکی", "اورژانس"]),
    ("metro", ["ایستگاه مترو", "مترو", "قطار شهری", "ایستگاه قطار", "ایستگاه راه‌آهن"]),
    ("mall", ["مرکز خرید", "پاساژ", "فروشگاه بزرگ", "مال"]),
    ("supermarket", ["سوپرمارکت", "فروشگاه زنجیره‌ای", "فروشگاه", "هایپر", "بازار روز"]),
    ("school", ["مدرسه", "مدارس", "دبستان", "دبیرستان", "هنرستان", "آموزشگاه"]),
    ("park", ["پارک", "بوستان", "فضای سبز"]),
    ("pharmacy", ["داروخانه", "داروخانه شبانه‌روزی"]),
    ("mosque", ["مسجد", "حرم", "امامزاده"]),
    ("gym", ["باشگاه ورزشی", "باشگاه", "ورزشگاه", "استخر ورزشی"]),
    ("bank", ["بانک", "عابربانک", "خودپرداز"]),
]

FEATURE_TERMS: list[tuple[str, list[str]]] = [
    ("has_parking", ["پارکینگ", "پارکینگ دارد"]),
    ("has_elevator", ["آسانسور", "اسانسور"]),
    ("has_storage", ["انباری"]),
    ("has_balcony", ["بالکن", "تراس", "بالکن دارد"]),
    ("negotiable", ["قابل مذاکره", "مذاکره"]),
]

RENT_TERMS = ["رهن و اجاره", "اجاره", "مستاجر", "کرایه", "ودیعه", "اجاره ماهانه", "رهن", "پیش‌پرداخت"]
SALE_TERMS = ["خرید", "خریدار", "فروش", "بخرم", "بخریم", "فروشی", "برای خرید"]
SORT_RULES: list[tuple[str, list[str]]] = [
    ("price_asc", ["ارزان‌ترین", "ارزانترین", "ارزان‌ترین‌ها", "کمترین قیمت", "ارزان", "ارزون"]),
    ("price_desc", ["گران‌ترین", "گرانترین", "بیشترین قیمت", "گران"]),
    ("newest", ["جدیدترین", "جدیدترین‌ها", "جدیدترین آگهی", "تازه‌ترین", "تازه‌ترین‌ها"]),
    ("area_desc", ["بزرگ‌ترین", "بزرگترین", "بیشترین متراژ", "بزرگ‌ترین متراژ"]),
    ("most_viewed", ["پربازدیدترین", "پربازدید", "محبوب‌ترین"]),
]

GENERIC_NEIGHBORHOOD_NAMES = {"بازار", "دانشگاه", "ساحل", "مرکز شهر", "حرم"}


def empty_filters() -> dict:
    return {
        "deal_type": None,
        "property_types": [],
        "city_slug": None,
        "city_name": None,
        "province": None,
        "district_slug": None,
        "district_name": None,
        "district_number": None,
        "neighborhood_slug": None,
        "neighborhood_name": None,
        "min_bedrooms": None,
        "min_area": None,
        "max_area": None,
        "area_target": None,
        "min_sale_price": None,
        "max_sale_price": None,
        "min_deposit": None,
        "max_deposit": None,
        "min_monthly_rent": None,
        "max_monthly_rent": None,
        "features": [],
        "verified": False,
        "featured": False,
        "investment": False,
        "investment_tag": None,
        "renovation": None,
        "nearby": [],
        "nearby_max_distance_m": None,
        "sort": "relevance",
    }


def _pick_location(norm: str, filters: dict) -> None:
    cities, districts, hoods = load_location_rows()
    city = None
    for row in sorted(cities, key=lambda item: len(item["name"]), reverse=True):
        if has_term(norm, row["name"]) or has_term(norm, row["slug"]):
            city = row
            break

    matched_hoods = []
    for hood in hoods:
        name = normalize_text(hood["name"])
        if not name or name in GENERIC_NEIGHBORHOOD_NAMES:
            continue
        if (has_term(norm, hood["name"]) or has_term(norm, hood["slug"])) and not nearby_preposition(
            norm, hood["name"]
        ):
            matched_hoods.append(hood)
    matched_hoods.sort(key=lambda item: len(normalize_text(item["name"])), reverse=True)

    chosen_hood = None
    if matched_hoods:
        longest = len(normalize_text(matched_hoods[0]["name"]))
        top = [item for item in matched_hoods if len(normalize_text(item["name"])) == longest]
        if city:
            in_city = [item for item in top if item["district__city_id"] == city["id"]]
            if in_city:
                top = in_city
        if not city and len(top) > 1:
            tehran = [item for item in top if item["district__city__slug"] == "tehran"]
            if tehran:
                top = tehran
        chosen_hood = top[0]
        if not city:
            city = next((row for row in cities if row["id"] == chosen_hood["district__city_id"]), None)

    if city:
        filters["city_slug"] = city["slug"]
        filters["city_name"] = city["name"]

    district_match = None
    for row in sorted(districts, key=lambda item: len(item["name"]), reverse=True):
        if len(normalize_text(row["name"])) < 3:
            continue
        if city and row["city_id"] != city["id"]:
            continue
        if has_term(norm, row["name"]) and not nearby_preposition(norm, row["name"]):
            district_match = row
            break

    explicit_number = None
    number_match = DISTRICT_NUM_RE.search(norm)
    if number_match:
        explicit_number = parse_number_word(number_match.group(1))
        if explicit_number and not (1 <= explicit_number <= 30):
            explicit_number = None

    chosen_district = None
    if explicit_number and city:
        chosen_district = next(
            (row for row in districts if row["city_id"] == city["id"] and row["number"] == explicit_number),
            None,
        )
        if chosen_district:
            filters["district_number"] = explicit_number
    if chosen_district is None and district_match:
        chosen_district = district_match

    if chosen_hood:
        if chosen_district and chosen_hood["district_id"] != chosen_district["id"]:
            # A hood is more specific than a district name/number; keep the hood only when
            # the user explicitly asked for a different district is ambiguous, so trust hood.
            chosen_district = None
            filters["district_number"] = None
        filters["neighborhood_slug"] = chosen_hood["slug"]
        filters["neighborhood_name"] = chosen_hood["name"]
        filters["district_slug"] = chosen_hood["district__slug"]
        filters["district_name"] = chosen_hood["district__name"]
        hood_city = next(
            (row for row in cities if row["id"] == chosen_hood["district__city_id"]), None
        )
        if hood_city:
            filters["city_slug"] = hood_city["slug"]
            filters["city_name"] = hood_city["name"]
    elif chosen_district:
        filters["district_slug"] = chosen_district["slug"]
        filters["district_name"] = chosen_district["name"]
        if not city:
            filters["city_slug"] = chosen_district["city__slug"]
            filters["city_name"] = chosen_district["city__name"]

    if not filters["city_slug"]:
        provinces = sorted({row["province"] for row in cities if row["province"]}, key=len, reverse=True)
        for province in provinces:
            if has_term(norm, province):
                filters["province"] = province
                break


def _apply_amount(filters: dict, target: str, direction: str, value: int) -> None:
    if value <= 0:
        return
    prefix = {"sale_price": "sale_price", "deposit": "deposit", "monthly_rent": "monthly_rent"}[target]
    key = f"{'min' if direction == 'min' else 'max'}_{prefix}"
    current = filters.get(key)
    if current is None or (direction == "min" and value > current) or (direction == "max" and value < current):
        filters[key] = value


def _price_target(before: str, deal_type: str | None) -> str:
    if re.search(r"(اجاره\s*ماهانه|ماهانه|اجاره\s*ماهی|اجاره\s*ماه|شارژ\s*ماهانه)", before):
        return "monthly_rent"
    if re.search(r"(ودیعه|پیش\s*پرداخت|رهن|قرض|امانت)", before):
        return "deposit"
    if deal_type == "sale":
        return "sale_price"
    if deal_type == "full_mortgage":
        return "deposit"
    if deal_type == "rent":
        if re.search(r"اجاره", before) and not re.search(r"رهن", before):
            return "monthly_rent"
        return "deposit"
    return "sale_price"


def _price_direction(before: str) -> str:
    min_words = {"بیش از", "بالای", "بیشتر از", "حداقل"}
    pattern = re.compile(r"(بیش\s*از|بالای|بیشتر\s*از|حداقل|زیر|کمتر\s*از|حداکثر|تا|بودجه|حدود|نهایتا|سقف)")
    matches = list(pattern.finditer(before))
    if not matches:
        return "max"
    word = re.sub(r"\s+", " ", matches[-1].group(1))
    return "min" if word in min_words else "max"


def _parse_prices(norm: str, filters: dict, deal_type: str | None) -> None:
    consumed: list[tuple[int, int]] = []

    def handle_range(match: re.Match, unit1_index: int, unit2_index: int) -> None:
        unit1 = match.group(unit1_index) or match.group(unit2_index)
        unit2 = match.group(unit2_index)
        try:
            first = int(round(float(match.group(1)) * UNIT_MULTIPLIERS[unit1]))
            second = int(round(float(match.group(3)) * UNIT_MULTIPLIERS[unit2]))
        except (KeyError, ValueError):
            return
        if first > second:
            first, second = second, first
        before = norm[max(0, match.start() - 36) : match.start()]
        before = re.split(r"[،؛;]", before)[-1]
        target = _price_target(before, deal_type)
        _apply_amount(filters, target, "min", first)
        _apply_amount(filters, target, "max", second)
        consumed.append((match.start(), match.end()))

    for match in RANGE_RE.finditer(norm):
        if any(not (match.end() <= start or match.start() >= end) for start, end in consumed):
            continue
        handle_range(match, 2, 4)
    for match in PLAIN_RANGE_RE.finditer(norm):
        if any(not (match.end() <= start or match.start() >= end) for start, end in consumed):
            continue
        handle_range(match, 2, 4)

    previous = None
    last_applied: tuple[str, str] | None = None
    for match in AMOUNT_RE.finditer(norm):
        if any(not (match.end() <= start or match.start() >= end) for start, end in consumed):
            previous = None
            last_applied = None
            continue
        unit = match.group(2)
        value = int(round(float(match.group(1)) * UNIT_MULTIPLIERS[unit]))
        if value <= 0:
            continue
        between = norm[previous.end() : match.start()].strip() if previous else ""
        if previous is not None and between == "و" and last_applied is not None:
            target, direction = last_applied
            key = f"{'min' if direction == 'min' else 'max'}_{target}"
            if filters.get(key):
                filters[key] = filters[key] + value
            previous = match
            continue
        before = norm[max(0, match.start() - 40) : match.start()]
        before = re.split(r"[،؛;]", before)[-1]
        target = _price_target(before, deal_type)
        direction = _price_direction(before)
        _apply_amount(filters, target, direction, value)
        last_applied = (target, direction)
        previous = match


def _parse_area(norm: str, filters: dict) -> None:
    match = AREA_RANGE_RE.search(norm)
    if match:
        low, high = int(match.group(1)), int(match.group(2))
        if low > high:
            low, high = high, low
        if low > 0:
            filters["min_area"] = low
        if high > 0:
            filters["max_area"] = high
        return
    min_match = AREA_MIN_RE.search(norm)
    max_match = AREA_MAX_RE.search(norm)
    if min_match:
        filters["min_area"] = int(min_match.group(1))
    if max_match:
        filters["max_area"] = int(max_match.group(1))
    if not min_match and not max_match:
        target = AREA_TARGET_RE.search(norm) or AREA_LABEL_RE.search(norm)
        if target:
            value = int(target.group(1))
            if 20 <= value <= 100000:
                filters["area_target"] = value


def _parse_nearby(norm: str, filters: dict) -> None:
    found: list[str] = []
    for kind, terms in NEARBY_TERMS:
        if any(has_term(norm, term) for term in terms):
            found.append(kind)
    if not found:
        return
    filters["nearby"] = found
    explicit = re.search(
        r"(?:تا|حداکثر|زیر|کمتر\s*از|فاصله|در\s+فاصله)\s*(\d+(?:\.\d+)?)\s*(کیلومتر|کیلو\s*متر|متر)",
        norm,
    )
    if explicit:
        value = float(explicit.group(1))
        unit = re.sub(r"\s+", " ", explicit.group(2))
        meters = int(round(value * (1000 if unit == "کیلومتر" else 1)))
        meters = max(100, min(meters, 20000))
    elif has_term(norm, "خیلی نزدیک", "چند قدم", "همسایه"):
        meters = 700
    elif has_term(norm, "پیاده", "پیاده‌روی", "پیاده روی"):
        meters = 800
    else:
        meters = 1500
    filters["nearby_max_distance_m"] = meters


def _parse_rules(query: str) -> dict:
    norm = normalize_text(query)
    filters = empty_filters()

    # --- Location -----------------------------------------------------------
    _pick_location(norm, filters)

    # --- Deal type ----------------------------------------------------------
    deal_type = None
    if has_term(norm, "رهن کامل", "رهن کامل بدون اجاره", "بدون اجاره", "رهن کامل مسکن"):
        deal_type = "full_mortgage"
    else:
        has_rent = any(has_term(norm, term) for term in RENT_TERMS)
        has_sale = any(has_term(norm, term) for term in SALE_TERMS)
        if has_rent and not has_sale:
            deal_type = "rent"
        elif has_sale and not has_rent:
            deal_type = "sale"
        elif has_rent and has_sale:
            deal_type = "sale" if has_term(norm, "خرید", "فروش", "بخرم", "بخریم") else "rent"
    filters["deal_type"] = deal_type

    # --- Property type ------------------------------------------------------
    property_types: list[str] = []
    if has_term(norm, "زمین", "کلنگی"):
        property_types = ["land"]
    elif has_term(norm, "مغازه", "تجاری", "سرقفلی"):
        property_types = ["commercial"]
    elif has_term(norm, "اداری", "دفتر کار", "دفتر", "آفیس", "office"):
        property_types = ["office"]
    elif has_term(norm, "ویلا", "ویلایی"):
        property_types = ["house"]
    elif has_term(norm, "آپارتمان", "اپارتمان", "برج"):
        property_types = ["apartment"]
    elif has_term(norm, "خانه", "منزل", "مسکونی", "واحد"):
        property_types = ["house"] if has_term(norm, "حیاط") else ["apartment", "house"]
    filters["property_types"] = property_types

    # --- Bedrooms / area / prices / nearby ----------------------------------
    bedroom_match = BEDROOM_RE.search(norm)
    if bedroom_match:
        value = int(bedroom_match.group(1)) if bedroom_match.group(1) else parse_number_word(
            bedroom_match.group(2)
        )
        if value:
            filters["min_bedrooms"] = value
    _parse_area(norm, filters)
    _parse_prices(norm, filters, deal_type)
    _parse_nearby(norm, filters)

    # --- Features -----------------------------------------------------------
    for feature, terms in FEATURE_TERMS:
        if feature == "negotiable" and _parse_rules_negated(norm, terms):
            continue
        if has_term(norm, *terms):
            if feature == "has_parking" and has_term(norm, "بدون پارکینگ"):
                continue
            filters["features"].append(feature)

    # --- Verification / investment / renovation -----------------------------
    if has_term(norm, "تایید شده", "تاییدشده", "معتبر", "مطمئن", "احراز شده", "پروانه دار"):
        filters["verified"] = True
    if has_term(norm, "ویژه", "پیشنهاد ویژه"):
        filters["featured"] = True
    if has_term(norm, "نوساز", "کلید نخورده", "تازه ساز", "تازه‌ساز"):
        filters["renovation"] = "new"
    elif has_term(norm, "نیاز به بازسازی"):
        filters["renovation"] = "needs_work"
    elif has_term(norm, "بازسازی شده", "بازسازی‌شده", "بازسازی"):
        filters["renovation"] = "renovated"

    investment_context = has_term(norm, "سرمایه گذاری", "سرمایه‌گذاری", "فرصت سرمایه")
    if investment_context or has_term(norm, "پتانسیل رشد", "رشد قیمت", "رشد سرمایه"):
        filters["investment"] = True
        if has_term(norm, "پتانسیل رشد", "رشد قیمت", "رشد سرمایه"):
            filters["investment_tag"] = "growth"
        elif has_term(norm, "قیمت مناسب", "زیر قیمت"):
            filters["investment_tag"] = "price"
    elif has_term(norm, "قیمت مناسب", "ارزان"):
        filters["sort"] = "price_asc"

    # --- Sort ---------------------------------------------------------------
    for sort_value, terms in SORT_RULES:
        if has_term(norm, *terms):
            filters["sort"] = sort_value
            break

    return filters


def _parse_rules_negated(norm: str, terms: list[str]) -> bool:
    for term in terms:
        needle = normalize_text(term)
        if re.search(r"(?:غیر|بدون|نه)\s*" + re.escape(needle), norm):
            return True
    return False


def parse_query(query: str, *, use_llm: bool | None = None) -> tuple[dict, str]:
    """Parse a free-form Persian query into structured filters.

    Returns ``(filters, engine)`` where engine is ``local`` or ``local+ai``.
    """
    filters = _parse_rules(query)
    engine = "local"
    should_use_llm = use_llm
    if should_use_llm is None:
        try:
            from django.conf import settings

            should_use_llm = bool(getattr(settings, "AI_ASSISTANT_API_KEY", ""))
        except Exception:
            should_use_llm = False
    if should_use_llm:
        try:
            from listings.assistant_llm import enrich_filters_with_llm

            merged = enrich_filters_with_llm(query, filters)
            if merged is not None:
                filters = merged
                engine = "local+ai"
        except Exception:
            pass
    return filters, engine
