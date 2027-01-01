import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  FileBadge2,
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
import type { AgencyPublic, Listing, Paginated } from "@/lib/types";

export const dynamic = "force-dynamic";

const getAgency = cache(async (slug: string) => {
  return serverApiOrNull<AgencyPublic>(`/agencies/${encodeURIComponent(slug)}/`);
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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const agency = await getAgency(decodeURIComponent(slug));
  if (!agency) {
    return { title: "آژانس یافت نشد", robots: { index: false, follow: false } };
  }
  return {
    title: `${agency.name} | آژانس املاک در ${agency.city_name}`,
    description: agency.bio || `پروفایل ${agency.name} در ایران ملک؛ مشاهده آگهی‌های فعال و اطلاعات تماس آژانس دارای پروانه.`,
    alternates: { canonical: `/agencies/${agency.slug}` },
  };
}

export default async function AgencyDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const { page: pageParam } = await searchParams;
  const agency = await getAgency(decodeURIComponent(slug));
  if (!agency) notFound();

  const rawPage = Number(pageParam);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const listingsResult = await serverApiOrNull<Paginated<Listing>>(
    `/listings/?agency=${encodeURIComponent(agency.slug)}&page_size=12&ordering=newest${page > 1 ? `&page=${page}` : ""}`,
  );
  const data = listingsResult || { ...EMPTY_PAGE, page };

  return (
    <>
      <section className="relative overflow-hidden border-b border-slate-200/70 bg-ink text-white">
        <div className="grid-pattern pointer-events-none absolute inset-0 opacity-60" />
        <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-brand/30 blur-3xl" />
        <div className="container-page relative py-8 lg:py-11">
          <nav className="flex items-center gap-1.5 text-xs text-white/55" aria-label="مسیر صفحه">
            <Link href="/" className="transition hover:text-white">
              خانه
            </Link>
            <span>‹</span>
            <Link href="/agencies" className="transition hover:text-white">
              آژانس‌های املاک
            </Link>
            <span>‹</span>
            <span className="font-medium text-white/85">{agency.name}</span>
          </nav>

          <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4 sm:gap-5">
              <div className="rounded-3xl bg-white/10 p-1 ring-1 ring-white/15">
                <AgencyLogo agency={agency} size="lg" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-black tracking-tight sm:text-3xl">{agency.name}</h1>
                  {agency.is_verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-bold text-emerald-300 ring-1 ring-emerald-300/30">
                      <BadgeCheck className="h-4 w-4" />
                      آژانس دارای پروانه
                    </span>
                  )}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/70">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin className="h-4 w-4 text-rose-300" />
                    {agency.city_name}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="h-4 w-4 text-rose-300" />
                    {formatNumber(agency.active_listings_count)} آگهی فعال
                  </span>
                  {agency.verified_at && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-white/55">
                      <CalendarDays className="h-4 w-4" />
                      عضو از {formatDateFa(agency.created_at)}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <a
                href={`tel:${agency.phone}`}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-ink transition hover:bg-rose-50"
                dir="ltr"
              >
                <Phone className="h-4 w-4 text-brand" />
                {agency.phone}
              </a>
              <Link
                href={`/search?agency=${encodeURIComponent(agency.slug)}`}
                className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark"
              >
                <Store className="h-4 w-4" />
                مشاهده همه آگهی‌ها در جستجو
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
                <h2 className="text-xl font-black text-ink">آگهی‌های فعال آژانس</h2>
                <p className="mt-1.5 text-sm text-slate-500">
                  {formatNumber(data.count)} آگهی تأییدشده و فعال در ایران ملک
                </p>
              </div>
            </div>

            {data.results.length === 0 ? (
              <EmptyState
                icon={<Store className="h-6 w-6" />}
                title="در حال حاضر آگهی فعالی از این آژانس وجود ندارد"
                description="آگهی‌های جدید این آژانس پس از تأیید در این بخش نمایش داده می‌شوند. می‌توانید سایر آگهی‌های سراسر ایران را جستجو کنید."
                action={
                  <Link href="/search" className="btn-primary">
                    جستجوی آگهی‌ها
                  </Link>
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
                    basePath={`/agencies/${encodeURIComponent(agency.slug)}`}
                  />
                </div>
              </>
            )}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-[92px]">
            <div className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)]">
              <h3 className="text-sm font-black text-ink">درباره آژانس</h3>
              <p className="mt-3 text-sm leading-8 text-slate-600">
                {agency.bio || "این آژانس اطلاعات تکمیلی ثبت نکرده است."}
              </p>
              <dl className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                    <FileBadge2 className="h-3.5 w-3.5" />
                    شماره پروانه کسب
                  </dt>
                  <dd className="font-bold text-ink" dir="ltr">
                    {agency.license_number}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5" />
                    نشانی دفتر
                  </dt>
                  <dd className="text-left text-xs leading-6 text-slate-700">{agency.address || agency.city_name}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Phone className="h-3.5 w-3.5" />
                    تلفن تماس
                  </dt>
                  <dd className="font-bold text-ink" dir="ltr">
                    {agency.phone}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-2xl border border-emerald-200/70 bg-emerald-50 p-5">
              <p className="flex items-center gap-2 text-sm font-black text-emerald-900">
                <ShieldCheck className="h-4 w-4" />
                چرا نشان پروانه مهم است؟
              </p>
              <p className="mt-2.5 text-xs leading-7 text-emerald-900/75">
                آژانس‌های دارای پروانه، مجوز رسمی فعالیت مشاور املاک دارند و پروانه کسب آن‌ها توسط تیم بررسی
                ایران ملک کنترل شده است. آگهی‌های این آژانس‌ها با نشان اعتبار منتشر می‌شوند.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-cream p-5 text-sm">
              <p className="font-black text-ink">آژانس املاک دارید؟</p>
              <p className="mt-2 text-xs leading-7 text-slate-600">
                پروانه کسب خود را ثبت کنید تا پس از تأیید، پروفایل اختصاصی آژانس شما در ایران ملک نمایش داده شود.
              </p>
              <Link href="/dashboard/agency" className="btn-dark mt-4 w-full">
                ثبت و تأیید آژانس
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
