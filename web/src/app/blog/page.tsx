import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Headset,
  Newspaper,
  RefreshCw,
  Search,
  Tag,
  X,
} from "lucide-react";

import { BlogCard, FeaturedBlogCard } from "@/components/blog/blog-card";
import { BlogSearchBar } from "@/components/blog/blog-filters";
import { PageHero } from "@/components/page-hero";
import { PaginationLinks } from "@/components/pagination";
import { EmptyState, SectionHeading } from "@/components/ui";
import { serverApiOrNull } from "@/lib/api";
import { BLOG_CATEGORIES } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import type { BlogCategory, BlogListResponse, BlogMeta } from "@/lib/types";
import { buildQuery, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "بلاگ ایران ملک | راهنما و تحلیل بازار مسکن",
  description:
    "مقالات آموزشی و تحلیلی ایران ملک درباره خرید، فروش، رهن کامل، رهن و اجاره، سرمایه‌گذاری، بررسی سند ملک و تحلیل بازار مسکن ایران.",
  alternates: { canonical: "/blog" },
  openGraph: {
    type: "website",
    title: "بلاگ ایران ملک | راهنما و تحلیل بازار مسکن",
    description:
      "راهنماهای کاربردی خرید و اجاره خانه، تحلیل بازار مسکن، سرمایه‌گذاری ملکی و نکات حقوقی اسناد از تحریریه ایران ملک.",
    url: "/blog",
  },
};

const PAGE_SIZE = 9;

function paramString(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] || "";
  return value || "";
}

function blogHref(params: {
  category?: string | null;
  q?: string | null;
  tag?: string | null;
  page?: number | null;
}) {
  const query = buildQuery({
    category: params.category || null,
    q: params.q || null,
    tag: params.tag || null,
    page: params.page && params.page > 1 ? params.page : null,
  });
  return query ? `/blog?${query}` : "/blog";
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const rawCategory = paramString(params.category).trim();
  const category: BlogCategory | "" = BLOG_CATEGORIES.some((item) => item.value === rawCategory)
    ? (rawCategory as BlogCategory)
    : "";
  const q = paramString(params.q).trim().slice(0, 80);
  const tag = paramString(params.tag).trim().slice(0, 40);
  const rawPage = Number.parseInt(paramString(params.page), 10);
  const page = Number.isFinite(rawPage) && rawPage > 1 ? rawPage : 1;

  const query = buildQuery({
    category: category || null,
    q: q || null,
    tag: tag || null,
    page_size: PAGE_SIZE,
    page: page > 1 ? page : null,
  });

  const [listResult, metaResult] = await Promise.all([
    serverApiOrNull<BlogListResponse>(`/blog/${query ? `?${query}` : ""}`),
    serverApiOrNull<BlogMeta>("/blog/meta/"),
  ]);

  const list = listResult;
  const meta = metaResult;
  const posts = list?.results || [];
  const categories = meta?.categories?.length
    ? meta.categories
    : BLOG_CATEGORIES.map((item) => ({ ...item, count: 0 }));
  const popularTags = meta?.tags || [];
  const totalPublished = meta?.total ?? list?.count ?? 0;

  const hasActiveFilter = Boolean(category || q || tag);
  const featured = !hasActiveFilter && page === 1 ? posts.find((post) => post.is_featured) || null : null;
  const gridPosts = featured ? posts.filter((post) => post.id !== featured.id) : posts;

  return (
    <>
      <PageHero
        breadcrumb={[{ label: "بلاگ" }]}
        eyebrow="بلاگ ایران ملک"
        title="راهنما و تحلیل بازار مسکن ایران"
        description="از انتخاب محله و بررسی سند تا مقایسه رهن کامل و رهن و اجاره؛ کارشناسان ایران ملک تجربه و داده‌های بازار را به زبان ساده برای شما نوشته‌اند تا با آگاهی بیشتری تصمیم بگیرید."
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/85 px-3 py-1.5 text-[11px] font-semibold text-slate-600 shadow-sm backdrop-blur">
            <Newspaper className="h-3.5 w-3.5 text-brand" />
            {formatNumber(totalPublished)} مقاله منتشرشده
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/85 px-3 py-1.5 text-[11px] font-semibold text-slate-600 shadow-sm backdrop-blur">
            <BookOpen className="h-3.5 w-3.5 text-emerald-600" />
            {formatNumber(categories.length)} دسته‌بندی تخصصی
          </span>
          <Link href="/statistics" className="btn-secondary !py-2 !text-xs">
            <BarChart3 className="h-3.5 w-3.5" />
            آمار زنده بازار مسکن
          </Link>
          <Link href="/consultation" className="btn-secondary !py-2 !text-xs">
            <Headset className="h-3.5 w-3.5" />
            مشاوره تخصصی
          </Link>
        </div>
      </PageHero>

      <div className="container-page space-y-7 py-8 lg:py-10">
        {featured && <FeaturedBlogCard post={featured} priority />}

        {/* Filters */}
        <section className="rounded-3xl border border-line bg-white p-4 shadow-[0_14px_36px_-28px_rgba(16,28,44,0.45)] sm:p-5">
          <div
            className="scrollbar-hide -mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
            role="tablist"
            aria-label="دسته‌بندی مقالات بلاگ"
          >
            <Link
              href={blogHref({ q: q || null, tag: tag || null })}
              role="tab"
              aria-selected={!category}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold transition",
                !category
                  ? "bg-brand text-white shadow-sm"
                  : "border border-slate-200 bg-white text-slate-600 hover:border-brand/30 hover:text-brand",
              )}
            >
              همه مقالات
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-black",
                  !category ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500",
                )}
              >
                {formatNumber(totalPublished)}
              </span>
            </Link>
            {categories.map((item) => {
              const active = category === item.value;
              return (
                <Link
                  key={item.value}
                  href={blogHref({
                    category: active ? null : item.value,
                    q: q || null,
                    tag: tag || null,
                  })}
                  role="tab"
                  aria-selected={active}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold transition",
                    active
                      ? "bg-brand text-white shadow-sm"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-brand/30 hover:text-brand",
                  )}
                >
                  {item.label}
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-black",
                      active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500",
                    )}
                  >
                    {formatNumber(item.count)}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center">
            <BlogSearchBar initialQuery={q} category={category || undefined} tag={tag || undefined} />
          </div>

          {popularTags.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                <Tag className="h-3.5 w-3.5" />
                برچسب‌های پرتکرار:
              </span>
              {popularTags.slice(0, 12).map((item) => {
                const active = tag === item.value;
                return (
                  <Link
                    key={item.value}
                    href={blogHref({
                      category: category || null,
                      q: q || null,
                      tag: active ? null : item.value,
                    })}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition",
                      active
                        ? "border-brand bg-brand-soft text-brand"
                        : "border-slate-200 bg-white text-slate-600 hover:border-brand/30 hover:text-brand",
                    )}
                  >
                    #{item.value}
                    <span className="text-[10px] font-medium text-slate-400">{formatNumber(item.count)}</span>
                  </Link>
                );
              })}
            </div>
          )}

          {(hasActiveFilter || page > 1) && (
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 text-[11px] text-slate-600">
              <span className="font-semibold">
                {list ? (
                  <>
                    <span className="font-black text-ink">{formatNumber(list.count)}</span> مقاله یافت شد
                  </>
                ) : (
                  "فیلترهای فعال:"
                )}
              </span>
              {category && (
                <Link
                  href={blogHref({ q: q || null, tag: tag || null })}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-semibold transition hover:bg-slate-200"
                >
                  دسته: {categories.find((item) => item.value === category)?.label || category}
                  <X className="h-3 w-3" />
                </Link>
              )}
              {q && (
                <Link
                  href={blogHref({ category: category || null, tag: tag || null })}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-semibold transition hover:bg-slate-200"
                >
                  جستجو: «{q}»
                  <X className="h-3 w-3" />
                </Link>
              )}
              {tag && (
                <Link
                  href={blogHref({ category: category || null, q: q || null })}
                  className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 font-semibold transition hover:bg-slate-200"
                >
                  برچسب: #{tag}
                  <X className="h-3 w-3" />
                </Link>
              )}
              {hasActiveFilter && (
                <Link href="/blog" className="mr-auto font-bold text-brand hover:underline">
                  حذف همه فیلترها
                </Link>
              )}
            </div>
          )}
        </section>

        {/* Results */}
        {!list ? (
          <EmptyState
            icon={<RefreshCw className="h-6 w-6" />}
            title={page > 1 ? "دریافت این صفحه از مقالات ممکن نشد" : "دریافت مقالات ممکن نشد"}
            description={
              page > 1
                ? "ممکن است این صفحه وجود نداشته باشد یا اتصال به سرور برقرار نشده باشد. از صفحه اول مقالات شروع کنید."
                : "لطفاً چند لحظه بعد دوباره تلاش کنید. اگر فیلتری انتخاب کرده‌اید، با حذف آن‌ها ممکن است مقالات نمایش داده شوند."
            }
            action={
              <Link href={blogHref({ category: category || null, q: q || null, tag: tag || null })} className="btn-primary">
                <Search className="h-4 w-4" />
                بازگشت به فهرست مقالات
              </Link>
            }
          />
        ) : posts.length === 0 ? (
          <EmptyState
            icon={<Newspaper className="h-6 w-6" />}
            title={
              hasActiveFilter
                ? "مقاله‌ای با این فیلترها پیدا نشد"
                : "هنوز مقاله‌ای در بلاگ ایران ملک منتشر نشده است"
            }
            description={
              hasActiveFilter
                ? "عبارت جستجو یا فیلترهای دسته‌بندی و برچسب را تغییر دهید یا همه فیلترها را حذف کنید."
                : "به‌زودی راهنماها و تحلیل‌های تازه درباره بازار مسکن ایران در این بخش منتشر می‌شود."
            }
            action={
              hasActiveFilter ? (
                <Link href="/blog" className="btn-primary">
                  مشاهده همه مقالات
                </Link>
              ) : (
                <Link href="/statistics" className="btn-secondary">
                  <BarChart3 className="h-4 w-4" />
                  مشاهده آمار بازار مسکن
                </Link>
              )
            }
          />
        ) : (
          <>
            {gridPosts.length > 0 && (
              <section>
                <SectionHeading
                  eyebrow={hasActiveFilter ? "نتیجه جستجو" : "تازه‌های بلاگ"}
                  title={hasActiveFilter ? "مقالات مطابق فیلترهای شما" : "آخرین مقالات و راهنماها"}
                  subtitle={
                    featured
                      ? "به‌جز مقاله ویژه بالا، جدیدترین مطالب منتشرشده توسط تحریریه و کارشناسان ایران ملک را بخوانید."
                      : "جدیدترین مطالب منتشرشده توسط تحریریه و کارشناسان ایران ملک را بخوانید."
                  }
                />
                <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {gridPosts.map((post, index) => (
                    <BlogCard key={post.id} post={post} priority={index < 3} />
                  ))}
                </div>
              </section>
            )}

            <PaginationLinks
              page={list.page}
              totalPages={list.total_pages}
              basePath="/blog"
              params={{ category: category || null, q: q || null, tag: tag || null }}
              className="pt-2"
            />
          </>
        )}

        {/* CTA */}
        <section className="relative mt-4 overflow-hidden rounded-3xl border border-line bg-gradient-to-l from-brand-soft via-white to-cream p-6 shadow-[0_18px_50px_-34px_rgba(16,28,44,0.55)] sm:p-8">
          <div className="pointer-events-none absolute -left-16 -top-16 h-52 w-52 rounded-full bg-brand/10 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="eyebrow">
                <Headset className="h-3.5 w-3.5" />
                از مطالعه تا تصمیم
              </span>
              <h2 className="mt-3 text-xl font-black leading-[1.6] text-ink sm:text-2xl">
                برای انتخاب ملک، داده‌های بازار را کنار تجربه کارشناسان ببینید
              </h2>
              <p className="mt-2 text-sm leading-8 text-slate-600">
                آمار قیمت هر متر، ودیعه و اجاره را در صفحه آمار بازار بررسی کنید یا درخواست مشاوره تخصصی ثبت کنید تا
                کارشناسان ایران ملک در خرید، فروش، رهن و اجاره همراهتان باشند.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <Link href="/search" className="btn-primary">
                <Search className="h-4 w-4" />
                جستجوی ملک
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <Link href="/consultation" className="btn-secondary">
                <Headset className="h-4 w-4" />
                مشاوره تخصصی
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
