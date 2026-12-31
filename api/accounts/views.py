import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model, login, logout
from django.contrib.auth.hashers import check_password, make_password
from django.middleware.csrf import get_token, rotate_token
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import OTPCode
from .serializers import OTPRequestSerializer, OTPVerifySerializer, UserSerializer
from .sms import SMSDeliveryError, send_otp_sms, sms_provider_configured

User = get_user_model()


def client_ip(request) -> str | None:
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")


class OTPRequestView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = OTPRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        phone = serializer.validated_data["phone"]
        now = timezone.now()

        recent = OTPCode.objects.filter(phone=phone, consumed=False).order_by("-created_at").first()
        cooldown_end = None
        if recent:
            cooldown_end = recent.created_at + timedelta(
                seconds=settings.OTP_RESEND_COOLDOWN_SECONDS
            )
            # Also allow resend immediately if the previous code has already expired.
            if now < recent.expires_at and now < cooldown_end:
                wait = int((cooldown_end - now).total_seconds()) + 1
                return Response(
                    {"detail": f"کد قبلی ارسال شده است. لطفاً {wait} ثانیه دیگر دوباره تلاش کنید.", "retry_after": wait},
                    status=status.HTTP_429_TOO_MANY_REQUESTS,
                )

        hour_ago = now - timedelta(hours=1)
        if OTPCode.objects.filter(phone=phone, created_at__gte=hour_ago).count() >= settings.OTP_MAX_PER_HOUR:
            return Response(
                {"detail": "تعداد درخواست‌های کد تأیید بیش از حد مجاز است. لطفاً یک ساعت دیگر تلاش کنید."},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )
        if request_ip := client_ip(request):
            if OTPCode.objects.filter(request_ip=request_ip, created_at__gte=hour_ago).count() >= 40:
                return Response(
                    {"detail": "تعداد درخواست‌ها از این اتصال بیش از حد مجاز است. لطفاً بعداً تلاش کنید."},
                    status=status.HTTP_429_TOO_MANY_REQUESTS,
                )

        code = f"{secrets.randbelow(1_000_000):06d}"
        otp = OTPCode.objects.create(
            phone=phone,
            code_hash=make_password(code),
            expires_at=now + timedelta(seconds=settings.OTP_CODE_TTL_SECONDS),
            request_ip=client_ip(request),
        )
        try:
            send_otp_sms(phone, code)
        except SMSDeliveryError as exc:
            otp.delete()
            return Response({"detail": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)

        payload = {
            "detail": "کد تأیید به شماره موبایل شما ارسال شد.",
            "expires_in": settings.OTP_CODE_TTL_SECONDS,
            "retry_after": settings.OTP_RESEND_COOLDOWN_SECONDS,
        }
        if settings.DEBUG:
            payload["dev_code"] = code
            payload["dev_note"] = "حالت توسعه: کد تأیید در پاسخ API برگردانده می‌شود."
            if not sms_provider_configured():
                payload["sms_configured"] = False
        return Response(payload, status=status.HTTP_200_OK)


class OTPVerifyView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = OTPVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        phone = serializer.validated_data["phone"]
        code = serializer.validated_data["code"]
        now = timezone.now()

        otp = OTPCode.objects.filter(phone=phone, consumed=False).order_by("-created_at").first()
        if not otp:
            return Response(
                {"detail": "کد تأیید معتبر نیست. لطفاً کد جدید دریافت کنید."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if otp.is_expired:
            otp.consumed = True
            otp.save(update_fields=["consumed"])
            return Response(
                {"detail": "کد تأیید منقضی شده است. لطفاً کد جدید دریافت کنید."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if otp.attempts >= 5:
            otp.consumed = True
            otp.save(update_fields=["consumed"])
            return Response(
                {"detail": "تعداد تلاش‌های ناموفق بیش از حد مجاز است. لطفاً کد جدید دریافت کنید."},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )

        if not check_password(code, otp.code_hash):
            otp.attempts += 1
            if otp.attempts >= 5:
                otp.consumed = True
            otp.save(update_fields=["attempts", "consumed"])
            remaining = max(0, 5 - otp.attempts)
            return Response(
                {"detail": f"کد تأیید نادرست است. {remaining} تلاش دیگر باقی مانده است."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        otp.consumed = True
        otp.save(update_fields=["consumed"])

        user, created = User.objects.get_or_create(
            phone=phone,
            defaults={"full_name": "", "is_phone_verified": True},
        )
        if not user.is_phone_verified:
            user.is_phone_verified = True
            user.save(update_fields=["is_phone_verified"])
        if created:
            user.set_unusable_password()
            user.save(update_fields=["password"])

        login(request, user, backend="django.contrib.auth.backends.ModelBackend")
        rotate_token(request)
        get_token(request)
        return Response(
            {
                "detail": "با موفقیت وارد شدید.",
                "user": UserSerializer(user).data,
                "is_new_user": created,
            }
        )


class LogoutView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        logout(request)
        return Response({"detail": "از حساب خود خارج شدید."})


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = UserSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class CSRFView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        token = get_token(request)
        return Response({"detail": "ok", "csrf_token": token})
