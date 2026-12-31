from rest_framework import serializers

from .models import User
from .utils import normalize_phone


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "phone",
            "full_name",
            "national_id",
            "is_staff",
            "is_phone_verified",
            "date_joined",
        ]
        read_only_fields = ["id", "phone", "is_staff", "is_phone_verified", "date_joined"]

    def validate_full_name(self, value):
        value = (value or "").strip()
        if value and len(value) < 3:
            raise serializers.ValidationError("نام و نام خانوادگی باید حداقل ۳ حرف باشد.")
        return value

    def validate_national_id(self, value):
        value = (value or "").strip()
        if value and (not value.isdigit() or len(value) != 10):
            raise serializers.ValidationError("کد ملی باید ۱۰ رقم باشد.")
        return value


class OTPRequestSerializer(serializers.Serializer):
    phone = serializers.CharField(max_length=20)

    def validate_phone(self, value):
        phone = normalize_phone(value)
        if len(phone) != 11 or not phone.startswith("09") or not phone.isdigit():
            raise serializers.ValidationError("شماره موبایل معتبر نیست. مثال: ۰۹۱۲۱۲۳۴۵۶۷")
        return phone


class OTPVerifySerializer(OTPRequestSerializer):
    code = serializers.CharField(max_length=10)

    def validate_code(self, value):
        from .utils import normalize_digits

        code = normalize_digits(value)
        if len(code) != 6 or not code.isdigit():
            raise serializers.ValidationError("کد تأیید باید ۶ رقم باشد.")
        return code
