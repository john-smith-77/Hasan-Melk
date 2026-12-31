"""Consistent API error payloads (always `detail` + optional field errors)."""

from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return None

    data = response.data
    if isinstance(data, dict) and "detail" in data and len(data) == 1:
        return response

    # Keep field errors while adding a human-friendly top-level message so the
    # frontend can always display `payload.detail` (in Persian when possible).
    message = "اطلاعات ارسال‌شده معتبر نیست. لطفاً موارد مشخص‌شده را اصلاح کنید."
    if isinstance(data, list):
        message = str(data[0]) if data else message
        response.data = {"detail": message, "errors": data}
    elif isinstance(data, dict):
        first_value = next(iter(data.values()), None)
        if isinstance(first_value, list) and first_value:
            message = str(first_value[0])
        elif isinstance(first_value, str):
            message = first_value
        response.data = {"detail": message, "errors": data}
    return response
