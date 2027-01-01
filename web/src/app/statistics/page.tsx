import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  BarChart3,
  Building2,
  Clock,
  Headset,
  Home as HomeIcon,
  Info,
  Layers,
  MapPin,
  Search,
  ShieldCheck,
  Store,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { PageHero } from "@/components/page-hero";
import { BarRow, PriceBandList, TrendChart, formatPricePerSqm } from "@/components/statistics/statistics-charts";
import { StatisticsFilters } from "@/components/statistics/statistics-filters";
import { EmptyState, SectionHeading, StatTile } from "@/components/ui";
import { serverApiOrNull } from "@/lib/api";
import { DEAL_TYPES, PROPERTY_TYPES } from "@/lib/constants";
import { formatDateTimeFa, formatNumber, formatToman } from "@/lib/format";
import type { DealType, MarketStatistics, PropertyType } from "@/lib/types";
import { buildQuery, cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "آمار بازار مسکن ایران",
  description:
    "آمار شفاف و زنده بازار مسکن ایران؛ تعداد آگهی‌های فعال، میانگین قیمت هر متر فروش، میانگین ودیعه و اجاره، ترکیب نوع معامله و ملک، رتبه‌بندی استان‌ها و شهرها، پراکندگی قیمت و روند انتشار آگهی‌ها در ۱۲ ماه گذشته.",
  alternates: { canonical: "/statistics" },
  openGraph: {
    type: "website",
    title: "آمار بازار مسکن ایران | ایران ملک",
    description:
      "نبض بازار مسکن ایران به تفکیک استان، شهر، نوع معامله و نوع ملک؛ محاسبه‌شده از آگهی‌های فعال و تأییدشده ایران ملک.",
    url: "/statistics",
  },
};

const PROPERTY_TONES: Record<string, "brand" | "emerald" | "sky" | "amber" | "violet" | "slate"> = {
  apartment: "brand",
  house: "emerald",
  land: "amber",
  commercial: "sky",
  office: "violet",
};

const DEAL_TONES: Record<string, string> = {
  sale: "bg-brand",
  rent: "bg-sky-500",
  full_mortgage: "bg-violet-500",
};

const BAR_TONE_LIST = ["brand", "sky", "emerald", "amber", "violet", "slate"] as const;

function paramString(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] || "";
  return value || "";
}

function statsHref(filters: {
  deal_type?: string;
  property_type?: string;
  province?: string;
  city?: string;
}) {
  const query = buildQuery({
    deal_type: filters.deal_type || null,
    property_type: filters.property_type || null,
    province: filters.province || null,
    city: filters.city || null,
  });
  return query ? `/statistics?${query}` : "/statistics";
}

export default async function StatisticsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const rawDeal = paramString(params.deal_type);
  const dealType = DEAL_TYPES.some((item) => item.value === rawDeal) ? (rawDeal as DealType) : "";
  const rawProperty = paramString(params.property_type);
  const propertyType = PROPERTY_TYPES.some((item) => item.value === rawProperty)
    ? (rawProperty as PropertyType)
    : "";
  const province = paramString(params.province);
  const city = paramString(params.city);

  const query = buildQuery({
    deal_type: dealType || null,
    property_type: propertyType || null,
    province: province || null,
    city: city || null,
  });
  const stats = await serverApiOrNull<MarketStatistics>(`/statistics/${query ? `?${query}` : ""}`);

  if (!stats) {
    return (
      <>
        <PageHero
          breadcrumb={[{ label: "آمار بازار" }]}
          eyebrow="آمار بازار مسکن"
          title="آمار شفاف بازار مسکن ایران"
          description="داده‌های آماری از آگهی‌های فعال ایران ملک؛ در حال حاضر دریافت اطلاعات آماری ممکن نشد."
        />
        <div className="container-page py-12">
          <EmptyState
            icon={<BarChart3 className="h-6 w-6" />}
            title="دریافت آمار بازار ممکن نشد"
            description="لطفاً چند لحظه بعد دوباره تلاش کنید. اگر فیلتری انتخاب کرده‌اید، با حذف آن‌ها ممکن است آمار نمایش داده شود."
            action={
              <Link href="/statistics" className="btn-primary">
                مشاهده آمار بدون فیلتر
              </Link>
            }
          />
        </div>
      </>
    );
  }

  const { summary, options } = stats;
  const totalActivePlatform = options.deal_types.reduce((sum, item) => sum + item.count, 0);
  const dealTabs = [
    { value: "", label: "همه معامله‌ها", count: totalActivePlatform },
    ...options.deal_types.map((item) => ({
      value: item.value,
      label: item.label,
      count: item.count,
    })),
  ];

  const activeCity = options.cities.find((item) => item.slug === city);
  const activeProperty = options.property_types.find((item) => item.value === propertyType);
  const activeDeal = options.deal_types.find((item) => item.value === dealType);
  const hasActiveFilter = Boolean(dealType || propertyType || province || city);

  const activeFilterSummary = [
    activeDeal ? `نوع معامله: ${activeDeal.label}` : null,
    activeProperty ? `نوع ملک: ${activeProperty.label}` : null,
    province ? `استان: ${province}` : null,
    activeCity ? `شهر: ${activeCity.name}` : city ? `شهر: ${city}` : null,
  ].filter(Boolean) as string[];

  const searchFilterParams = {
    deal_type: dealType || null,
    property_type: propertyType || null,
  };

  const kpis = [
    {
      label: "آگهی فعال",
      value: formatNumber(summary.active_listings),
      hint: "آگهی تأییدشده و منقضی‌نشده",
      icon: <HomeIcon className="h-5 w-5" />,
      tone: "bg-brand-soft text-brand",
    },
    {
      label: "میانگین قیمت هر متر فروش",
      value: formatToman(summary.avg_sale_psm),
      hint: summary.avg_sale_price
        ? `میانگین کل قیمت فروش: ${formatToman(summary.avg_sale_price)}`
        : "برای آگهی‌های فروش دارای قیمت",
      icon: <TrendingUp className="h-5 w-5" />,
      tone: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "میانگین ودیعه",
      value: formatToman(summary.avg_deposit),
      hint: summary.avg_monthly_rent
        ? `میانگین اجاره ماهانه: ${formatToman(summary.avg_monthly_rent)}`
        : "برای آگهی‌های رهن و اجاره",
      icon: <Wallet className="h-5 w-5" />,
      tone: "bg-sky-50 text-sky-700",
    },
    {
      label: "شهرهای دارای آگهی فعال",
      value: formatNumber(summary.covered_cities),
      hint: `${formatNumber(summary.covered_provinces)} استان · ${formatNumber(summary.covered_districts)} منطقه`,
      icon: <MapPin className="h-5 w-5" />,
      tone: "bg-amber-50 text-amber-700",
    },
  ];

  const topProvinceMax = Math.max(1, ...stats.province_breakdown.map((item) => item.listing_count));
  const topTrendPoint = stats.monthly_trend.reduce(
    (best, item) => (item.count > best.count ? item : best),
    stats.monthly_trend[0] || { month: "", count: 0, sale: 0, rent: 0, full_mortgage: 0 },
  );
  const trendTotal = stats.monthly_trend.reduce((sum, item) => sum + item.count, 0);

  return (
    <>
      <PageHero
        breadcrumb={[{ label: "آمار بازار" }]}
        eyebrow="آمار بازار مسکن ایران"
        title="نبض بازار مسکن، در یک نگاه شفاف"
        description="آمار زنده از آگهی‌های فعال و تأییدشده ایران ملک در سراسر کشور؛ میانگین قیمت هر متر، ودیعه و اجاره، ترکیب نوع معامله و ملک، رتبه‌بندی استان‌ها و شهرها، پراکندگی قیمت و روند انتشار آگهی‌ها در ۱۲ ماه گذشته. با فیلترهای پایین می‌توانید آمار را برای نوع معامله، نوع ملک، استان یا شهر خاص ببینید."
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <Link href="/search" className="btn-primary">
            <Search className="h-4 w-4" />
            جستجوی ملک
          </Link>
          <Link href="/consultation" className="btn-secondary">
            <Headset className="h-4 w-4" />
            مشاوره تخصصی ملک
          </Link>
          <Link href="/investment" className="btn-secondary">
            <TrendingUp className="h-4 w-4" />
            فرصت‌های سرمایه‌گذاری
          </Link>
        </div>
        <div className="mt-5 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/85 px-3 py-1.5 shadow-sm backdrop-blur">
            <Clock className="h-3.5 w-3.5 text-brand" />
            آخرین به‌روزرسانی آگهی‌ها: {formatDateTimeFa(stats.last_updated)}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/85 px-3 py-1.5 shadow-sm backdrop-blur">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            فقط آگهی‌های تأییدشده و فعال
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/85 px-3 py-1.5 shadow-sm backdrop-blur">
            <BarChart3 className="h-3.5 w-3.5 text-sky-600" />
            محاسبه زنده از داده‌های ایران ملک
          </span>
        </div>
      </PageHero>

      <div className="container-page py-8 lg:py-10">
        {/* Filters */}
        <div className="space-y-4">
          <div className="scrollbar-hide flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="نوع معامله برای آمار">
            {dealTabs.map((tab) => {
              const active = dealType === tab.value;
              return (
                <Link
                  key={tab.value || "all"}
                  href={statsHref({
                    deal_type: tab.value,
                    property_type: propertyType,
                    province,
                    city,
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
                  {tab.label}
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-black",
                      active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500",
                    )}
                  >
                    {formatNumber(tab.count)}
                  </span>
                </Link>
              );
            })}
          </div>
          <StatisticsFilters
            filters={{ deal_type: dealType || null, property_type: propertyType || null, province: province || null, city: city || null }}
            options={options}
          />
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span>
              <span className="font-black text-ink">{formatNumber(summary.active_listings)}</span> آگهی فعال
              {hasActiveFilter ? " با فیلترهای فعلی" : " در سراسر ایران"}
            </span>
            {activeFilterSummary.map((label) => (
              <span
                key={label}
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600"
              >
                {label}
              </span>
            ))}
          </div>
        </div>

        {/* KPI cards */}
        <section className="mt-8">
          <SectionHeading
            eyebrow="بازار در یک نگاه"
            title="شاخص‌های کلیدی بازار مسکن"
            subtitle="این شاخص‌ها از آگهی‌های فعال و منقضی‌نشده ایران ملک در محدوده فیلترهای فعلی محاسبه می‌شوند و هر بار که صفحه را باز می‌کنید به‌روز هستند."
          />
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {kpis.map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-28px_rgba(16,28,44,0.45)]"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-xs font-medium leading-6 text-slate-500 sm:text-sm">{item.label}</p>
                  <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", item.tone)}>
                    {item.icon}
                  </span>
                </div>
                <p className="mt-2 text-2xl font-black tracking-tight text-ink">{item.value}</p>
                <p className="mt-2 text-[11px] leading-5 text-slate-500">{item.hint}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatTile
              label="آژانس دارای پروانه"
              value={formatNumber(summary.verified_agencies)}
              icon={<BadgeCheck className="h-5 w-5" />}
              tone="emerald"
              hint="آژانس‌های همکار تأییدشده"
            />
            <StatTile
              label="شعبه رسمی ایران ملک"
              value={formatNumber(summary.official_branches)}
              icon={<Store className="h-5 w-5" />}
              tone="brand"
              hint="دفتر مرکزی و شعب حضوری"
            />
            <StatTile
              label="فرصت سرمایه‌گذاری"
              value={formatNumber(summary.investment_listings)}
              icon={<TrendingUp className="h-5 w-5" />}
              tone="amber"
              hint="منتخب کارشناسان"
            />
            <StatTile
              label="آگهی جدید ۳۰ روز اخیر"
              value={formatNumber(summary.added_last_30_days)}
              icon={<Clock className="h-5 w-5" />}
              tone="sky"
              hint="منتشرشده در یک ماه گذشته"
            />
            <StatTile
              label="میانگین متراژ"
              value={summary.average_area !== null ? `${formatNumber(summary.average_area)} متر` : "—"}
              icon={<HomeIcon className="h-5 w-5" />}
              tone="default"
              hint="میانگین متراژ آگهی‌های فعال"
            />
            <StatTile
              label="محله‌های زیر پوشش"
              value={formatNumber(summary.covered_neighborhoods)}
              icon={<Layers className="h-5 w-5" />}
              tone="default"
              hint={`${formatNumber(summary.covered_districts)} منطقه در ${formatNumber(summary.covered_cities)} شهر`}
            />
          </div>
        </section>

        {/* Monthly trend */}
        <section className="mt-10 rounded-3xl border border-line bg-white p-5 shadow-card sm:p-7">
          <SectionHeading
            eyebrow="روند بازار"
            title="روند انتشار آگهی‌ها در ۱۲ ماه گذشته"
            subtitle="تعداد آگهی‌های منتشرشده در هر ماه به تفکیک نوع معامله؛ آگهی‌های پیش‌نویس، در انتظار تأیید و ردشده در این نمودار محاسبه نمی‌شوند."
            action={
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="rounded-full bg-slate-100 px-3 py-1.5 font-semibold text-slate-600">
                  مجموع ۱۲ ماه: <span className="font-black text-ink">{formatNumber(trendTotal)}</span>
                </span>
                {topTrendPoint.count > 0 && (
                  <span className="rounded-full bg-brand-soft px-3 py-1.5 font-semibold text-brand">
                    اوج بازار: <span className="font-black">{formatNumber(topTrendPoint.count)}</span> آگهی
                  </span>
                )}
              </div>
            }
          />
          <div className="mt-6">
            <TrendChart points={stats.monthly_trend} />
          </div>
        </section>

        {/* Deal & property type */}
        <section className="mt-10">
          <SectionHeading
            eyebrow="ترکیب بازار"
            title="نوع معامله و نوع ملک"
            subtitle="سهم هر نوع معامله و هر نوع ملک از آگهی‌های فعال در محدوده فیلترهای فعلی؛ میانگین‌ها فقط روی آگهی‌های دارای قیمت مربوطه محاسبه می‌شوند."
          />
          <div className="mt-6 grid gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="grid gap-4 sm:grid-cols-3">
                {stats.deal_type_breakdown.map((row) => {
                  const primaryMetric =
                    row.value === "sale"
                      ? { label: "میانگین قیمت فروش", value: formatToman(row.avg_sale_price) }
                      : row.value === "rent"
                        ? { label: "میانگین ودیعه", value: formatToman(row.avg_deposit) }
                        : { label: "میانگین ودیعه", value: formatToman(row.avg_deposit) };
                  const secondaryMetric =
                    row.value === "sale"
                      ? { label: "میانگین هر متر", value: formatPricePerSqm(row.avg_sale_psm) }
                      : row.value === "rent"
                        ? { label: "میانگین اجاره ماهانه", value: formatToman(row.avg_monthly_rent) }
                        : { label: "میانگین ودیعه هر متر", value: formatPricePerSqm(row.avg_deposit_psm) };
                  return (
                    <div
                      key={row.value}
                      className="flex flex-col rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-28px_rgba(16,28,44,0.45)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-sm font-black text-ink">
                          <span className={cn("h-2.5 w-2.5 rounded-full", DEAL_TONES[row.value] || "bg-brand")} />
                          {row.label}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black text-slate-600">
                          {formatNumber(row.share)}٪
                        </span>
                      </div>
                      <p className="mt-4 text-3xl font-black tracking-tight text-ink">{formatNumber(row.count)}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">آگهی فعال</p>
                      <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={cn("h-full rounded-full", DEAL_TONES[row.value] || "bg-brand")}
                          style={{ width: `${Math.max(0, Math.min(100, row.share))}%` }}
                        />
                      </div>
                      <div className="mt-4 space-y-2 border-t border-slate-100 pt-3.5 text-[11px] leading-5 text-slate-500">
                        <p>
                          {primaryMetric.label}:{" "}
                          <span className="font-bold text-slate-700">{primaryMetric.value}</span>
                        </p>
                        <p>
                          {secondaryMetric.label}:{" "}
                          <span className="font-bold text-slate-700">{secondaryMetric.value}</span>
                        </p>
                        <p>
                          میانگین متراژ:{" "}
                          <span className="font-bold text-slate-700">
                            {row.avg_area !== null ? `${formatNumber(row.avg_area)} متر` : "—"}
                          </span>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-28px_rgba(16,28,44,0.45)] lg:col-span-5">
              <h3 className="flex items-center gap-2 text-sm font-black text-ink">
                <Building2 className="h-4 w-4 text-brand" />
                ترکیب نوع ملک
              </h3>
              <div className="mt-5 space-y-4">
                {stats.property_type_breakdown.map((row) => (
                  <BarRow
                    key={row.value}
                    label={row.label}
                    count={row.count}
                    share={row.share}
                    tone={PROPERTY_TONES[row.value] || "brand"}
                    meta={
                      <>
                        میانگین متراژ: {row.avg_area !== null ? `${formatNumber(row.avg_area)} متر` : "—"}
                        {row.avg_sale_psm ? ` · میانگین هر متر فروش: ${formatPricePerSqm(row.avg_sale_psm)}` : ""}
                      </>
                    }
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Province & city */}
        <section className="mt-10 grid gap-5 lg:grid-cols-12">
          <div className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-6 lg:col-span-5">
            <SectionHeading
              eyebrow="پوشش جغرافیایی"
              title="استان‌های پیشتاز"
              subtitle="استان‌هایی با بیشترین آگهی فعال در محدوده فیلترهای فعلی."
            />
            {stats.province_breakdown.length === 0 ? (
              <p className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-xs text-slate-500">
                با این فیلترها آگهی فعالی در هیچ استانی وجود ندارد.
              </p>
            ) : (
              <div className="mt-5 space-y-4">
                {stats.province_breakdown.slice(0, 10).map((row, index) => (
                  <BarRow
                    key={row.name}
                    label={
                      <Link
                        href={statsHref({
                          deal_type: dealType,
                          property_type: propertyType,
                          province: row.name,
                          city: "",
                        })}
                        className="transition hover:text-brand"
                      >
                        {row.name}
                      </Link>
                    }
                    count={row.listing_count}
                    share={Number(((row.listing_count / topProvinceMax) * 100).toFixed(1))}
                    tone={BAR_TONE_LIST[index % BAR_TONE_LIST.length]}
                    meta={
                      <>
                        {row.cities_count > 0 ? `${formatNumber(row.cities_count)} شهر` : ""}
                        {row.avg_sale_psm ? ` · میانگین هر متر فروش: ${formatPricePerSqm(row.avg_sale_psm)}` : ""}
                        {row.avg_deposit ? ` · میانگین ودیعه: ${formatToman(row.avg_deposit)}` : ""}
                      </>
                    }
                  />
                ))}
              </div>
            )}
            <p className="mt-4 text-[10px] leading-5 text-slate-400">
              طول نوارها نسبت به بیشترین استان نمایش داده شده و درصد کنار عدد، سهم از کل آگهی‌های فعال فیلتر فعلی است.
            </p>
          </div>

          <div className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-6 lg:col-span-7">
            <SectionHeading
              eyebrow="رتبه‌بندی شهرها"
              title="شهرهای دارای بیشترین آگهی فعال"
              subtitle="مقایسه تعداد آگهی‌ها و میانگین‌های قیمتی به تفکیک شهر؛ روی نام شهر بزنید تا آمار همان شهر را ببینید."
            />
            {stats.city_ranking.length === 0 ? (
              <p className="mt-5 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-xs text-slate-500">
                با این فیلترها آگهی فعالی در هیچ شهری وجود ندارد.
              </p>
            ) : (
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[620px] text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                      <th className="pb-2.5 font-bold">#</th>
                      <th className="pb-2.5 font-bold">شهر</th>
                      <th className="pb-2.5 font-bold">آگهی فعال</th>
                      <th className="pb-2.5 font-bold">سهم</th>
                      <th className="pb-2.5 font-bold">میانگین هر متر فروش</th>
                      <th className="pb-2.5 font-bold">میانگین ودیعه</th>
                      <th className="pb-2.5 font-bold">اجاره ماهانه</th>
                      <th className="pb-2.5 font-bold">آگهی‌ها</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {stats.city_ranking.slice(0, 12).map((row, index) => (
                      <tr key={row.slug} className="align-middle">
                        <td className="py-3 text-slate-400">{formatNumber(index + 1)}</td>
                        <td className="py-3">
                          <Link
                            href={statsHref({
                              deal_type: dealType,
                              property_type: propertyType,
                              province: row.province,
                              city: row.slug,
                            })}
                            className="font-black text-ink transition hover:text-brand"
                          >
                            {row.name}
                          </Link>
                          <p className="mt-0.5 text-[10px] text-slate-400">{row.province}</p>
                        </td>
                        <td className="py-3 font-black text-ink">{formatNumber(row.listing_count)}</td>
                        <td className="py-3 text-slate-500">{formatNumber(row.share)}٪</td>
                        <td className="py-3 text-slate-600">
                          {row.avg_sale_psm ? formatToman(row.avg_sale_psm) : "—"}
                        </td>
                        <td className="py-3 text-slate-600">
                          {row.avg_deposit ? formatToman(row.avg_deposit) : "—"}
                        </td>
                        <td className="py-3 text-slate-600">
                          {row.avg_monthly_rent ? formatToman(row.avg_monthly_rent) : "—"}
                        </td>
                        <td className="py-3">
                          <Link
                            href={`/search?${buildQuery({
                              ...searchFilterParams,
                              city: row.slug,
                            })}`}
                            className="inline-flex items-center gap-1 font-bold text-brand hover:underline"
                          >
                            مشاهده
                            <ArrowLeft className="h-3 w-3" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* District ranking */}
        {stats.district_ranking.length > 0 && (
          <section className="mt-10">
            <SectionHeading
              eyebrow="مناطق پرمتقاضی"
              title="مناطق دارای بیشترین آگهی فعال"
              subtitle="مناطقی که در محدوده فیلترهای فعلی بیشترین آگهی فعال را دارند؛ برای دیدن آگهی‌ها روی هر منطقه کلیک کنید."
            />
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {stats.district_ranking.slice(0, 8).map((row) => (
                <Link
                  key={row.id}
                  href={`/search?${buildQuery({
                    ...searchFilterParams,
                    city: row.city_slug,
                    district: row.slug,
                  })}`}
                  className="group rounded-2xl border border-line bg-white p-4 shadow-[0_12px_34px_-30px_rgba(16,28,44,0.45)] transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-card"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-black text-ink transition group-hover:text-brand">{row.label}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">{row.city_name}</p>
                    </div>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                      <MapPin className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 text-2xl font-black text-ink">{formatNumber(row.listing_count)}</p>
                  <p className="text-[11px] text-slate-500">آگهی فعال</p>
                  <div className="mt-3 space-y-1 border-t border-slate-100 pt-2.5 text-[11px] leading-5 text-slate-500">
                    <p>
                      سهم از بازار: <span className="font-bold text-slate-700">{formatNumber(row.share)}٪</span>
                    </p>
                    {row.avg_sale_psm && (
                      <p>
                        میانگین هر متر فروش:{" "}
                        <span className="font-bold text-slate-700">{formatToman(row.avg_sale_psm)}</span>
                      </p>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Price distribution */}
        <section className="mt-10 grid gap-5 lg:grid-cols-2">
          <div className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-6">
            <SectionHeading
              eyebrow="پراکندگی قیمت"
              title="بازه‌های قیمت فروش"
              subtitle={`میانگین‌گیری و دسته‌بندی بر اساس قیمت کل آگهی‌های فروش دارای قیمت (${formatNumber(stats.price_distribution.sale_price.total)} آگهی).`}
            />
            <div className="mt-5">
              <PriceBandList
                bands={stats.price_distribution.sale_price.bands}
                total={stats.price_distribution.sale_price.total}
                tone="brand"
                emptyText="در محدوده فیلترهای فعلی آگهی فروش دارای قیمت ثبت نشده است."
              />
            </div>
          </div>
          <div className="rounded-3xl border border-line bg-white p-5 shadow-card sm:p-6">
            <SectionHeading
              eyebrow="پراکندگی قیمت"
              title="بازه‌های ودیعه / رهن"
              subtitle={`دسته‌بندی بر اساس مبلغ ودیعه آگهی‌های رهن و اجاره و رهن کامل دارای قیمت (${formatNumber(stats.price_distribution.deposit.total)} آگهی).`}
            />
            <div className="mt-5">
              <PriceBandList
                bands={stats.price_distribution.deposit.bands}
                total={stats.price_distribution.deposit.total}
                tone="sky"
                emptyText="در محدوده فیلترهای فعلی آگهی رهن یا اجاره دارای ودیعه ثبت نشده است."
              />
            </div>
          </div>
        </section>

        {/* Methodology */}
        <section className="mt-10 rounded-3xl border border-line bg-cream/70 p-5 sm:p-7">
          <SectionHeading
            eyebrow="روش‌شناسی"
            title="این آمار چطور محاسبه می‌شود؟"
            subtitle="شفافیت در روش محاسبه به شما کمک می‌کند اعداد را درست تفسیر کنید."
          />
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {[
              {
                icon: <ShieldCheck className="h-5 w-5" />,
                title: "فقط آگهی‌های فعال",
                text: "شاخص‌ها از آگهی‌های تأییدشده، فعال و منقضی‌نشده محاسبه می‌شوند. آگهی‌های پیش‌نویس، در انتظار تأیید، ردشده و منقضی‌شده در آمار اصلی بازار لحاظ نمی‌شوند.",
              },
              {
                icon: <BarChart3 className="h-5 w-5" />,
                title: "میانگین ساده",
                text: "میانگین قیمت، ودیعه، اجاره ماهانه و متراژ برابر میانگین حسابی آگهی‌های دارای مقدار است؛ آگهی‌های بدون قیمت یا مقدار در محاسبه میانگین مربوطه کنار گذاشته می‌شوند.",
              },
              {
                icon: <Clock className="h-5 w-5" />,
                title: "به‌روزرسانی زنده",
                text: "آمار به‌صورت لحظه‌ای از پایگاه داده ایران ملک خوانده می‌شود. نمودار روند ۱۲ ماه، آگهی‌های منتشرشده در هر ماه را نشان می‌دهد و شامل آگهی‌های بسته‌شده یا منقضی‌شده نیز هست.",
              },
              {
                icon: <Info className="h-5 w-5" />,
                title: "راهنمای تصمیم، نه شاخص رسمی",
                text: "این اعداد میانگین آگهی‌های ثبت‌شده در ایران ملک هستند و جایگزین ارزیابی کارشناسی یا شاخص‌های رسمی بازار مسکن نمی‌شوند. پیش از معامله، قیمت منطقه و وضعیت ملک را بررسی کنید.",
              },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-line bg-white p-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  {item.icon}
                </span>
                <h3 className="mt-3 text-sm font-black text-ink">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-6 text-slate-600">{item.text}</p>
              </div>
            ))}
          </div>
          <p className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] leading-6 text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            تعداد آگهی‌ها و میانگین‌ها به‌صورت خودکار از داده‌های ایران ملک محاسبه می‌شود و ممکن است با تغییر آگهی‌ها در
            همان لحظه تغییر کند. برای تحلیل تخصصی قیمت ملک خود می‌توانید درخواست مشاوره ثبت کنید.
          </p>
        </section>

        {/* CTA */}
        <section className="mt-10 overflow-hidden rounded-3xl bg-gradient-to-l from-ink via-slate-900 to-brand p-6 text-white sm:p-8 lg:p-10">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold ring-1 ring-white/20">
                <Search className="h-3.5 w-3.5" />
                از آمار تا انتخاب ملک
              </span>
              <h2 className="mt-4 text-2xl font-black leading-[1.5] sm:text-3xl">
                با نگاه به آمار، هوشمندانه‌تر جستجو کنید
              </h2>
              <p className="mt-3 text-sm leading-8 text-white/75">
                آمار بازار را با آگهی‌های واقعی مقایسه کنید؛ در شهر یا محله دلخواه‌تان جستجو کنید یا برای انتخاب و
                قیمت‌گذاری دقیق‌تر از مشاوره تخصصی ایران ملک کمک بگیرید.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <Link href="/search" className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-ink transition hover:bg-slate-100">
                <Search className="h-4 w-4" />
                جستجوی ملک
              </Link>
              <Link href="/consultation" className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/15">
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
