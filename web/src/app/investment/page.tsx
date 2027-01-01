import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, BadgePercent, MapPin, ShieldCheck, Tag, TrendingUp } from "lucide-react";

import { ListingCard } from "@/components/listing-card";
import { PageHero } from "@/components/page-hero";
import { PaginationLinks } from "@/components/pagination";
import { EmptyState } from "@/components/ui";
import { serverApiOrNull } from "@/lib/api";
import {
  DEAL_TYPES,
  INVESTMENT_TAG_LABEL,
  INVESTMENT_TAG_OPTIONS,
  ORDERING_OPTIONS,
  type InvestmentTag,
} from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import { groupCitiesByProvince } from "@/lib/locations";
import type {
  DealType,
  InvestmentOverview,
  Listing,
  LocationsResponse,
  Paginated,
} from "@/lib/types";
import { buildQuery, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 12;

const EMPTY_PAGE: Paginated<Listing> = {
  count: 0,
  page: 1,
  page_size: PAGE_SIZE,
  total_pages: 0,
  next: null,
  previous: null,
  results: [],
};

export const metadata: Metadata = {
  title: "فرصت‌های سرمایه‌گذاری ملک | ایران ملک",
  description:
    "آگهی‌های دارای قیمت مناسب یا پتانسیل رشد قیمت در آینده؛ فرصت‌های منتخب سرمایه‌گذاری خرید، فروش و اجاره ملک در سراسر ایران با تحلیل کارشناسی ایران ملک.",
  alternates: { canonical: "/investment" },
  openGraph: {
    type: "website",
    title: "فرصت‌های سرمایه‌گذاری ملک | ایران ملک",
    description:
      "ملک‌هایی با قیمت مناسب یا پتانسیل رشد قیمت در آینده، منتخب کارشناسان ایران ملک در سراسر ایران.",
    url: "/investment",
  },
};

function paramString(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] || "";
  return value || "";
}

function tagHref(tag: "" | InvestmentTag, rest: Record<string, string>) {
  const query = buildQuery({ ...rest, investment_tag: tag || null, page: null });
  return query ? `/investment?${query}` : "/investment";
}

export default async function InvestmentPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const rawTag = paramString(params.investment_tag);
  const tag: "" | InvestmentTag = rawTag === "price" || rawTag === "growth" ? rawTag : "";
  const rawDeal = paramString(params.deal_type);
  const dealType: DealType | "" =
    rawDeal === "sale" || rawDeal === "rent" || rawDeal === "full_mortgage" ? rawDeal : "";
  const city = paramString(params.city);
  const rawOrdering = paramString(params.ordering);
  const ordering = ORDERING_OPTIONS.some((item) => item.value === rawOrdering) ? rawOrdering : "newest";
  const rawPage = Number(paramString(params.page));
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const listingsQuery = buildQuery({
    investment: "true",
    investment_tag: tag || null,
    deal_type: dealType || null,
    city: city || null,
    ordering,
    page_size: PAGE_SIZE,
    page: page > 1 ? page : null,
  });

  const [overviewResult, listingsResult, locationsResult] = await Promise.all([
    serverApiOrNull<InvestmentOverview>("/investment/"),
    serverApiOrNull<Paginated<Listing>>(`/listings/?${listingsQuery}`),
    serverApiOrNull<LocationsResponse>("/locations/"),
  ]);

  const data = listingsResult || { ...EMPTY_PAGE, page };
  const overview: InvestmentOverview = overviewResult || {
    total: data.count,
    price_good: 0,
    growth: 0,
    cities_count: 0,
  };
  const cities = locationsResult?.cities || [];
  const provinceGroups = groupCitiesByProvince(cities);
  const activeCity = cities.find((item) => item.slug === city);

  const stats = [
    { label: "فرصت سرمایه‌گذاری فعال", value: overview.total },
    { label: "قیمت مناسب", value: overview.price_good },
    { label: "پتانسیل رشد قیمت", value: overview.growth },
    { label: "شهر دارای فرصت", value: overview.cities_count },
  ];

  const criteria = [
    {
      icon: <Tag className="h-5 w-5" />,
      title: "قیمت مناسب",
      description:
        "قیمت آگهی نسبت به میانگین منطقه و ملک‌های مشابه پایین‌تر ارزیابی شده است؛ یعنی نقطه ورود ارزان‌تری برای خرید دارید.",
    },
    {
      icon: <TrendingUp className="h-5 w-5" />,
      title: "پتانسیل رشد قیمت",
      description:
        "محله در حال توسعه است، تقاضای خرید و اجاره بالاست یا ساخت‌وساز و پروژه‌های شهری در منطقه در جریان است؛ بنابراین انتظار می‌رود قیمت ملک در آینده رشد کند.",
    },
    {
      icon: <BadgePercent className="h-5 w-5" />,
      title: "بازدهی از اجاره",
      description:
        "نوساز بودن، موقعیت مرکزی و آماده اجاره بودن ملک باعث می‌شود علاوه بر رشد قیمت، درآمد اجاره هم داشته باشید.",
    },
  ];

  const paginationParams = {
    investment_tag: tag || null,
    deal_type: dealType || null,
    city: city || null,
    ordering,
  };

  return (
    <>
      <PageHero
        eyebrow="سرمایه‌گذاری ملک"
        title="فرصت‌های سرمایه‌گذاری ایران ملک"
        description="ملک‌هایی که تیم کارشناسی ایران ملک آن‌ها را به دلیل قیمت مناسب نسبت به منطقه یا پتانسیل رشد قیمت در آینده، برای سرمایه‌گذاری انتخاب کرده است. روی هر آگهی می‌توانید تحلیل کوتاه کارشناسی آن را ببینید."
        breadcrumb={[{ label: "سرمایه‌گذاری" }]}
      >
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-line bg-white/85 px-4 py-3.5 shadow-[0_12px_30px_-24px_rgba(16,28,44,0.35)] backdrop-blur"
            >
              <p className="text-xl font-black text-ink sm:text-2xl">{formatNumber(item.value)}</p>
              <p className="mt-1 text-xs font-medium text-slate-500">{item.label}</p>
            </div>
          ))}
        </div>
      </PageHero>

      <div className="container-page py-8 lg:py-10">
        {/* معیار انتخاب */}
        <div className="grid gap-4 md:grid-cols-3">
          {criteria.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-28px_rgba(16,28,44,0.4)]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600/10 text-emerald-700 ring-1 ring-emerald-200/70">
                {item.icon}
              </span>
              <h2 className="mt-3 text-sm font-black text-ink">{item.title}</h2>
              <p className="mt-1.5 text-xs leading-6 text-slate-500">{item.description}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-6 text-amber-900 ring-1 ring-amber-200/70">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          برچسب‌های «قیمت مناسب» و «پتانسیل رشد قیمت» توسط کارشناسان ایران ملک و فقط برای آگهی‌های بررسی‌شده تعیین می‌شوند و تضمین سود یا
          رشد قطعی قیمت نیستند؛ پیش از معامله بازدید حضوری و بررسی قیمت منطقه را انجام دهید.
        </p>

        {/* تب دسته‌ها */}
        <div className="scrollbar-hide mt-8 flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="دسته فرصت‌های سرمایه‌گذاری">
          {INVESTMENT_TAG_OPTIONS.map((option) => {
            const active = tag === option.value;
            return (
              <Link
                key={option.value || "all"}
                href={tagHref(option.value, {
                  deal_type: dealType,
                  city,
                  ordering,
                })}
                role="tab"
                aria-selected={active}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-bold transition",
                  active
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700",
                )}
              >
                {option.value === "price" && <Tag className="h-4 w-4" />}
                {option.value === "growth" && <TrendingUp className="h-4 w-4" />}
                {option.label}
              </Link>
            );
          })}
        </div>

        {/* فیلترها */}
        <form
          method="get"
          action="/investment"
          className="mt-4 grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-[0_14px_36px_-28px_rgba(16,28,44,0.4)] sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto]"
        >
          <input type="hidden" name="investment_tag" value={tag} />
          <label className="block">
            <span className="label-base">شهر</span>
            <select name="city" defaultValue={city} className="input-base mt-1.5">
              <option value="">همه شهرها</option>
              {provinceGroups.map((group) => (
                <optgroup key={group.province} label={group.province}>
                  {group.cities.map((item) => (
                    <option key={item.id} value={item.slug}>
                      {item.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="label-base">نوع معامله</span>
            <select name="deal_type" defaultValue={dealType} className="input-base mt-1.5">
              <option value="">همه نوع معامله‌ها</option>
              {DEAL_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="label-base">مرتب‌سازی</span>
            <select name="ordering" defaultValue={ordering} className="input-base mt-1.5">
              {ORDERING_OPTIONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end gap-2">
            <button type="submit" className="btn-primary flex-1 !py-2.5 lg:flex-none">
              اعمال فیلتر
            </button>
            <Link href="/investment" className="btn-secondary !py-2.5">
              حذف فیلترها
            </Link>
          </div>
        </form>

        {/* نتایج */}
        <div className="mt-6 flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <p>
            <span className="font-black text-ink">{formatNumber(data.count)}</span> فرصت سرمایه‌گذاری
            {tag ? (
              <>
                {" "}
                با برچسب «<span className="font-bold text-emerald-700">{INVESTMENT_TAG_LABEL[tag]}</span>»
              </>
            ) : (
              ""
            )}
            {activeCity ? (
              <>
                {" "}
                در شهر <span className="font-bold text-ink">{activeCity.name}</span>
              </>
            ) : (
              ""
            )}
          </p>
          {city && !activeCity && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500">
              <MapPin className="h-3 w-3" />
              {city}
            </span>
          )}
        </div>

        {data.results.length === 0 ? (
          <EmptyState
            className="mt-6"
            icon={<TrendingUp className="h-6 w-6" />}
            title="فرصتی با این فیلترها پیدا نشد"
            description="فیلترها را تغییر دهید یا همه فرصت‌های سرمایه‌گذاری را ببینید. آگهی‌های جدید منتخب کارشناسان به‌صورت مداوم به این صفحه اضافه می‌شوند."
            action={
              <Link href="/investment" className="btn-primary">
                مشاهده همه فرصت‌ها
              </Link>
            }
          />
        ) : (
          <>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {data.results.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
            <PaginationLinks
              className="mt-8"
              page={data.page}
              totalPages={data.total_pages}
              basePath="/investment"
              params={paginationParams}
            />
          </>
        )}

        {/* CTA */}
        <section className="relative mt-12 overflow-hidden rounded-3xl bg-ink p-6 text-white sm:p-8">
          <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-emerald-500/25 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-xl font-black sm:text-2xl">ملکتان را برای سرمایه‌گذاران برجسته کنید</h2>
              <p className="mt-2 text-sm leading-7 text-white/70">
                اگر ملک مناسبی برای فروش یا اجاره دارید، آگهی خود را ثبت کنید؛ پس از بررسی کارشناسان ایران ملک، در صورت
                برخورداری از قیمت مناسب یا پتانسیل رشد، در تب سرمایه‌گذاری هم نمایش داده می‌شود.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <Link
                href="/dashboard/listings/new"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-500"
              >
                ثبت آگهی ملک
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <Link
                href="/branches"
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-bold text-white ring-1 ring-white/20 transition hover:bg-white/15"
              >
                مشاوره در شعب ایران ملک
              </Link>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
