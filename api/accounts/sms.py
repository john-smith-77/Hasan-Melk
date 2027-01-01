"""SMS delivery adapters.

For local development no provider is required: the OTP is returned in the API
response as `dev_code` when DEBUG is enabled. In production configure either
Kavenegar or SMS.ir and set DEBUG=false.
"""

import json
import logging
import urllib.parse
import urllib.request

from django.conf import settings

logger = logging.getLogger(__name__)


class SMSDeliveryError(Exception):
    pass


def sms_provider_configured() -> bool:
    provider = settings.SMS_PROVIDER.lower()
    if provider == "kavenegar":
        return bool(settings.KAVENEGAR_API_KEY)
    if provider == "smsir":
        return bool(settings.SMS_IR_API_KEY and settings.SMS_IR_LINE_NUMBER)
    return False


def send_otp_sms(phone: str, code: str) -> None:
    provider = settings.SMS_PROVIDER.lower()
    text = f"ایران ملک\nکد ورود شما: {code}\nاین کد را در اختیار دیگران قرار ندهید."

    if provider == "kavenegar" and settings.KAVENEGAR_API_KEY:
        _send_kavenegar(phone, text)
    elif (
        provider == "smsir"
        and settings.SMS_IR_API_KEY
        and settings.SMS_IR_LINE_NUMBER
    ):
        _send_sms_ir(phone, text)
    else:
        logger.info("SMS provider is not configured; OTP for %s logged in debug mode.", phone)
        if not settings.DEBUG:
            raise SMSDeliveryError("سرویس پیامک پیکربندی نشده است.")


def _send_kavenegar(phone: str, text: str) -> None:
    url = (
        f"https://api.kavenegar.com/v1/{settings.KAVENEGAR_API_KEY}/sms/send.json"
        f"?receptor={urllib.parse.quote(phone)}&message={urllib.parse.quote(text)}"
    )
    if settings.KAVENEGAR_SENDER:
        url += f"&sender={urllib.parse.quote(settings.KAVENEGAR_SENDER)}"
    _request(url, {})


def _send_sms_ir(phone: str, text: str) -> None:
    url = "https://api.sms.ir/v1/send/bulk"
    payload = {
        "lineNumber": settings.SMS_IR_LINE_NUMBER,
        "messageText": text,
        "mobiles": [phone],
    }
    _request(
        url,
        payload,
        headers={"x-api-key": settings.SMS_IR_API_KEY, "Content-Type": "application/json"},
    )


def _request(url: str, payload: dict, headers: dict | None = None) -> None:
    data = json.dumps(payload).encode("utf-8") if payload else None
    req = urllib.request.Request(
        url,
        data=data,
        headers={"Accept": "application/json", **(headers or {})},
        method="POST" if payload else "GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            if response.status >= 400:
                raise SMSDeliveryError("ارسال پیامک ناموفق بود.")
    except Exception as exc:  # pragma: no cover - depends on external provider
        logger.exception("Failed to send SMS")
        raise SMSDeliveryError("ارسال پیامک ناموفق بود. لطفاً دوباره تلاش کنید.") from exc
