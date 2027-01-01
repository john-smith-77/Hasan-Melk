"""Shared helpers for the Hasan Malek natural-language listing assistant."""

from __future__ import annotations

import math
import re
from urllib.parse import urlencode

from locations.models import Amenity, City, District, Neighborhood

DEAL_LABELS = {
    "sale": "خرید",
    "rent": "رهن و اجاره",
    "full_mortgage": "رهن کامل",
}

PROPERTY_LABELS = {
    "apartment": "آپارتمان",
    "house": "ویلا و خانه",
    "land": "زمین",
    "commercial": "مغازه و تجاری",
    "office": "اداری",
}

RESIDENTIAL_TYPES = ["apartment", "house"]

AMENITY_LABELS = {
    "school": "مدرسه",
    "university": "دانشگاه",
    "hospital": "بیمارستان",
    "metro": "مترو",
    "park": "پارک",
    "supermarket": "سوپرمارکت",
    "pharmacy": "داروخانه",
    "mosque": "مسجد",
    "gym": "باشگاه ورزشی",
    "bank": "بانک",
    "mall": "مرکز خرید",
}

FEATURE_LABELS = {
    "has_parking": "پارکینگ",
    "has_elevator": "آسانسور",
    "has_storage": "انباری",
    "has_balcony": "بالکن",
    "negotiable": "قابل مذاکره",
}

RENOVATION_LABELS = {
    "new": "نوساز",
    "renovated": "بازسازی‌شده",
    "normal": "معمولی",
    "needs_work": "نیاز به بازسازی",
}

SORT_LABELS = {
    "relevance": "بیشترین تطابق",
    "price_asc": "ارزان‌ترین",
    "price_desc": "گران‌ترین",
    "newest": "جدیدترین",
    "area_desc": "بزرگ‌ترین متراژ",
    "most_viewed": "پربازدیدترین",
}

_CHAR_MAP = str.maketrans(
    {
        "ي": "ی",
        "ك": "ک",
        "ة": "ه",
        "ۀ": "ه",
        "ؤ": "و",
        "إ": "ا",
        "أ": "ا",
        "آ": "ا",
        "۰": "0",
        "۱": "1",
        "۲": "2",
        "۳": "3",
        "۴": "4",
        "۵": "5",
        "۶": "6",
        "۷": "7",
        "۸": "8",
        "۹": "9",
        "٠": "0",
        "١": "1",
        "٢": "2",
        "٣": "3",
        "٤": "4",
        "٥": "5",
        "٦": "6",
        "٧": "7",
        "٨": "8",
        "٩": "9",
        "٫": ".",
    }
)

FA_DIGITS = str.maketrans("0123456789", "۰۱۲۳۴۵۶۷۸۹")


def fa_num(value) -> str:
    return str(value).translate(FA_DIGITS)


def normalize_text(value: str | None) -> str:
    """Normalise Persian/Arabic characters, digits, spacing and ZWNJ."""
    text = (value or "").translate(_CHAR_MAP)
    text = text.replace("\u200c", " ").replace("\u200f", "").replace("\u200e", "")
    text = text.replace("\u00a0", " ").lower()
    text = re.sub(r"(?<=\d)[,٬](?=\d)", "", text)
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def has_term(norm: str, *terms: str) -> bool:
    for term in terms:
        needle = normalize_text(term)
        if not needle:
            continue
        if re.search(r"(?<!\w)" + re.escape(needle) + r"(?!\w)", norm):
            return True
    return False


def term_pattern(*terms: str) -> re.Pattern:
    parts = [re.escape(normalize_text(term)) for term in terms if term]
    return re.compile(r"(?<!\w)(?:" + "|".join(parts) + r")(?!\w)")


def contains_term(norm: str, term: str | None) -> bool:
    if not term:
        return False
    needle = normalize_text(term)
    if not needle:
        return False
    return bool(re.search(r"(?<!\w)" + re.escape(needle) + r"(?!\w)", norm))


# ---------------------------------------------------------------------------
# Number parsing / formatting
# ---------------------------------------------------------------------------

ONES = {"یک": 1, "اول": 1, "دو": 2, "سه": 3, "چهار": 4, "پنج": 5, "شش": 6, "هفت": 7, "هشت": 8, "نه": 9}
TEENS = {
    "ده": 10,
    "یازده": 11,
    "دوازده": 12,
    "سیزده": 13,
    "چهارده": 14,
    "پانزده": 15,
    "شانزده": 16,
    "هفده": 17,
    "هجده": 18,
    "نوزده": 19,
}
TENS = {"بیست": 20, "سی": 30, "چهل": 40, "پنجاه": 50, "شصت": 60, "هفتاد": 70, "هشتاد": 80, "نود": 90}


def parse_number_word(text: str | None) -> int | None:
    if not text:
        return None
    cleaned = normalize_text(text)
    if cleaned.isdigit():
        return int(cleaned)
    total = 0
    tokens = [token for token in cleaned.replace(" و ", " ").split() if token]
    if not tokens:
        return None
    for token in tokens:
        if token in ONES:
            total += ONES[token]
        elif token in TEENS:
            total += TEENS[token]
        elif token in TENS:
            total += TENS[token]
        else:
            return None
    return total or None


def format_toman(value: int | None) -> str:
    if value is None:
        return "—"
    if value >= 1_000_000_000_000:
        return f"{fa_num(_trim_decimal(value / 1_000_000_000_000))} همت"
    if value >= 1_000_000_000:
        return f"{fa_num(_trim_decimal(value / 1_000_000_000))} میلیارد تومان"
    if value >= 1_000_000:
        return f"{fa_num(_trim_decimal(value / 1_000_000))} میلیون تومان"
    return f"{fa_num(f'{value:,}')} تومان"


def _trim_decimal(value: float) -> str:
    text = f"{value:.2f}".rstrip("0").rstrip(".")
    return text.replace(".", "٫")


def format_distance(distance_m: int) -> str:
    if distance_m < 1000:
        return f"{fa_num(distance_m)} متر"
    km = distance_m / 1000
    return f"{fa_num(_trim_decimal(km))} کیلومتر"


# ---------------------------------------------------------------------------
# Geography
# ---------------------------------------------------------------------------

EARTH_RADIUS_M = 6_371_000


def haversine_m(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lng2 - lng1)
    a = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    return 2 * EARTH_RADIUS_M * math.asin(min(1.0, math.sqrt(a)))


def load_location_rows() -> tuple[list[dict], list[dict], list[dict]]:
    cities = list(City.objects.filter(is_active=True).values("id", "name", "slug", "province"))
    districts = list(
        District.objects.select_related("city").values(
            "id", "name", "slug", "number", "city_id", "city__name", "city__slug"
        )
    )
    hoods = list(
        Neighborhood.objects.select_related("district", "district__city").values(
            "id",
            "name",
            "slug",
            "district_id",
            "district__name",
            "district__slug",
            "district__number",
            "district__city_id",
            "district__city__name",
            "district__city__slug",
        )
    )
    return cities, districts, hoods


def nearby_preposition(norm: str, term: str) -> bool:
    """Return True when the matched term is directly preceded by proximity words."""
    needle = normalize_text(term)
    if not needle:
        return False
    pattern = re.compile(r"(?:نزدیک|نزدیکی|کنار|مجاور|همسایه|تا)\s+(?:یک\s+|یه\s+)?(?:[آ-ی]+\s+)?$")
    for match in re.finditer(r"(?<!\w)" + re.escape(needle) + r"(?!\w)", norm):
        if pattern.search(norm[max(0, match.start() - 32) : match.start()]):
            return True
    return False


def build_search_query(filters: dict) -> str:
    """Build a /search compatible query string from interpreted filters."""
    params: list[tuple[str, str]] = []

    def add(key: str, value) -> None:
        if value is None or value == "" or value is False:
            return
        if isinstance(value, bool):
            params.append((key, "1"))
        else:
            params.append((key, str(value)))

    deal_type = filters.get("deal_type")
    if not deal_type and (filters.get("min_sale_price") or filters.get("max_sale_price")):
        # The parser treats a budget without a deal type as a sale-price cap.
        deal_type = "sale"
    add("deal_type", deal_type)
    property_types = filters.get("property_types") or []
    if len(property_types) == 1:
        add("property_type", property_types[0])
    add("city", filters.get("city_slug"))
    if not filters.get("city_slug"):
        add("province", filters.get("province"))
    add("district", filters.get("district_slug"))
    add("neighborhood", filters.get("neighborhood_slug"))
    add("min_bedrooms", filters.get("min_bedrooms"))
    add("min_area", filters.get("min_area"))
    add("max_area", filters.get("max_area"))
    add("min_sale_price", filters.get("min_sale_price"))
    add("max_sale_price", filters.get("max_sale_price"))
    add("min_deposit", filters.get("min_deposit"))
    add("max_deposit", filters.get("max_deposit"))
    add("min_monthly_rent", filters.get("min_monthly_rent"))
    add("max_monthly_rent", filters.get("max_monthly_rent"))
    for feature in filters.get("features") or []:
        add(feature, True)
    if filters.get("verified"):
        add("verified", True)
    if filters.get("featured"):
        add("featured", True)
    if filters.get("investment"):
        add("investment", "true")
    add("investment_tag", filters.get("investment_tag"))
    sort = filters.get("sort")
    if sort in {"price_asc", "price_desc", "newest", "area_desc", "most_viewed"}:
        add("ordering", sort)
    return urlencode(params)


def amenity_kind_options() -> list[dict]:
    allowed = set(Amenity.Kind.values)
    return [
        {"value": kind, "label": label}
        for kind, label in AMENITY_LABELS.items()
        if kind in allowed
    ]
