import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  CalendarDays,
  Clock,
  Eye,
  Headset,
  ImageOff,
  Search,
  Tag,
} from "lucide-react";

import { ArticleContent } from "@/components/blog/article-content";
import { BlogCard } from "@/components/blog/blog-card";
import { CopyLinkButton } from "@/components/blog/copy-link-button";
import { PageHero } from "@/components/page-hero";
import { SectionHeading } from "@/components/ui";
import { serverApiOrNull } from "@/lib/api";
import { blogAuthorInitial, blogCategoryLabel, blogPath } from "@/lib/blog";
import { BLOG_CATEGORY_BADGE } from "@/lib/constants";
import { formatDateFa, formatNumber, formatRelativeTime, truncate } from "@/lib/format";
import type { BlogPostDetail } from "@/lib/types";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const getPost = cache(async (slug: string) => {
  return serverApiOrNull<BlogPostDetail>(`/blog/${encodeURIComponent(slug)}/`);
});

function siteOrigin() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
}

function decodeSlug(value: string) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function absoluteMedia(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  try {
    return new URL(path, siteOrigin()).toString();
  } catch {
    return undefined;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(decodeSlug(slug));
  if (!post) {
    return { title: "مقاله یافت نشد", robots: { index: false, follow: false } };
  }

  const description = truncate(
    (post.excerpt || post.content || "").replace(/[#>*\-\[\]()]/g, " ").replace(/\s+/g, " ").trim(),
    160,
  );
  const canonical = `/blog/${encodeURIComponent(post.slug)}`;
  const cover = absoluteMedia(post.cover_image);

  return {
    title: post.title,
    description,
    authors: [{ name: post.author_name || "تحریریه ایران ملک" }],
    keywords: post.tags,
    alternates: { canonical },
    openGraph: {
      type: "article",
      title: post.title,
      description,
      url: canonical,
      publishedTime: post.published_at || undefined,
      modifiedTime: post.updated_at,
      authors: [post.author_name || "تحریریه ایران ملک"],
      tags: post.tags,
      section: blogCategoryLabel(post),
      images: cover ? [{ url: cover, alt: post.cover_alt || post.title }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      images: cover ? [cover] : undefined,
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await getPost(decodeSlug(slug));
  if (!post) notFound();

  const categoryLabel = blogCategoryLabel(post);
  const cover = absoluteMedia(post.cover_image);
  const related = post.related || [];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    image: cover ? [cover] : undefined,
    datePublished: post.published_at || undefined,
    dateModified: post.updated_at,
    inLanguage: "fa-IR",
    articleSection: categoryLabel,
    keywords: post.tags?.length ? post.tags.join("، ") : undefined,
    wordCount: post.content ? post.content.split(/\s+/).filter(Boolean).length : undefined,
    author: {
      "@type": "Person",
      name: post.author_name || "تحریریه ایران ملک",
      jobTitle: post.author_role || undefined,
    },
    publisher: {
      "@type": "Organization",
      name: "ایران ملک",
      logo: {
        "@type": "ImageObject",
        url: new URL("/icons/icon-192.png", siteOrigin()).toString(),
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${siteOrigin()}${blogPath(post.slug)}`,
    },
  };

  const quickLinks = [
    {
      href: "/search",
      icon: <Search className="h-4 w-4" />,
      title: "جستجوی ملک در سراسر ایران",
      text: "آگهی‌های خرید، رهن کامل و رهن و اجاره با فیلتر شهر، محله و بودجه.",
    },
    {
      href: "/statistics",
      icon: <BarChart3 className="h-4 w-4" />,
      title: "آمار بازار مسکن ایران",
      text: "میانگین قیمت هر متر، ودیعه و اجاره به تفکیک شهر و نوع ملک.",
    },
    {
      href: "/consultation",
      icon: <Headset className="h-4 w-4" />,
      title: "مشاوره تخصصی ملک",
      text: "بررسی سند، ارزیابی قیمت و مشاوره خرید، فروش، رهن و اجاره.",
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <PageHero
        breadcrumb={[
          { label: "بلاگ", href: "/blog" },
          { label: categoryLabel, href: `/blog?category=${post.category}` },
          { label: truncate(post.title, 44) },
        ]}
        eyebrow={categoryLabel}
        title={post.title}
        description={post.excerpt}
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <span className="inline-flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-sm font-black text-white">
              {blogAuthorInitial(post.author_name)}
            </span>
            <span className="text-xs">
              <span className="block font-black text-ink">{post.author_name || "تحریریه ایران ملک"}</span>
              {post.author_role && <span className="mt-0.5 block text-[11px] text-slate-500">{post.author_role}</span>}
            </span>
          </span>
          <span className="hidden h-8 w-px bg-slate-200 sm:block" />
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
            <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
            {formatDateFa(post.published_at)}
            {post.published_at && (
              <span className="font-medium text-slate-400">({formatRelativeTime(post.published_at)})</span>
            )}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            {formatNumber(post.read_time_minutes)} دقیقه مطالعه
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
            <Eye className="h-3.5 w-3.5 text-slate-400" />
            {formatNumber(post.views_count)} بازدید
          </span>
          <CopyLinkButton />
        </div>
      </PageHero>

      <div className="container-page py-8 lg:py-10">
        <div className="grid gap-8 lg:grid-cols-12">
          <article className="min-w-0 lg:col-span-8">
            {post.cover_image ? (
              <figure className="mb-6 overflow-hidden rounded-3xl border border-line bg-slate-100 shadow-card">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.cover_image}
                  alt={post.cover_alt || post.title}
                  className="aspect-[16/9] w-full object-cover"
                />
                {post.cover_alt && (
                  <figcaption className="border-t border-line bg-white px-4 py-2.5 text-[11px] text-slate-500">
                    {post.cover_alt}
                  </figcaption>
                )}
              </figure>
            ) : (
              <div className="mb-6 flex aspect-[16/7] w-full flex-col items-center justify-center gap-2 rounded-3xl border border-line bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
                <ImageOff className="h-9 w-9" />
                <span className="text-xs font-medium">مقاله ایران ملک</span>
              </div>
            )}

            <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_18px_45px_-32px_rgba(16,28,44,0.45)] sm:p-8 lg:p-10">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold",
                  BLOG_CATEGORY_BADGE[post.category],
                )}
              >
                <BookOpen className="h-3.5 w-3.5" />
                {categoryLabel}
              </span>

              <ArticleContent content={post.content} className="mt-5" />

              {post.tags.length > 0 && (
                <div className="mt-9 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-6">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
                    <Tag className="h-3.5 w-3.5" />
                    برچسب‌ها:
                  </span>
                  {post.tags.map((item) => (
                    <Link
                      key={item}
                      href={`/blog?tag=${encodeURIComponent(item)}`}
                      className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:border-brand/30 hover:text-brand"
                    >
                      #{item}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-cream/70 px-4 py-3.5 text-xs text-slate-600">
              <span>
                آخرین به‌روزرسانی مقاله: <span className="font-bold text-ink">{formatDateFa(post.updated_at)}</span>
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Link href="/blog" className="btn-secondary !py-2 !text-xs">
                  بازگشت به بلاگ
                </Link>
                <CopyLinkButton />
              </div>
            </div>
          </article>

          <aside className="min-w-0 lg:col-span-4">
            <div className="space-y-5 lg:sticky lg:top-24">
              <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-28px_rgba(16,28,44,0.45)]">
                <span className="eyebrow">درباره نویسنده</span>
                <div className="mt-4 flex items-center gap-3">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-ink text-lg font-black text-white">
                    {blogAuthorInitial(post.author_name)}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-black text-ink">{post.author_name || "تحریریه ایران ملک"}</p>
                    {post.author_role && <p className="mt-0.5 text-xs text-slate-500">{post.author_role}</p>}
                  </div>
                </div>
                <p className="mt-3.5 text-xs leading-7 text-slate-600">
                  این مطلب در بلاگ ایران ملک و برای راهنمایی شفاف خریداران، فروشندگان و مستأجران تهیه شده است. پیش از
                  تصمیم نهایی، شرایط ملک و مدارک آن را با کارشناسان بررسی کنید.
                </p>
              </section>

              <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-28px_rgba(16,28,44,0.45)]">
                <h2 className="text-sm font-black text-ink">قدم بعدی شما</h2>
                <div className="mt-3 space-y-2.5">
                  {quickLinks.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group flex items-start gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-brand/25 hover:bg-brand-soft/40"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                        {item.icon}
                      </span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-1 text-xs font-black text-ink group-hover:text-brand">
                          {item.title}
                          <ArrowLeft className="h-3 w-3 transition group-hover:-translate-x-0.5" />
                        </span>
                        <span className="mt-1 block text-[11px] leading-6 text-slate-500">{item.text}</span>
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            </div>
          </aside>
        </div>

        {related.length > 0 && (
          <section className="mt-12">
            <SectionHeading
              eyebrow="بیشتر بخوانید"
              title="مقالات مرتبط"
              subtitle="مطالب پیشنهادی تحریریه ایران ملک در همین موضوع یا موضوعات نزدیک."
              action={
                <Link href="/blog" className="btn-secondary">
                  مشاهده همه مقالات
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              }
            />
            <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <BlogCard key={item.id} post={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
