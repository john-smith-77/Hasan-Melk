from collections import Counter

from django.db.models import Count, F, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from config.pagination import StandardPagination

from .models import BlogPost
from .serializers import (
    BlogPostAdminSerializer,
    BlogPostDetailSerializer,
    BlogPostListSerializer,
    BlogPostWriteSerializer,
)

TRUTHY = {"1", "true", "yes", "on"}
FALSEY = {"0", "false", "no", "off"}


def published_posts_queryset():
    return BlogPost.objects.filter(
        status=BlogPost.Status.PUBLISHED,
        published_at__isnull=False,
        published_at__lte=timezone.now(),
    )


class BlogMetaView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        published = published_posts_queryset()
        category_counts = dict(
            published.values_list("category").annotate(total=Count("id")).values_list("category", "total")
        )
        categories = [
            {"value": value, "label": label, "count": category_counts.get(value, 0)}
            for value, label in BlogPost.Category.choices
        ]
        tag_counter: Counter[str] = Counter()
        for tags in published.values_list("tags", flat=True):
            for tag in tags or []:
                tag_counter[str(tag)] += 1
        popular_tags = [
            {"value": tag, "count": count}
            for tag, count in sorted(tag_counter.items(), key=lambda item: (-item[1], item[0]))[:16]
        ]
        return Response(
            {
                "categories": categories,
                "tags": popular_tags,
                "total": published.count(),
            }
        )


class BlogPostListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        params = request.query_params
        qs = published_posts_queryset().order_by("-is_featured", "-published_at")

        category = (params.get("category") or "").strip()
        if category:
            if category not in BlogPost.Category.values:
                return Response(
                    {"detail": "دسته‌بندی مقاله نامعتبر است."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            qs = qs.filter(category=category)

        featured_raw = (params.get("featured") or "").strip().lower()
        if featured_raw:
            if featured_raw in TRUTHY:
                qs = qs.filter(is_featured=True)
            elif featured_raw in FALSEY:
                qs = qs.filter(is_featured=False)
            else:
                return Response(
                    {"detail": "پارامتر ویژه نامعتبر است."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        q = (params.get("q") or "").strip()[:80]
        tag = (params.get("tag") or "").strip()[:40]

        posts = list(qs)
        if q:
            needle = q.casefold()
            posts = [
                post
                for post in posts
                if needle in post.title.casefold()
                or needle in (post.excerpt or "").casefold()
                or needle in (post.content or "").casefold()
                or needle in (post.author_name or "").casefold()
                or any(needle in str(item).casefold() for item in (post.tags or []))
            ]
        if tag:
            wanted = tag.casefold()
            posts = [
                post
                for post in posts
                if any(str(item).casefold() == wanted for item in (post.tags or []))
            ]

        paginator = StandardPagination()
        page = paginator.paginate_queryset(posts, request, view=self)
        serializer = BlogPostListSerializer(page, many=True, context={"request": request})
        response = paginator.get_paginated_response(serializer.data)
        response.data["filters"] = {
            "category": category or None,
            "q": q,
            "tag": tag,
        }
        return response


class BlogPostDetailView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, slug):
        post = published_posts_queryset().filter(slug=slug).first()
        if not post:
            return Response(
                {"detail": "مقاله مورد نظر پیدا نشد."},
                status=status.HTTP_404_NOT_FOUND,
            )
        BlogPost.objects.filter(pk=post.pk).update(views_count=F("views_count") + 1)
        post.views_count += 1

        related = list(
            published_posts_queryset()
            .filter(category=post.category)
            .exclude(pk=post.pk)
            .order_by("-published_at")[:3]
        )
        if len(related) < 3:
            seen_ids = [post.pk, *[item.pk for item in related]]
            related.extend(
                published_posts_queryset()
                .exclude(pk__in=seen_ids)
                .order_by("-published_at")[: 3 - len(related)]
            )

        serializer = BlogPostDetailSerializer(
            post, context={"request": request, "related": related}
        )
        return Response(serializer.data)


class BlogAdminListCreateView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        params = request.query_params
        qs = BlogPost.objects.all().order_by("-updated_at", "-created_at")

        status_filter = (params.get("status") or "").strip()
        if status_filter and status_filter != "all":
            if status_filter not in BlogPost.Status.values:
                return Response(
                    {"detail": "وضعیت مقاله نامعتبر است."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            qs = qs.filter(status=status_filter)

        category = (params.get("category") or "").strip()
        if category:
            if category not in BlogPost.Category.values:
                return Response(
                    {"detail": "دسته‌بندی مقاله نامعتبر است."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            qs = qs.filter(category=category)

        q = (params.get("q") or "").strip()[:80]
        if q:
            qs = qs.filter(
                Q(title__icontains=q)
                | Q(slug__icontains=q)
                | Q(excerpt__icontains=q)
                | Q(content__icontains=q)
                | Q(author_name__icontains=q)
            )

        paginator = StandardPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        serializer = BlogPostAdminSerializer(page, many=True, context={"request": request})
        response = paginator.get_paginated_response(serializer.data)
        response.data["counts"] = {
            "draft": BlogPost.objects.filter(status=BlogPost.Status.DRAFT).count(),
            "published": BlogPost.objects.filter(status=BlogPost.Status.PUBLISHED).count(),
            "all": BlogPost.objects.count(),
        }
        return response

    def post(self, request):
        serializer = BlogPostWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        post = serializer.save()
        return Response(
            {
                "detail": "مقاله جدید با موفقیت ایجاد شد.",
                "post": BlogPostAdminSerializer(post, context={"request": request}).data,
            },
            status=status.HTTP_201_CREATED,
        )


class BlogAdminDetailView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request, pk):
        post = get_object_or_404(BlogPost, pk=pk)
        return Response({"post": BlogPostAdminSerializer(post, context={"request": request}).data})

    def patch(self, request, pk):
        post = get_object_or_404(BlogPost, pk=pk)
        serializer = BlogPostWriteSerializer(post, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        post = serializer.save()
        return Response(
            {
                "detail": "مقاله با موفقیت به‌روزرسانی شد.",
                "post": BlogPostAdminSerializer(post, context={"request": request}).data,
            }
        )

    def delete(self, request, pk):
        post = get_object_or_404(BlogPost, pk=pk)
        if post.cover_image:
            post.cover_image.delete(save=False)
        post.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
