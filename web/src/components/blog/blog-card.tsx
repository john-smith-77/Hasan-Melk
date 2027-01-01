import Link from "next/link";
import { ArrowLeft, CalendarDays, Clock, Eye, Newspaper, Sparkles } from "lucide-react";

import { Badge } from "@/components/ui";
import { blogAuthorInitial, blogCategoryLabel, blogPath } from "@/lib/blog";
import { BLOG_CATEGORY_BADGE } from "@/lib/constants";
import { formatDateFa, formatNumber } from "@/lib/format";
import type { BlogPostSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

function CoverPlaceholder() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
      <Newspaper className="h-8 w-8" />
      <span className="text-[11px] font-medium">مقاله ایران ملک</span>
    </div>
  );
}

export function BlogCard({
  post,
  priority = false,
  className,
}: {
  post: BlogPostSummary;
  priority?: boolean;
  className?: string;
}) {
  const href = blogPath(post.slug);
  const categoryLabel = blogCategoryLabel(post);

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_14px_36px_-28px_rgba(16,28,44,0.45)] transition duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-card",
        className,
      )}
    >
      <Link href={href} aria-label={post.title} className="relative block aspect-[16/10] overflow-hidden bg-slate-100">
        {post.cover_image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={post.cover_image}
            alt={post.cover_alt || post.title}
            loading={priority ? "eager" : "lazy"}
            decoding="async"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
          />
        ) : (
          <CoverPlaceholder />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/30 via-transparent to-transparent" />
        <div className="pointer-events-none absolute right-3 top-3 flex flex-wrap gap-1.5">
          <Badge className={cn("shadow-sm", BLOG_CATEGORY_BADGE[post.category])}>{categoryLabel}</Badge>
          {post.is_featured && (
            <Badge className="bg-ink/85 text-white shadow-sm backdrop-blur">
              <Sparkles className="h-3 w-3" />
              ویژه
            </Badge>
          )}
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <h3 className="text-base font-black leading-8 text-ink transition group-hover:text-brand">
          <Link href={href}>{post.title}</Link>
        </h3>
        {post.excerpt && (
          <p className="mt-2 line-clamp-3 text-sm leading-7 text-slate-600">{post.excerpt}</p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] font-medium text-slate-500">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {formatNumber(post.read_time_minutes)} دقیقه مطالعه
          </span>
          {post.published_at && (
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
              {formatDateFa(post.published_at)}
            </span>
          )}
          {post.views_count > 0 && (
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5 text-slate-400" />
              {formatNumber(post.views_count)} بازدید
            </span>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
          <span className="inline-flex min-w-0 items-center gap-2 text-xs font-semibold text-slate-600">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-ink text-[11px] font-black text-white">
              {blogAuthorInitial(post.author_name)}
            </span>
            <span className="truncate">{post.author_name || "تحریریه ایران ملک"}</span>
          </span>
          <Link
            href={href}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-brand transition hover:text-brand-dark"
          >
            ادامه مطلب
            <ArrowLeft className="h-3.5 w-3.5 transition group-hover:-translate-x-0.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export function FeaturedBlogCard({
  post,
  priority = false,
  className,
}: {
  post: BlogPostSummary;
  priority?: boolean;
  className?: string;
}) {
  const href = blogPath(post.slug);
  const categoryLabel = blogCategoryLabel(post);

  return (
    <article
      className={cn(
        "group overflow-hidden rounded-3xl border border-line bg-white shadow-card transition duration-300 hover:border-slate-300",
        className,
      )}
    >
      <div className="grid lg:grid-cols-2">
        <Link href={href} aria-label={post.title} className="relative block min-h-[220px] overflow-hidden bg-slate-100 lg:min-h-[360px]">
          {post.cover_image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={post.cover_image}
              alt={post.cover_alt || post.title}
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.04]"
            />
          ) : (
            <CoverPlaceholder />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent" />
          <div className="pointer-events-none absolute right-4 top-4 flex flex-wrap gap-1.5">
            <Badge className={cn("shadow-sm", BLOG_CATEGORY_BADGE[post.category])}>{categoryLabel}</Badge>
            <Badge className="bg-ink/85 text-white shadow-sm backdrop-blur">
              <Sparkles className="h-3 w-3" />
              مقاله ویژه
            </Badge>
          </div>
        </Link>

        <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-10">
          <span className="eyebrow w-fit">
            <Sparkles className="h-3.5 w-3.5" />
            پیشنهاد مطالعه تحریریه
          </span>
          <h2 className="mt-4 text-xl font-black leading-[1.7] tracking-tight text-ink sm:text-2xl lg:text-[1.75rem]">
            <Link href={href} className="transition hover:text-brand">
              {post.title}
            </Link>
          </h2>
          {post.excerpt && (
            <p className="mt-3 text-sm leading-8 text-slate-600 sm:text-[15px]">{post.excerpt}</p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-[11px] font-black text-white">
                {blogAuthorInitial(post.author_name)}
              </span>
              <span>
                {post.author_name || "تحریریه ایران ملک"}
                {post.author_role && (
                  <span className="block text-[10px] font-medium text-slate-400">{post.author_role}</span>
                )}
              </span>
            </span>
            {post.published_at && (
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                {formatDateFa(post.published_at)}
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              {formatNumber(post.read_time_minutes)} دقیقه مطالعه
            </span>
          </div>

          <Link href={href} className="btn-primary mt-6 w-fit">
            مطالعه کامل مقاله
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
