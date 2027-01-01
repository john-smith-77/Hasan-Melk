import json

from rest_framework import serializers

from .models import BlogPost, clean_tags


def file_url(request, file_field):
    if not file_field:
        return None
    try:
        return file_field.url
    except ValueError:
        return None


class FlexibleTagsField(serializers.Field):
    """Accepts a list of tags or a JSON/comma-separated string (for multipart forms)."""

    def to_internal_value(self, data):
        if data is None:
            return []
        if isinstance(data, list):
            return clean_tags(data)
        if isinstance(data, str):
            text = data.strip()
            if not text:
                return []
            if text.startswith("["):
                try:
                    parsed = json.loads(text)
                except json.JSONDecodeError:
                    raise serializers.ValidationError("فهرست برچسب‌ها معتبر نیست.")
                if not isinstance(parsed, list):
                    raise serializers.ValidationError("فهرست برچسب‌ها معتبر نیست.")
                return clean_tags(parsed)
            return clean_tags(text)
        raise serializers.ValidationError("فهرست برچسب‌ها معتبر نیست.")

    def to_representation(self, value):
        return value or []


class BlogPostListSerializer(serializers.ModelSerializer):
    category_label = serializers.CharField(source="get_category_display", read_only=True)
    cover_image = serializers.SerializerMethodField()

    class Meta:
        model = BlogPost
        fields = [
            "id",
            "slug",
            "title",
            "category",
            "category_label",
            "excerpt",
            "cover_image",
            "cover_alt",
            "author_name",
            "author_role",
            "tags",
            "read_time_minutes",
            "is_featured",
            "published_at",
            "views_count",
        ]

    def get_cover_image(self, obj):
        return file_url(self.context.get("request"), obj.cover_image)


class BlogPostDetailSerializer(BlogPostListSerializer):
    related = serializers.SerializerMethodField()

    class Meta(BlogPostListSerializer.Meta):
        fields = [
            *BlogPostListSerializer.Meta.fields,
            "content",
            "related",
            "created_at",
            "updated_at",
        ]

    def get_related(self, obj):
        related = self.context.get("related") or []
        return BlogPostListSerializer(related, many=True, context=self.context).data


class BlogPostAdminSerializer(BlogPostDetailSerializer):
    status_label = serializers.CharField(source="get_status_display", read_only=True)

    class Meta(BlogPostDetailSerializer.Meta):
        fields = [
            *BlogPostDetailSerializer.Meta.fields,
            "status",
            "status_label",
        ]


class BlogPostWriteSerializer(serializers.ModelSerializer):
    tags = FlexibleTagsField(required=False)
    remove_cover = serializers.BooleanField(write_only=True, required=False, default=False)

    class Meta:
        model = BlogPost
        fields = [
            "title",
            "category",
            "excerpt",
            "content",
            "cover_image",
            "cover_alt",
            "author_name",
            "author_role",
            "tags",
            "read_time_minutes",
            "status",
            "is_featured",
            "remove_cover",
        ]
        extra_kwargs = {
            "content": {"allow_blank": False},
            "excerpt": {"required": False, "allow_blank": True},
            "cover_image": {"required": False, "allow_null": True},
            "cover_alt": {"required": False, "allow_blank": True},
            "author_name": {"required": False, "allow_blank": True},
            "author_role": {"required": False, "allow_blank": True},
            "read_time_minutes": {"required": False, "allow_null": True},
            "is_featured": {"required": False},
        }

    def validate_title(self, value):
        value = " ".join(value.split())
        if len(value) < 5:
            raise serializers.ValidationError("عنوان مقاله باید حداقل ۵ حرف باشد.")
        if len(value) > 180:
            raise serializers.ValidationError("عنوان مقاله حداکثر ۱۸۰ حرف است.")
        return value

    def validate_excerpt(self, value):
        return (value or "").strip()

    def validate_content(self, value):
        value = (value or "").strip()
        if len(value) < 80:
            raise serializers.ValidationError("متن مقاله باید حداقل ۸۰ حرف باشد.")
        if len(value) > 60000:
            raise serializers.ValidationError("متن مقاله بیش از حد طولانی است.")
        return value

    def validate_cover_alt(self, value):
        return " ".join((value or "").split())[:200]

    def validate_author_name(self, value):
        value = " ".join((value or "").split())
        return value or "تحریریه ایران ملک"

    def validate_author_role(self, value):
        return " ".join((value or "").split())[:120]

    def validate_read_time_minutes(self, value):
        if value is not None and (value < 1 or value > 180):
            raise serializers.ValidationError("زمان مطالعه باید بین ۱ تا ۱۸۰ دقیقه باشد.")
        return value

    def validate_cover_image(self, value):
        if not value:
            return value
        if value.size > 5 * 1024 * 1024:
            raise serializers.ValidationError("حجم تصویر کاور حداکثر ۵ مگابایت است.")
        content_type = getattr(value, "content_type", "") or ""
        if content_type and content_type not in {"image/jpeg", "image/png", "image/webp"}:
            raise serializers.ValidationError("فرمت تصویر کاور باید JPG، PNG یا WebP باشد.")
        return value

    def validate_status(self, value):
        if value not in BlogPost.Status.values:
            raise serializers.ValidationError("وضعیت مقاله معتبر نیست.")
        return value

    def update(self, instance, validated_data):
        remove_cover = validated_data.pop("remove_cover", False)
        old_cover = instance.cover_image
        new_cover = validated_data.get("cover_image")
        if remove_cover and not new_cover:
            if old_cover:
                old_cover.delete(save=False)
            validated_data["cover_image"] = None
        elif new_cover and old_cover and old_cover.name != getattr(new_cover, "name", None):
            old_cover.delete(save=False)
        return super().update(instance, validated_data)

    def create(self, validated_data):
        validated_data.pop("remove_cover", None)
        return super().create(validated_data)
