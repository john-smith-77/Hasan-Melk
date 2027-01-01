import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  HandCoins,
  Home as HomeIcon,
  Landmark,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";

import { BranchCard } from "@/components/branches/branch-card";
import { PageHero } from "@/components/page-hero";
import { EmptyState, SectionHeading } from "@/components/ui";
import { serverApiOrNull } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import type { BranchPublic } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "شعب حضوری ایران ملک در سراسر ایران",
  description:
    "دفتر مرکزی و شعبه‌های رسمی ایران ملک در شهرهای ایران؛ خرید، فروش، رهن کامل و اجاره خانه، زمین، آپارتمان و ملک تجاری به‌صورت مستقیم و حضوری.",
  alternates: { canonical: "/branches" },
};

const DIRECT_SERVICES = [
  {
    icon: <HomeIcon className="h-5 w-5" />,
    title: "خرید و فروش خانه و زمین",
    text: "فروش مستقیم آپارتمان، ویلا، خانه، زمین و ملک تجاری با بازدید حضوری و قیمت‌گذاری شفاف.",
  },
  {
    icon: <HandCoins className="h-5 w-5" />,
    title: "رهن و اجاره و رهن کامل",
    text: "اجاره مسکونی و تجاری، رهن کامل بدون اجاره ماهانه و بررسی شرایط قرارداد در شعبه.",
  },
  {
    icon: <FileText className="h-5 w-5" />,
    title: "کارشناسی و بررسی مدارک",
    text: "ارزیابی ملک، بررسی سند و مدارک مالکیت و راهنمایی برای تنظیم قرارداد و انتقال سند.",
  },
  {
    icon: <MapPin className="h-5 w-5" />,
    title: "بازدید و مشاوره حضوری",
    text: "هماهنگی بازدید از ملک و جلسه حضوری در دفتر مرکزی یا نزدیک‌ترین شعبه رسمی ایران ملک.",
  },
];

export default async function BranchesPage() {
  const branches = (await serverApiOrNull<BranchPublic[]>("/branches/")) || [];
  const totalListings = branches.reduce((sum, item) => sum + item.active_listings_count, 0);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "شعب حضوری ایران ملک",
    itemListElement: branches.map((branch, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "RealEstateAgent",
        name: branch.name,
        telephone: branch.phone,
        address: {
          "@type": "PostalAddress",
          streetAddress: branch.address,
          addressLocality: branch.city_name,
          addressCountry: "IR",
        },
        url: `/branches/${branch.slug}`,
      },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <PageHero
        breadcrumb={[{ label: "شعب حضوری" }]}
        eyebrow="نمایندگی‌های رسمی ایران ملک"
        title="شعب حضوری ایران ملک در سراسر ایران"
        description="ایران ملک علاوه بر معرفی آژانس‌های همکار، با دفتر مرکزی و شعبه‌های رسمی خودش مستقیم خانه، زمین، آپارتمان و ملک تجاری می‌فروشد و رهن و اجاره می‌دهد. برای بازدید حضوری، مشاوره یا سپردن ملک خود به شعبه‌ها با ما تماس بگیرید."
      >
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/90 px-4 py-3 shadow-sm backdrop-blur">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <Landmark className="h-5 w-5" />
            </span>
            <div>
              <p className="text-lg font-black leading-none text-ink">
                {formatNumber(branches.length)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">شعبه رسمی فعال</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/90 px-4 py-3 shadow-sm backdrop-blur">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <Building2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-lg font-black leading-none text-ink">
                {formatNumber(totalListings)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">آگهی مستقیم شعب</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/90 px-4 py-3 shadow-sm backdrop-blur">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <BadgeCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-lg font-black leading-none text-ink">مستقیم</p>
              <p className="mt-1 text-[11px] text-slate-500">بدون واسطه با ایران ملک</p>
            </div>
          </div>
        </div>
      </PageHero>

      <div className="container-page py-10 lg:py-14">
        <section>
          <SectionHeading
            eyebrow="خدمات مستقیم ایران ملک"
            title="ایران ملک خودش هم خانه و زمین می‌فروشد و اجاره می‌دهد"
            subtitle="در شعب حضوری ما، خریدار، فروشنده، موجر و مستأجر می‌توانند بدون واسطه با تیم ایران ملک معامله کنند؛ از بازدید ملک تا تنظیم قرارداد و انتقال سند."
          />
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {DIRECT_SERVICES.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.45)]"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  {item.icon}
                </span>
                <h3 className="mt-4 text-sm font-black text-ink">{item.title}</h3>
                <p className="mt-2 text-xs leading-7 text-slate-600">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12 lg:mt-16">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-ink">دفتر مرکزی و شعبه‌های رسمی</h2>
              <p className="mt-1.5 text-sm text-slate-500">
                یک شعبه را انتخاب کنید تا نشانی، ساعات کاری، خدمات و آگهی‌های مستقیم آن را ببینید.
              </p>
            </div>
            <Link
              href="/search"
              className="inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline"
            >
              جستجو در همه آگهی‌های ایران
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>

          {branches.length === 0 ? (
            <EmptyState
              icon={<Store className="h-6 w-6" />}
              title="هنوز شعبه رسمی ثبت نشده است"
              description="شعبه‌های حضوری ایران ملک به‌زودی در این صفحه معرفی می‌شوند. در این مدت می‌توانید آگهی‌های سراسر ایران و آژانس‌های همکار را مرور کنید."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Link href="/search" className="btn-primary">
                    <Search className="h-4 w-4" />
                    جستجوی آگهی‌ها
                  </Link>
                  <Link href="/agencies" className="btn-secondary">
                    آژانس‌های همکار
                  </Link>
                </div>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {branches.map((branch) => (
                <BranchCard key={branch.id} branch={branch} />
              ))}
            </div>
          )}
        </section>

        <section className="mt-12 grid gap-5 lg:grid-cols-2 lg:mt-16">
          <div className="relative overflow-hidden rounded-[2rem] border border-rose-100 bg-brand-soft p-7 sm:p-9">
            <div className="pointer-events-none absolute -bottom-10 -left-10 h-44 w-44 rounded-full bg-brand/10" />
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white shadow-sm">
              <Phone className="h-6 w-6" />
            </span>
            <h2 className="mt-5 text-xl font-black text-ink sm:text-2xl">
              ملکی برای فروش، رهن یا اجاره دارید؟
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-7 text-slate-600">
              می‌توانید ملک خود را حضوری به یکی از شعبه‌های ایران ملک بسپارید یا آگهی‌تان را رایگان در سایت ثبت کنید.
              کارشناسان ما برای بازدید، قیمت‌گذاری و معرفی ملک به متقاضیان همراه شما هستند.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/dashboard/listings/new" className="btn-primary">
                ثبت آنلاین آگهی
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <a href="tel:02191000000" className="btn-secondary" dir="ltr">
                <Phone className="h-4 w-4" />
                021-91000000
              </a>
            </div>
          </div>

          <div className="rounded-[2rem] border border-line bg-cream p-7 sm:p-9">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-white shadow-sm">
              <Users className="h-6 w-6" />
            </span>
            <h2 className="mt-5 text-xl font-black text-ink sm:text-2xl">
              آژانس‌های همکار ایران ملک
            </h2>
            <p className="mt-3 max-w-lg text-sm leading-7 text-slate-600">
              در کنار شعب رسمی ایران ملک، آژانس‌های املاک دارای پروانه کسب تأییدشده نیز در پلتفرم حضور دارند و
              آگهی‌های خود را منتشر می‌کنند. می‌توانید فهرست و پروفایل آن‌ها را ببینید.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/agencies" className="btn-dark">
                مشاهده آژانس‌های همکار
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <Link href="/about" className="btn-secondary">
                درباره ایران ملک
              </Link>
            </div>
            <ul className="mt-6 grid gap-2 text-xs text-slate-600 sm:grid-cols-2">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                پروانه کسب تأییدشده
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                آگهی‌های بررسی‌شده
              </li>
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-brand" />
                پشتیبانی و پیگیری درخواست‌ها
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 shrink-0 text-brand" />
                پوشش شهرهای سراسر ایران
              </li>
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}
