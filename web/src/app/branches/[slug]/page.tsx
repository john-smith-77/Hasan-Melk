import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  Clock,
  FileBadge2,
  Landmark,
  MapPin,
  Phone,
  ShieldCheck,
  Store,
} from "lucide-react";

import { AgencyLogo } from "@/components/agencies/agency-card";
import { ListingCard } from "@/components/listing-card";
import { PaginationLinks } from "@/components/pagination";
import { EmptyState } from "@/components/ui";
import { serverApiOrNull } from "@/lib/api";
import { formatDateFa, formatNumber } from "@/lib/format";
import type { BranchPublic, Listing, Paginated } from "@/lib/types";

export const dynamic = "force-dynamic";

const getBranch = cache(async (slug: string) => {
  return serverApiOrNull<BranchPublic>(`/branches/${encodeURIComponent(slug)}/`);
});

const getBranches = cache(async () => {
  return (await serverApiOrNull<BranchPublic[]>("/branches/")) || [];
});

const EMPTY_PAGE: Paginated<Listing> = {
  count: 0,
  page: 1,
  page_size: 12,
  total_pages: 0,
  next: null,
  previous: null,
  results: [],
};

function siteOrigin() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const branch = await getBranch(decodeURIComponent(slug));
  if (!branch) {
    return { title: "شعبه یافت نشد", robots: { index: false, follow: false } };
  }
  return {
    title: `${branch.name} | شعبه رسمی ایران ملک در ${branch.city_name}`,
    description:
      branch.bio ||
      `معرفی ${branch.name}؛ نشانی، ساعات کاری، خدمات و آگهی‌های مستقیم خرید، فروش، رهن و اجاره ملک.`,
    alternates: { canonical: `/branches/${branch.slug}` },
    openGraph: {
      type: "website",
      title: `${branch.name} | ایران ملک`,
      description: branch.bio || `شعبه رسمی ایران ملک در ${branch.city_name}`,
      url: `/branches/${branch.slug}`,
    },
  };
}

export default async function BranchDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const { page: pageParam } = await searchParams;
  const branch = await getBranch(decodeURIComponent(slug));
  if (!branch) notFound();

  const rawPage = Number(pageParam);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const [listingsResult, branches] = await Promise.all([
    serverApiOrNull<Paginated<Listing>>(
      `/listings/?agency=${encodeURIComponent(branch.slug)}&page_size=12&ordering=newest${page > 1 ? `&page=${page}` : ""}`,
    ),
    getBranches(),
  ]);
  const data = listingsResult || { ...EMPTY_PAGE, page };
  const otherBranches = branches.filter((item) => item.id !== branch.id);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    name: branch.name,
    description: branch.bio,
    telephone: branch.phone,
    address: {
      "@type": "PostalAddress",
      streetAddress: branch.address,
      addressLocality: branch.city_name,
      addressCountry: "IR",
    },
    openingHours: branch.working_hours || undefined,
    areaServed: branch.city_name,
    url: `${siteOrigin()}/branches/${branch.slug}`,
    parentOrganization: {
      "@type": "Organization",
      name: "ایران ملک",
      url: siteOrigin(),
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <section className="relative overflow-hidden border-b border-slate-200/70 bg-ink text-white">
        <div className="grid-pattern pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-brand/30 blur-3xl" />
        <div className="container-page relative py-8 lg:py-11">
          <nav className="flex items-center gap-1.5 text-xs text-white/55" aria-label="مسیر صفحه">
            <Link href="/" className="transition hover:text-white">
              خانه
            </Link>
            <span>‹</span>
            <Link href="/branches" className="transition hover:text-white">
              شعب حضوری
            </Link>
            <span>‹</span>
            <span className="font-medium text-white/85">{branch.name}</span>
          </nav>

          <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4 sm:gap-5">
              <div className="rounded-3xl bg-white/10 p-1 ring-1 ring-white/15">
                <AgencyLogo agency={branch} size="lg" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{branch.name}</h1>
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand/20 px-3 py-1 text-xs font-bold text-rose-200 ring-1 ring-rose-300/30">
                    <BadgeCheck className="h-4 w-4" />
                    شعبه رسمی ایران ملک
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/70">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-rose-300" />
                    {branch.city_name}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="h-4 w-4 text-rose-300" />
                    {formatNumber(branch.active_listings_count)} آگهی مستقیم فعال
                  </span>
                  {branch.working_hours && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-white/60">
                      <Clock className="h-4 w-4" />
                      {branch.working_hours}
                    </span>
                  )}
                  {branch.verified_at && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-white/55">
                      <CalendarDays className="h-4 w-4" />
                      فعال از {formatDateFa(branch.verified_at)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <a
                href={`tel:${branch.phone}`}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-ink transition hover:bg-rose-50"
                dir="ltr"
              >
                <Phone className="h-4 w-4 text-brand" />
                {branch.phone}
              </a>
              <Link
                href={`/search?agency=${encodeURIComponent(branch.slug)}`}
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
              >
                <Store className="h-4 w-4" />
                مشاهده آگهی‌ها در جستجو
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page py-8 lg:py-12">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="text-xl font-black text-ink">آگهی‌های مستقیم این شعبه</h2>
                <p className="mt-1.5 text-sm text-slate-500">
                  {formatNumber(data.count)} آگهی تأییدشده و فعال از شعبه رسمی ایران ملک
                </p>
              </div>
              <Link href="/branches" className="text-sm font-bold text-brand hover:underline">
                مشاهده سایر شعب
              </Link>
            </div>

            {data.results.length === 0 ? (
              <EmptyState
                icon={<Landmark className="h-6 w-6" />}
                title="در حال حاضر آگهی فعالی از این شعبه منتشر نشده است"
                description="آگهی‌های جدید این شعبه پس از تأیید در این بخش نمایش داده می‌شوند. برای پیگیری مستقیم با شعبه تماس بگیرید یا سایر آگهی‌های سراسر ایران را جستجو کنید."
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    <a href={`tel:${branch.phone}`} className="btn-primary" dir="ltr">
                      <Phone className="h-4 w-4" />
                      {branch.phone}
                    </a>
                    <Link href="/search" className="btn-secondary">
                      جستجوی آگهی‌ها
                    </Link>
                  </div>
                }
              />
            ) : (
              <>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {data.results.map((listing) => (
                    <ListingCard key={listing.id} listing={listing} />
                  ))}
                </div>
                <div className="mt-8">
                  <PaginationLinks
                    page={data.page}
                    totalPages={data.total_pages}
                    basePath={`/branches/${encodeURIComponent(branch.slug)}`}
                  />
                </div>
              </>
            )}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-[92px]">
            <div className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)]">
              <h3 className="text-sm font-black text-ink">درباره این شعبه</h3>
              <p className="mt-3 text-sm leading-8 text-slate-600">
                {branch.bio || "شعبه رسمی ایران ملک برای خرید، فروش، رهن و اجاره ملک در سراسر ایران."}
              </p>
              <dl className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                    <FileBadge2 className="h-3.5 w-3.5" />
                    کد رسمی شعبه
                  </dt>
                  <dd className="font-bold text-ink" dir="ltr">
                    {branch.license_number}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5" />
                    نشانی شعبه
                  </dt>
                  <dd className="text-left text-xs leading-6 text-slate-700">
                    {branch.address || branch.city_name}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    ساعات کاری
                  </dt>
                  <dd className="text-left text-xs leading-6 text-slate-700">
                    {branch.working_hours || "در ساعات کاری با شعبه تماس بگیرید"}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Phone className="h-3.5 w-3.5" />
                    تلفن شعبه
                  </dt>
                  <dd className="font-bold text-ink" dir="ltr">
                    {branch.phone}
                  </dd>
                </div>
              </dl>
            </div>

            {branch.services.length > 0 && (
              <div className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)]">
                <h3 className="text-sm font-black text-ink">خدمات مستقیم این شعبه</h3>
                <ul className="mt-3 space-y-2.5">
                  {branch.services.map((service) => (
                    <li key={service} className="flex items-start gap-2 text-xs leading-6 text-slate-600">
                      <ShieldCheck className="mt-1 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      {service}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {otherBranches.length > 0 && (
              <div className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)]">
                <h3 className="text-sm font-black text-ink">سایر شعب حضوری</h3>
                <ul className="mt-3 space-y-2.5">
                  {otherBranches.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={`/branches/${encodeURIComponent(item.slug)}`}
                        className="flex items-start justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2.5 transition hover:border-brand/30 hover:bg-brand-soft/40"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-bold text-ink">{item.name}</span>
                          <span className="mt-0.5 block truncate text-[11px] text-slate-500">
                            {item.address || item.city_name}
                          </span>
                        </span>
                        <span className="shrink-0 text-[11px] font-bold text-brand">
                          {formatNumber(item.active_listings_count)} آگهی
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50 p-5">
              <p className="flex items-center gap-2 text-sm font-black text-emerald-900">
                <BadgeCheck className="h-4 w-4" />
                معامله مستقیم با ایران ملک
              </p>
              <p className="mt-2.5 text-xs leading-7 text-emerald-900/75">
                آگهی‌های این شعبه متعلق به خود ایران ملک است و خرید، فروش، رهن و اجاره آن‌ها مستقیماً از طریق دفتر
                مرکزی و شعب رسمی انجام می‌شود. برای هماهنگی بازدید یا مشاوره با شماره شعبه تماس بگیرید.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-cream p-5 text-sm">
              <p className="font-black text-ink">آژانس‌های همکار ایران ملک</p>
              <p className="mt-2 text-xs leading-7 text-slate-600">
                در کنار شعب رسمی، آژانس‌های املاک دارای پروانه تأییدشده نیز آگهی‌های خود را در ایران ملک منتشر می‌کنند.
              </p>
              <Link href="/agencies" className="btn-dark mt-4 w-full">
                مشاهده آژانس‌های همکار
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
