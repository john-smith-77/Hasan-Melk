from django.contrib import admin

from .models import BlogPost


@admin.register(BlogPost)
class BlogPostAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "category",
        "status",
        "is_featured",
        "author_name",
        "published_at",
        "views_count",
    )
    list_filter = ("status", "category", "is_featured", "published_at")
    search_fields = ("title", "slug", "excerpt", "content", "author_name")
    prepopulated_fields = {"slug": ("title",)}
    readonly_fields = ("views_count", "created_at", "updated_at", "published_at")
    list_editable = ("is_featured",)
    actions = ("publish_posts", "unpublish_posts")
    fieldsets = (
        (
            "مقاله",
            {
                "fields": (
                    "title",
                    "slug",
                    "category",
                    "excerpt",
                    "content",
                    "cover_image",
                    "cover_alt",
                )
            },
        ),
        ("نویسنده و برچسب‌ها", {"fields": ("author_name", "author_role", "tags", "read_time_minutes")}),
        (
            "انتشار",
            {
                "fields": (
                    "status",
                    "is_featured",
                    "published_at",
                    "views_count",
                    "created_at",
                    "updated_at",
                )
            },
        ),
    )

    @admin.action(description="انتشار مقالات انتخاب‌شده")
    def publish_posts(self, request, queryset):
        for post in queryset:
            post.status = BlogPost.Status.PUBLISHED
            post.save()
        self.message_user(request, "مقالات انتخاب‌شده منتشر شدند.")

    @admin.action(description="برگرداندن مقالات انتخاب‌شده به پیش‌نویس")
    def unpublish_posts(self, request, queryset):
        queryset.update(status=BlogPost.Status.DRAFT)
        self.message_user(request, "مقالات انتخاب‌شده به پیش‌نویس منتقل شدند.")
