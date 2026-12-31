PERSIAN_DIGITS = str.maketrans("۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩", "01234567890123456789")


def normalize_digits(value: str | None) -> str:
    if not value:
        return ""
    return str(value).translate(PERSIAN_DIGITS).strip()


def normalize_phone(value: str | None) -> str:
    """Normalize Iranian mobile numbers to the 09xxxxxxxxx format."""
    phone = normalize_digits(value).replace(" ", "").replace("-", "")
    if phone.startswith("+98"):
        phone = "0" + phone[3:]
    elif phone.startswith("0098"):
        phone = "0" + phone[4:]
    elif phone.startswith("98") and len(phone) == 12:
        phone = "0" + phone[2:]
    elif phone.startswith("9") and len(phone) == 10:
        phone = "0" + phone
    return phone


def mask_phone(phone: str) -> str:
    if not phone or len(phone) < 7:
        return "—"
    return f"{phone[:4]}***{phone[-2:]}"
