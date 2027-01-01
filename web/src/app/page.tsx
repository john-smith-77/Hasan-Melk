import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  BarChart3,
  Building2,
  CheckCircle2,
  ChevronLeft,
  EyeOff,
  Flag,
  HandCoins,
  Headset,
  Home as HomeIcon,
  KeyRound,
  LifeBuoy,
  MessageSquareText,
  MapPin,
  PlusCircle,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { BlogCard } from "@/components/blog/blog-card";
import { BranchCard } from "@/components/branches/branch-card";
import { HeroSearch } from "@/components/home/hero-search";
import { ListingCard } from "@/components/listing-card";
import { SectionHeading } from "@/components/ui";
import { serverApiOrNull } from "@/lib/api";
import { formatNumber, formatToman } from "@/lib/format";
import { listingPath } from "@/lib/listings";
import type {
  BlogListResponse,
  BranchPublic,
  HomeData,
  LocationsResponse,
  MarketStatistics,
} from "@/lib/types";

export const dynamic = "force-dynamic";

const EMPTY_HOME: HomeData = {
  featured: [],
  latest: [],
  top_districts: [],
  top_cities: [],
  stats: {
    active_listings: 0,
    verified_agencies: 0,
    cities: 0,
    districts: 0,
    neighborhoods: 0,
    total_leads: 0,
    investment_listings: 0,
  },
};

export default async function HomePage() {
  const [homeResult, locationsResult, branchesResult, marketStatsResult, blogResult] =
    await Promise.allSettled([
      serverApiOrNull<HomeData>("/home/"),
      serverApiOrNull<LocationsResponse>("/locations/"),
      serverApiOrNull<BranchPublic[]>("/branches/"),
      serverApiOrNull<MarketStatistics>("/statistics/"),
      serverApiOrNull<BlogListResponse>("/blog/?page_size=3"),
    ]);
  const home = (homeResult.status === "fulfilled" && homeResult.value) || EMPTY_HOME;
  const locations = (locationsResult.status === "fulfilled" && locationsResult.value) || { cities: [] };
  const branches = (branchesResult.status === "fulfilled" && branchesResult.value) || [];
  const marketStats =
    (marketStatsResult.status === "fulfilled" && marketStatsResult.value) || null;
  const blogPosts =
    (blogResult.status === "fulfilled" && blogResult.value?.results) || [];
  const { featured, latest, top_districts, top_cities, stats } = home;
  const heroListing = featured[0] || latest[0];
  const secondListing = featured[1] || latest[1];
  const cities = locations.cities;
  const branchListings = branches.reduce((sum, item) => sum + item.active_listings_count, 0);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "ایران ملک",
    inLanguage: "fa-IR",
    url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    potentialAction: {
      "@type": "SearchAction",
      target: "/search?q={search_term_string}",
      "query-input": "required name=search_term_string",
    },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* ---------------------------------------------------------------- Hero */}
      <section className="hero-pattern relative overflow-hidden border-b border-slate-200/70">
        <div className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-brand/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-amber-200/30 blur-3xl" />

        <div className="container-page relative py-10 lg:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <span className="eyebrow">
                <Sparkles className="h-3.5 w-3.5" />
                پلتفرم تخصصی مسکن در سراسر ایران
              </span>
              <h1 className="mt-5 text-balance text-[2rem] font-black leading-[1.35] tracking-tight text-ink sm:text-[2.65rem] lg:text-[3.15rem] lg:leading-[1.3]">
                خانه‌ی بعدی‌ات را در سراسر ایران
                <br />
                <span className="relative inline-block text-brand">
                  با خیال راحت پیدا کن
                  <svg
                    className="absolute -bottom-1.5 right-0 h-2.5 w-full text-brand/25"
                    viewBox="0 0 240 12"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 8.5C60 2 150 2 237 6.5"
                      stroke="currentColor"
                      strokeWidth="6"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </svg>
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-[15px] leading-8 text-slate-600 sm:text-base">
                خرید، فروش، رهن و اجاره ملک؛ با شعب حضوری رسمی ایران ملک، آگهی‌های بررسی‌شده،
                مالکان مستقیم و آژانس‌های دارای پروانه کسب. قیمت‌ها شفاف، تماس بدون واسطه و
                اطلاعات مکانی محفوظ.
              </p>

              <div className="mt-7">
                <HeroSearch cities={cities} />
              </div>
            </div>

            <div className="relative hidden h-[430px] lg:col-span-5 lg:block">
              <div className="absolute right-2 top-6 h-[370px] w-[82%] overflow-hidden rounded-[2.4rem] bg-slate-200 shadow-float ring-8 ring-white/70">
                {heroListing?.cover_image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={heroListing.cover_image}
                    alt={heroListing.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-slate-200 to-slate-300 text-slate-500">
                    <HomeIcon className="h-14 w-14" />
                    <span className="text-sm font-semibold">آگهی‌های سراسر ایران</span>
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-ink/50 via-transparent to-transparent" />
                <div className="absolute inset-x-5 bottom-5 flex items-center justify-between gap-2 rounded-2xl bg-white/92 p-3.5 backdrop-blur">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-ink">{heroListing?.title || "خانه‌ای برای هر شهر ایران"}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {heroListing?.deal_type_label || "خرید و فروش"} · {heroListing?.city?.name || "ایران"}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-xl bg-brand-soft px-3 py-1.5 text-sm font-extrabold text-brand">
                    {heroListing
                      ? formatToman(
                          heroListing.deal_type === "sale" ? heroListing.sale_price : heroListing.deposit,
                        )
                      : "۲۲٫۴ میلیارد تومان"}
                  </span>
                </div>
              </div>

              <div className="absolute -right-1 top-0 flex items-center gap-2 rounded-2xl border border-white/70 bg-white/95 px-3.5 py-2.5 shadow-card backdrop-blur">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-extrabold text-ink">آگهی‌های تأییدشده</p>
                  <p className="text-[10px] text-slate-500">بررسی پیش از انتشار</p>
                </div>
              </div>

              {secondListing && (
                <Link
                  href={listingPath(secondListing.slug)}
                  className="absolute -left-1 bottom-2 flex w-[245px] items-center gap-3 rounded-2xl border border-white/80 bg-white/95 p-3 shadow-float backdrop-blur transition hover:-translate-y-0.5"
                >
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-200">
                    {secondListing.cover_image && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={secondListing.cover_image}
                        alt={secondListing.title}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-xs font-bold leading-5 text-ink">{secondListing.title}</p>
                    <p className="mt-1.5 text-xs font-extrabold text-brand">
                      {formatToman(
                        secondListing.deal_type === "sale" ? secondListing.sale_price : secondListing.deposit,
                      )}
                    </p>
                  </div>
                </Link>
              )}
            </div>
          </div>

          <dl className="mt-10 grid grid-cols-2 gap-3 lg:mt-14 lg:grid-cols-4">
            {[
              { label: "آگهی فعال در سراسر ایران", value: stats.active_listings, icon: <Building2 className="h-5 w-5" />, tone: "bg-brand-soft text-brand" },
              { label: "آژانس دارای پروانه", value: stats.verified_agencies, icon: <BadgeCheck className="h-5 w-5" />, tone: "bg-emerald-100 text-emerald-700" },
              { label: "شهر زیر پوشش", value: stats.cities, icon: <MapPin className="h-5 w-5" />, tone: "bg-sky-100 text-sky-700" },
              { label: "منطقه زیر پوشش", value: stats.districts, icon: <Store className="h-5 w-5" />, tone: "bg-amber-100 text-amber-700" },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center gap-3.5 rounded-2xl border border-white/80 bg-white/85 p-4 shadow-[0_14px_40px_-30px_rgba(16,28,44,0.5)] backdrop-blur"
              >
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.tone}`}>
                  {item.icon}
                </span>
                <div>
                  <dd className="text-xl font-black leading-none text-ink sm:text-2xl">
                    {formatNumber(item.value)}
                    <span className="mr-1 text-sm font-bold text-slate-400">+</span>
                  </dd>
                  <dt className="mt-1.5 text-xs font-medium text-slate-500">{item.label}</dt>
                </div>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* -------------------------------------------------------- Deal routes */}
      <section className="container-page py-12 lg:py-16">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              href: "/search?deal_type=sale",
              icon: <KeyRound className="h-6 w-6" />,
              title: "خرید خانه",
              text: "از آپارتمان‌های اقتصادی تا ویلاهای لوکس؛ با قیمت هر متر و مشخصات کامل.",
              tone: "bg-sky-50 text-sky-700 group-hover:bg-sky-600",
              badge: "خرید و فروش",
            },
            {
              href: "/search?deal_type=rent",
              icon: <HandCoins className="h-6 w-6" />,
              title: "رهن و اجاره",
              text: "واحدهای مسکونی، اداری و تجاری با ودیعه و اجاره ماهانه شفاف.",
              tone: "bg-amber-50 text-amber-700 group-hover:bg-amber-500",
              badge: "ودیعه + اجاره",
            },
            {
              href: "/search?deal_type=full_mortgage",
              icon: <Wallet className="h-6 w-6" />,
              title: "رهن کامل",
              text: "بدون پرداخت اجاره ماهانه؛ فقط با ودیعه‌ای که با بودجه شما هماهنگ است.",
              tone: "bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600",
              badge: "بدون اجاره",
            },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group relative overflow-hidden rounded-2xl border border-line bg-white p-6 shadow-[0_16px_40px_-32px_rgba(16,28,44,0.5)] transition hover:-translate-y-1 hover:border-slate-300 hover:shadow-card"
            >
              <div className="flex items-start justify-between gap-4">
                <span className={`flex h-12 w-12 items-center justify-center rounded-2xl transition group-hover:text-white ${item.tone}`}>
                  {item.icon}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-500">
                  {item.badge}
                </span>
              </div>
              <h3 className="mt-5 text-lg font-black text-ink">{item.title}</h3>
              <p className="mt-2 text-sm leading-7 text-slate-600">{item.text}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-brand">
                مشاهده آگهی‌ها
                <ArrowLeft className="h-4 w-4 transition group-hover:-translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ------------------------------------------------------ Official branches */}
      {branches.length > 0 && (
        <section className="container-page pb-12 lg:pb-16">
          <div className="relative overflow-hidden rounded-[2rem] border border-rose-100 bg-gradient-to-br from-brand-soft via-white to-amber-50 p-6 sm:p-8 lg:p-10">
            <div className="pointer-events-none absolute -left-16 -top-16 h-52 w-52 rounded-full bg-brand/10 blur-3xl" />
            <div className="relative grid gap-8 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <span className="eyebrow">
                  <Building2 className="h-3.5 w-3.5" />
                  شعب حضوری ایران ملک
                </span>
                <h2 className="mt-4 text-2xl font-black leading-[1.5] tracking-tight text-ink sm:text-3xl">
                  ایران ملک خودش هم خانه و زمین می‌فروشد و اجاره می‌دهد
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-8 text-slate-600">
                  در دفتر مرکزی و شعبه‌های رسمی ما، خرید، فروش، رهن کامل و اجاره خانه، زمین،
                  آپارتمان و ملک تجاری را به‌صورت مستقیم و حضوری پیگیری کنید؛ در کنار آژانس‌های
                  همکار تأییدشده.
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {[
                    { icon: <HomeIcon className="h-3.5 w-3.5" />, label: "خرید و فروش خانه و زمین" },
                    { icon: <HandCoins className="h-3.5 w-3.5" />, label: "رهن و اجاره" },
                    { icon: <Wallet className="h-3.5 w-3.5" />, label: "رهن کامل" },
                    { icon: <ShieldCheck className="h-3.5 w-3.5" />, label: "کارشناسی و سند" },
                  ].map((item) => (
                    <span
                      key={item.label}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/85 px-3 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm"
                    >
                      <span className="text-brand">{item.icon}</span>
                      {item.label}
                    </span>
                  ))}
                </div>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link href="/branches" className="btn-primary">
                    مشاهده شعب حضوری
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                  <a href="tel:02191000000" className="btn-secondary" dir="ltr">
                    <MapPin className="h-4 w-4" />
                    021-91000000
                  </a>
                </div>
              </div>
              <div className="lg:col-span-5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-white/80 bg-white/90 p-4 shadow-[0_14px_36px_-28px_rgba(16,28,44,0.45)] backdrop-blur">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                      <Building2 className="h-5 w-5" />
                    </span>
                    <p className="mt-3 text-2xl font-black leading-none text-ink">
                      {formatNumber(branches.length)}
                    </p>
                    <p className="mt-1.5 text-[11px] text-slate-500">شعبه رسمی و حضوری</p>
                  </div>
                  <div className="rounded-2xl border border-white/80 bg-white/90 p-4 shadow-[0_14px_36px_-28px_rgba(16,28,44,0.45)] backdrop-blur">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                      <BadgeCheck className="h-5 w-5" />
                    </span>
                    <p className="mt-3 text-2xl font-black leading-none text-ink">
                      {formatNumber(branchListings)}
                    </p>
                    <p className="mt-1.5 text-[11px] text-slate-500">آگهی مستقیم شعب</p>
                  </div>
                </div>
                <div className="mt-3 rounded-2xl border border-white/80 bg-white/90 p-4 text-xs leading-7 text-slate-600 shadow-[0_14px_36px_-28px_rgba(16,28,44,0.45)] backdrop-blur">
                  <span className="flex items-center gap-1.5 font-bold text-ink">
                    <MapPin className="h-4 w-4 text-brand" />
                    دفتر مرکزی و شعبه‌ها در سراسر ایران
                  </span>
                  <p className="mt-1.5">
                    {branches
                      .map((branch) => branch.name.replace(" ایران ملک", ""))
                      .slice(0, 6)
                      .join("، ")}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {branches.slice(0, 8).map((branch) => (
              <BranchCard key={branch.id} branch={branch} />
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------ Featured */}
      {featured.length > 0 && (
        <section className="border-y border-slate-200/70 bg-cream/60 py-12 lg:py-16">
          <div className="container-page">
            <SectionHeading
              eyebrow="پیشنهاد ویژه"
              title="آگهی‌های ویژه این هفته"
              subtitle="گزیده‌ای از بهترین فرصت‌های خرید، رهن و اجاره در شهرهای مختلف ایران."
              action={
                <Link href="/search?featured=1" className="btn-secondary">
                  مشاهده همه آگهی‌های ویژه
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              }
            />
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {featured.slice(0, 6).map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------------------------------------------------------- AI Assistant */}
      <section className="container-page pt-10 lg:pt-14">
        <div className="relative overflow-hidden rounded-3xl border border-brand/15 bg-gradient-to-l from-brand-soft via-white to-cream p-6 shadow-[0_18px_50px_-34px_rgba(16,28,44,0.55)] sm:p-8 lg:p-10">
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-brand/15 blur-3xl" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand text-white px-3 py-1.5 text-xs font-bold">
                <Sparkles className="h-3.5 w-3.5" />
                دستیار هوش مصنوعی ایران ملک
              </span>
              <h2 className="mt-4 text-2xl font-black leading-[1.5] text-ink sm:text-3xl">
                هر ملکی که می‌خواهید، به زبان خودتان بپرسید
              </h2>
              <p className="mt-3 text-sm leading-8 text-slate-600">
                «یک خانه می‌خواهم که در نزدیکی یک مدرسه باشد» یا «آپارتمان سه‌خوابه اجاره‌ای نزدیک مترو تا ۳۰ میلیون»؛
                دستیار هوش مصنوعی درخواست شما را می‌فهمد، فاصله واقعی تا مدرسه، مترو، بیمارستان و امکانات محله را محاسبه
                می‌کند و بهترین آگهی‌های فعال را با دلیل تطابق نشان می‌دهد.
              </p>
              <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-600">
                {["نزدیک مدرسه", "نزدیک مترو", "نزدیک بیمارستان", "سرمایه‌گذاری", "نوساز"].map((item) => (
                  <span key={item} className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 ring-1 ring-slate-200">
                    <MapPin className="h-3 w-3 text-brand" />
                    {item}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <Link href="/assistant" className="btn-primary !px-5 !py-3">
                <Sparkles className="h-4 w-4" />
                گفتگو با دستیار هوش مصنوعی
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <Link href="/search" className="btn-secondary !px-5 !py-3">
                جستجوی ملک
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* --------------------------------------------------------- Consultation */}
      <section className="container-page pb-10 lg:pb-14">
        <div className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-l from-cream via-white to-brand-soft/60 p-6 shadow-[0_18px_50px_-34px_rgba(16,28,44,0.55)] sm:p-8 lg:p-10">
          <div className="pointer-events-none absolute -left-16 -bottom-20 h-56 w-56 rounded-full bg-amber-200/35 blur-3xl" />
          <div className="relative grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <span className="eyebrow">
                <Headset className="h-3.5 w-3.5" />
                مشاوره تخصصی ایران ملک
              </span>
              <h2 className="mt-4 text-2xl font-black leading-[1.5] tracking-tight text-ink sm:text-3xl">
                قبل از تصمیم بزرگ، با کارشناس ملک مشورت کنید
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-8 text-slate-600">
                خرید، فروش، رهن و اجاره، سرمایه‌گذاری، بررسی سند و ارزیابی قیمت؛ درخواست مشاوره‌تان را ثبت کنید تا
                کارشناس مرتبط در کمتر از ۲۴ ساعت کاری با شما تماس بگیرد و مسیر را شفاف پیش ببرد.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {[
                  { icon: <KeyRound className="h-3.5 w-3.5" />, label: "خرید و فروش" },
                  { icon: <HomeIcon className="h-3.5 w-3.5" />, label: "رهن و اجاره" },
                  { icon: <TrendingUp className="h-3.5 w-3.5" />, label: "سرمایه‌گذاری" },
                  { icon: <ShieldCheck className="h-3.5 w-3.5" />, label: "حقوقی و اسناد" },
                ].map((item) => (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/85 px-3 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm"
                  >
                    <span className="text-brand">{item.icon}</span>
                    {item.label}
                  </span>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/consultation" className="btn-primary">
                  <MessageSquareText className="h-4 w-4" />
                  ثبت درخواست مشاوره
                  <ArrowLeft className="h-4 w-4" />
                </Link>
                <Link href="/consultation#consultation-form" className="btn-secondary">
                  <Headset className="h-4 w-4" />
                  مشاوره تلفنی، حضوری یا آنلاین
                </Link>
                <Link href="/support" className="btn-secondary">
                  <LifeBuoy className="h-4 w-4" />
                  پشتیبانی و ثبت تیکت
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/80 bg-white/90 p-5 shadow-[0_16px_40px_-30px_rgba(16,28,44,0.45)] backdrop-blur">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                    <Headset className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-black text-ink">مشاور اختصاصی برای موضوع شما</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">پاسخ‌گویی کمتر از ۲۴ ساعت کاری</p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-slate-50 px-3.5 py-3">
                    <p className="text-[11px] text-slate-500">روش‌های مشاوره</p>
                    <p className="mt-1 text-xs font-bold text-ink">تلفنی، حضوری، آنلاین</p>
                  </div>
                  <div className="rounded-xl bg-slate-50 px-3.5 py-3">
                    <p className="text-[11px] text-slate-500">پوشش</p>
                    <p className="mt-1 text-xs font-bold text-ink">سراسر ایران</p>
                  </div>
                </div>
                <p className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3.5 py-2.5 text-[11px] leading-6 text-emerald-800">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  شماره تماس شما محرمانه می‌ماند و فقط برای هماهنگی مشاوره استفاده می‌شود.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- Investment */}
      {(stats.investment_listings || 0) > 0 && (
        <section className="container-page py-10 lg:py-14">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-emerald-700 via-emerald-800 to-ink p-6 text-white sm:p-8 lg:p-10">
            <div className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-emerald-400/25 blur-3xl" />
            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold ring-1 ring-white/20">
                  <TrendingUp className="h-3.5 w-3.5" />
                  تب سرمایه‌گذاری ایران ملک
                </span>
                <h2 className="mt-4 text-2xl font-black leading-[1.5] sm:text-3xl">
                  ملک‌هایی با قیمت مناسب یا پتانسیل رشد قیمت
                </h2>
                <p className="mt-3 text-sm leading-8 text-white/75">
                  {formatNumber(stats.investment_listings)} فرصت سرمایه‌گذاری منتخب کارشناسان در سراسر ایران؛ هر آگهی با
                  برچسب «قیمت مناسب» یا «پتانسیل رشد قیمت» و تحلیل کوتاه کارشناسی.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link
                  href="/investment"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-black text-emerald-800 transition hover:bg-emerald-50"
                >
                  مشاهده فرصت‌های سرمایه‌گذاری
                  <ArrowLeft className="h-4 w-4" />
                </Link>
                <Link
                  href="/investment?investment_tag=price"
                  className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-white/15"
                >
                  فقط قیمت‌های مناسب
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* -------------------------------------------------------------- Latest */}
      {latest.length > 0 && (
        <section className="container-page py-12 lg:py-16">
          <SectionHeading
            eyebrow="تازه‌ها"
            title="جدیدترین آگهی‌های سراسر ایران"
            subtitle="آگهی‌هایی که به‌تازگی تأیید و منتشر شده‌اند."
            action={
              <Link href="/search?ordering=newest" className="btn-secondary">
                مشاهده همه آگهی‌ها
                <ArrowLeft className="h-4 w-4" />
              </Link>
            }
          />
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {latest.slice(0, 8).map((listing) => (
              <ListingCard key={listing.id} listing={listing} />
            ))}
          </div>
        </section>
      )}

      {/* -------------------------------------------------------------- Blog */}
      {blogPosts.length > 0 && (
        <section className="border-y border-slate-200/70 bg-cream/60 py-12 lg:py-16">
          <div className="container-page">
            <SectionHeading
              eyebrow="بلاگ ایران ملک"
              title="راهنماها و تحلیل‌های بازار مسکن"
              subtitle="از بررسی سند و انتخاب محله تا مقایسه رهن کامل و رهن و اجاره؛ جدیدترین مقالات تحریریه و کارشناسان ایران ملک را بخوانید."
              action={
                <Link href="/blog" className="btn-secondary">
                  مشاهده همه مقالات
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              }
            />
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {blogPosts.slice(0, 3).map((post) => (
                <BlogCard key={post.id} post={post} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------ Cities */}
      {top_cities.length > 0 && (
        <section className="container-page py-12 lg:py-16">
          <SectionHeading
            eyebrow="جستجو در شهرها"
            title="در کدام شهر ایران دنبال خانه می‌گردید؟"
            subtitle="آگهی‌های مسکن را در شهرهای مختلف ایران مرور کنید."
            action={
              <Link href="/search" className="btn-secondary">
                مشاهده همه آگهی‌ها
                <ArrowLeft className="h-4 w-4" />
              </Link>
            }
          />
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {top_cities.map((city) => (
              <Link
                key={city.id}
                href={`/search?city=${encodeURIComponent(city.slug)}`}
                className="group relative block aspect-[16/10] overflow-hidden rounded-2xl bg-slate-200 shadow-[0_16px_36px_-28px_rgba(16,28,44,0.6)]"
              >
                {city.cover_image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={city.cover_image}
                    alt={`آگهی‌های ملک در ${city.name}`}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-300 to-slate-400 text-white/70">
                    <MapPin className="h-10 w-10" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
                  <div>
                    <p className="text-[11px] font-medium text-white/70">{city.province}</p>
                    <h3 className="mt-0.5 text-base font-black text-white sm:text-lg">{city.name}</h3>
                    <p className="mt-1 text-xs text-white/75">
                      {formatNumber(city.listing_count)} آگهی فعال
                    </p>
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition group-hover:bg-brand">
                    <ChevronLeft className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------ Districts */}
      {top_districts.length > 0 && (
        <section className="border-y border-slate-200/70 bg-cream/60 py-12 lg:py-16">
          <div className="container-page">
            <SectionHeading
              eyebrow="محله‌های محبوب"
              title="در کدام منطقه دنبال خانه می‌گردید؟"
              subtitle="آگهی‌های فعال را بر اساس منطقه و محله در شهرهای مختلف ایران مرور کنید."
              action={
                <Link href="/search" className="btn-secondary">
                  جستجو در همه مناطق
                  <ArrowLeft className="h-4 w-4" />
                </Link>
              }
            />
            <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {top_districts.map((district) => (
                <Link
                  key={district.id}
                  href={`/search?city=${encodeURIComponent(district.city_slug)}&district=${district.id}`}
                  className="group relative block aspect-[4/3] overflow-hidden rounded-2xl bg-slate-200 shadow-[0_16px_36px_-28px_rgba(16,28,44,0.6)]"
                >
                  {district.cover_image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={district.cover_image}
                      alt={`${district.label}، ${district.city_name}`}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-300 to-slate-400 text-white/70">
                      <Building2 className="h-10 w-10" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
                    <div>
                      <p className="text-[11px] font-medium text-white/70">{district.city_name}</p>
                      <h3 className="mt-0.5 text-base font-black text-white sm:text-lg">{district.label}</h3>
                      <p className="mt-1 text-xs text-white/75">
                        {formatNumber(district.listing_count)} آگهی فعال
                      </p>
                    </div>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition group-hover:bg-brand">
                      <ChevronLeft className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ---------------------------------------------------------- Statistics */}
      {marketStats && (
        <section className="container-page py-12 lg:py-16">
          <SectionHeading
            eyebrow="آمار بازار مسکن"
            title="نبض بازار مسکن ایران را زنده ببینید"
            subtitle="شاخص‌های کلیدی بازار از آگهی‌های فعال و تأییدشده ایران ملک محاسبه می‌شود؛ با فیلتر شهر، نوع معامله و نوع ملک، آمار را دقیق‌تر بررسی کنید."
            action={
              <Link href="/statistics" className="btn-primary">
                <BarChart3 className="h-4 w-4" />
                مشاهده آمار کامل بازار
                <ArrowLeft className="h-4 w-4" />
              </Link>
            }
          />
          <div className="mt-8 overflow-hidden rounded-3xl border border-line bg-gradient-to-l from-brand-soft via-white to-cream p-5 shadow-[0_18px_50px_-34px_rgba(16,28,44,0.55)] sm:p-8">
            <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1.5 text-xs font-bold text-white">
                  <BarChart3 className="h-3.5 w-3.5" />
                  آمار شفاف و به‌روز
                </span>
                <h3 className="mt-4 text-xl font-black leading-[1.6] text-ink sm:text-2xl">
                  میانگین قیمت هر متر، ودیعه، اجاره و ترکیب بازار در یک نگاه
                </h3>
                <p className="mt-3 text-sm leading-8 text-slate-600">
                  اعداد زیر از {formatNumber(marketStats.summary.active_listings)} آگهی فعال در{" "}
                  {formatNumber(marketStats.summary.covered_cities)} شهر محاسبه شده‌اند. در صفحه آمار می‌توانید
                  پراکندگی قیمت، رتبه‌بندی استان‌ها و شهرها، مناطق پرمتقاضی و روند ۱۲ ماه گذشته را ببینید.
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <Link href="/statistics" className="btn-primary">
                    مشاهده آمار بازار
                    <ArrowLeft className="h-4 w-4" />
                  </Link>
                  <Link href="/statistics?deal_type=sale" className="btn-secondary">
                    آمار خرید و فروش
                  </Link>
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
                {[
                  {
                    label: "آگهی فعال",
                    value: formatNumber(marketStats.summary.active_listings),
                    hint: `${formatNumber(marketStats.summary.covered_provinces)} استان زیر پوشش`,
                    icon: <Building2 className="h-5 w-5" />,
                    tone: "bg-brand-soft text-brand",
                  },
                  {
                    label: "میانگین قیمت هر متر فروش",
                    value: formatToman(marketStats.summary.avg_sale_psm),
                    hint: "بر اساس آگهی‌های فروش دارای قیمت",
                    icon: <TrendingUp className="h-5 w-5" />,
                    tone: "bg-emerald-100 text-emerald-700",
                  },
                  {
                    label: "میانگین ودیعه",
                    value: formatToman(marketStats.summary.avg_deposit),
                    hint: marketStats.summary.avg_monthly_rent
                      ? `میانگین اجاره ماهانه: ${formatToman(marketStats.summary.avg_monthly_rent)}`
                      : "بر اساس آگهی‌های رهن و اجاره",
                    icon: <Wallet className="h-5 w-5" />,
                    tone: "bg-sky-100 text-sky-700",
                  },
                  {
                    label: "شهرهای دارای آگهی فعال",
                    value: formatNumber(marketStats.summary.covered_cities),
                    hint: `${formatNumber(marketStats.summary.covered_districts)} منطقه`,
                    icon: <MapPin className="h-5 w-5" />,
                    tone: "bg-amber-100 text-amber-700",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-white/80 bg-white/90 p-4 shadow-[0_14px_36px_-28px_rgba(16,28,44,0.45)] backdrop-blur"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-medium leading-5 text-slate-500">{item.label}</p>
                      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.tone}`}>
                        {item.icon}
                      </span>
                    </div>
                    <p className="mt-2 text-xl font-black tracking-tight text-ink sm:text-2xl">{item.value}</p>
                    <p className="mt-1.5 text-[11px] text-slate-500">{item.hint}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* --------------------------------------------------------------- Trust */}
      <section className="container-page py-12 lg:py-16">
        <div className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-10 text-white sm:px-10 lg:px-14 lg:py-14">
          <div className="grid-pattern pointer-events-none absolute inset-0 opacity-60" />
          <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-brand/30 blur-3xl" />
          <div className="relative grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-4">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-rose-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                چرا ایران ملک؟
              </span>
              <h2 className="mt-4 text-2xl font-black leading-[1.5] sm:text-3xl">
                اعتماد، پایه‌ی هر
                <br />
                <span className="text-rose-300">خانه‌ی خوب</span> است
              </h2>
              <p className="mt-4 text-sm leading-7 text-white/65">
                ما آگهی‌ها را پیش از انتشار بررسی می‌کنیم، پروانه کسب آژانس‌ها را راستی‌آزمایی
                می‌کنیم و اطلاعات تماس شما را خصوصی نگه می‌داریم.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
              {[
                {
                  icon: <CheckCircle2 className="h-5 w-5" />,
                  title: "آگهی‌های بررسی‌شده",
                  text: "هر آگهی پیش از انتشار توسط تیم بررسی محتوا بازبینی می‌شود.",
                },
                {
                  icon: <BadgeCheck className="h-5 w-5" />,
                  title: "آژانس‌های دارای پروانه",
                  text: "فقط آژانس‌هایی که پروانه کسب آن‌ها تأیید شده نشان اعتماد می‌گیرند.",
                },
                {
                  icon: <EyeOff className="h-5 w-5" />,
                  title: "حریم خصوصی تماس",
                  text: "شماره تماس و آدرس دقیق مالک به‌صورت عمومی نمایش داده نمی‌شود.",
                },
                {
                  icon: <Flag className="h-5 w-5" />,
                  title: "گزارش تخلف آسان",
                  text: "آگهی مشکوک دیدید؟ با یک کلیک گزارش دهید تا سریع بررسی کنیم.",
                },
              ].map((item) => (
                <div key={item.title} className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-sm">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white">
                    {item.icon}
                  </span>
                  <h3 className="mt-4 text-base font-bold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-white/60">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ----------------------------------------------------------------- CTA */}
      <section className="container-page pb-16 lg:pb-20">
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="relative overflow-hidden rounded-[2rem] border border-rose-100 bg-brand-soft p-7 sm:p-9">
            <div className="pointer-events-none absolute -left-10 -bottom-10 h-44 w-44 rounded-full bg-brand/10" />
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white shadow-sm">
              <PlusCircle className="h-6 w-6" />
            </span>
            <h3 className="mt-5 text-xl font-black text-ink sm:text-2xl">مالک هستید؟ ملک خود را رایگان ثبت کنید</h3>
            <p className="mt-3 max-w-md text-sm leading-7 text-slate-600">
              در چند دقیقه آگهی خود را ثبت کنید؛ پس از تأیید، آگهی شما در معرض دید هزاران خریدار و
              مستأجر قرار می‌گیرد. درخواست‌های بازدید را در پنل کاربری مدیریت کنید.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/dashboard/listings/new" className="btn-primary">
                ثبت آگهی ملک
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <Link href="/faq" className="btn-secondary">
                راهنمای ثبت آگهی
              </Link>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-[2rem] border border-slate-200 bg-cream p-7 sm:p-9">
            <div className="pointer-events-none absolute -left-10 -bottom-10 h-44 w-44 rounded-full bg-ink/5" />
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-white shadow-sm">
              <Store className="h-6 w-6" />
            </span>
            <h3 className="mt-5 text-xl font-black text-ink sm:text-2xl">آژانس املاک دارید؟ در ایران ملک دیده شوید</h3>
            <p className="mt-3 max-w-md text-sm leading-7 text-slate-600">
              پروانه کسب خود را ثبت کنید و پس از تأیید، آگهی‌هایتان را با نشان آژانس تأییدشده منتشر
              کنید. پروفایل اختصاصی آژانس شما در دسترس خریداران قرار می‌گیرد.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/dashboard/agency" className="btn-dark">
                ثبت آژانس و پروانه کسب
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <Link href="/agencies" className="btn-secondary">
                مشاهده آژانس‌ها
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
