import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  BadgeDollarSign,
  Building2,
  Calculator,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Clock,
  Headset,
  Home,
  KeyRound,
  MapPin,
  MessageSquareText,
  Phone,
  Scale,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
} from "lucide-react";

import { ConsultationForm } from "@/components/consultation/consultation-form";
import { PageHero } from "@/components/page-hero";
import { serverApiOrNull } from "@/lib/api";
import {
  CONSULTATION_CHANNEL_LABEL,
  CONSULTATION_STATUS_LABEL,
  CONSULTATION_TIME_LABEL,
  CONSULTATION_TOPIC_LABEL,
} from "@/lib/constants";
import type {
  BranchPublic,
  ConsultationMeta,
  ConsultationTopic,
  LocationsResponse,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "مشاوره تخصصی ملک",
  description:
    "درخواست مشاوره تخصصی خرید، فروش، رهن و اجاره، سرمایه‌گذاری، حقوقی و ارزیابی قیمت ملک در سراسر ایران؛ تماس تلفنی، حضوری در شعبه یا آنلاین با کارشناسان ایران ملک.",
  alternates: { canonical: "/consultation" },
  openGraph: {
    type: "website",
    title: "مشاوره تخصصی ملک | ایران ملک",
    description:
      "برای خرید، فروش، رهن و اجاره یا سرمایه‌گذاری ملک با کارشناسان ایران ملک مشورت کنید؛ تلفنی، حضوری یا آنلاین.",
    url: "/consultation",
  },
};

const FALLBACK_META: ConsultationMeta = {
  topics: Object.entries(CONSULTATION_TOPIC_LABEL).map(([value, label]) => ({
    value: value as ConsultationTopic,
    label,
  })),
  channels: Object.entries(CONSULTATION_CHANNEL_LABEL).map(([value, label]) => ({
    value: value as ConsultationMeta["channels"][number]["value"],
    label,
  })),
  preferred_times: Object.entries(CONSULTATION_TIME_LABEL).map(([value, label]) => ({
    value: value as ConsultationMeta["preferred_times"][number]["value"],
    label,
  })),
  statuses: Object.entries(CONSULTATION_STATUS_LABEL).map(([value, label]) => ({
    value: value as ConsultationMeta["statuses"][number]["value"],
    label,
  })),
  response_time: "کمتر از ۲۴ ساعت کاری",
  support_hours: "شنبه تا پنجشنبه، ۹ تا ۱۸",
  support_phone: "021-91000000",
};

const TOPIC_CARDS: {
  value: ConsultationTopic;
  icon: React.ReactNode;
  tone: string;
  title: string;
  description: string;
}[] = [
  {
    value: "buy",
    icon: <KeyRound className="h-6 w-6" />,
    tone: "bg-sky-50 text-sky-700",
    title: "خرید ملک",
    description: "انتخاب خانه، آپارتمان یا زمین مناسب با بودجه و شرایط شما؛ از جستجو تا بررسی سند.",
  },
  {
    value: "sell",
    icon: <BadgeDollarSign className="h-6 w-6" />,
    tone: "bg-emerald-50 text-emerald-700",
    title: "فروش ملک",
    description: "قیمت‌گذاری درست، معرفی به خریداران واقعی و همراهی تا انتقال قطعی سند.",
  },
  {
    value: "rent",
    icon: <Home className="h-6 w-6" />,
    tone: "bg-amber-50 text-amber-700",
    title: "رهن و اجاره",
    description: "پیدا کردن واحد مناسب یا اجاره دادن ملک با شرایط شفاف و قابل مقایسه.",
  },
  {
    value: "investment",
    icon: <TrendingUp className="h-6 w-6" />,
    tone: "bg-violet-50 text-violet-700",
    title: "سرمایه‌گذاری ملک",
    description: "بررسی فرصت‌های قیمت مناسب و ملک‌هایی با پتانسیل رشد قیمت در محله‌های مختلف.",
  },
  {
    value: "legal",
    icon: <Scale className="h-6 w-6" />,
    tone: "bg-rose-50 text-rose-700",
    title: "حقوقی و اسناد",
    description: "بررسی سند مالکیت، پایان کار، مدارک لازم و نکات مهم پیش از امضای قرارداد.",
  },
  {
    value: "valuation",
    icon: <Calculator className="h-6 w-6" />,
    tone: "bg-slate-100 text-slate-700",
    title: "ارزیابی قیمت ملک",
    description: "برآورد قیمت روز فروش یا اجاره‌بهای ملک برای تصمیم‌گیری دقیق‌تر و مطمئن‌تر.",
  },
];

const STEPS = [
  {
    number: "۱",
    title: "درخواست‌تان را ثبت کنید",
    text: "موضوع مشاوره، شهر، روش و بازه زمانی مناسب را در فرم انتخاب کنید.",
  },
  {
    number: "۲",
    title: "کارشناس مرتبط تماس می‌گیرد",
    text: "در کمتر از ۲۴ ساعت کاری، کارشناس همان حوزه با شما تماس یا جلسه هماهنگ می‌کند.",
  },
  {
    number: "۳",
    title: "مشاوره تخصصی",
    text: "نیازها، گزینه‌ها، قیمت‌ها، مدارک و نکات حقوقی معامله را با هم بررسی می‌کنیم.",
  },
  {
    number: "۴",
    title: "اقدام مطمئن",
    text: "پیشنهادهای روشن و قابل اجرا دریافت می‌کنید و مسیر خرید، فروش یا اجاره را ادامه می‌دهید.",
  },
];

const FAQS = [
  {
    question: "مشاوره ایران ملک رایگان است؟",
    answer:
      "ثبت درخواست مشاوره و گفتگوی اولیه تلفنی رایگان است. اگر برای بازدید حضوری، ارزیابی تخصصی یا خدمات ویژه قرارداد توافق جداگانه‌ای لازم باشد، پیش از شروع کار به‌طور شفاف به شما اطلاع داده می‌شود.",
  },
  {
    question: "چقدر زود با من تماس می‌گیرید؟",
    answer:
      "درخواست‌های ثبت‌شده در روزهای کاری معمولاً کمتر از ۲۴ ساعت کاری پاسخ داده می‌شوند. اگر زمان پیشنهادی مشخص کرده باشید، کارشناس تلاش می‌کند در همان بازه با شما هماهنگ کند.",
  },
  {
    question: "مشاوره فقط برای تهران است؟",
    answer:
      "خیر. ایران ملک سراسر کشور را پوشش می‌دهد و بسته به شهر و موضوع شما، مشاوره تلفنی یا آنلاین انجام می‌شود یا برای جلسه حضوری به نزدیک‌ترین شعبه رسمی ارجاع داده می‌شوید.",
  },
  {
    question: "برای مشاوره حقوقی و سند چه اطلاعاتی لازم است؟",
    answer:
      "کافی است نوع ملک، محله، وضعیت سند (تک‌برگ، منگوله‌دار، قولنامه‌ای و...) و سوال اصلی خود را بنویسید. کارشناس در تماس اولیه مدارک لازم را دقیق‌تر راهنمایی می‌کند.",
  },
  {
    question: "آیا اطلاعات من به صورت عمومی نمایش داده می‌شود؟",
    answer:
      "خیر. نام و شماره تماس شما فقط برای هماهنگی همین مشاوره در اختیار کارشناسان ایران ملک قرار می‌گیرد و در سایت یا نزد کاربران دیگر نمایش داده نمی‌شود.",
  },
];

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function ConsultationPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const rawTopic = firstParam(params.topic);

  const [metaResult, locationsResult, branchesResult] = await Promise.all([
    serverApiOrNull<ConsultationMeta>("/consultations/meta/"),
    serverApiOrNull<LocationsResponse>("/locations/"),
    serverApiOrNull<BranchPublic[]>("/branches/"),
  ]);

  const meta = metaResult || FALLBACK_META;
  const cities = locationsResult?.cities || [];
  const branches = (branchesResult || []).slice(0, 4);
  const initialTopic = meta.topics.some((item) => item.value === rawTopic)
    ? (rawTopic as ConsultationTopic)
    : undefined;

  return (
    <>
      <PageHero
        breadcrumb={[{ label: "مشاوره تخصصی" }]}
        eyebrow="مشاوره تخصصی ایران ملک"
        title="برای تصمیم درست ملک، با کارشناسان ما مشورت کنید"
        description="خرید، فروش، رهن و اجاره، سرمایه‌گذاری یا بررسی سند؛ درخواست مشاوره خود را ثبت کنید تا کارشناس مرتبط با موضوع شما تماس بگیرد و مسیر را شفاف و مرحله‌به‌مرحله پیش ببرد."
      >
        <div className="flex flex-wrap gap-3">
          <a href="#consultation-form" className="btn-primary">
            <MessageSquareText className="h-4 w-4" />
            ثبت درخواست مشاوره
          </a>
          <Link href="/assistant" className="btn-secondary">
            <Sparkles className="h-4 w-4" />
            دستیار هوش مصنوعی
          </Link>
          <Link href="/branches" className="btn-secondary">
            <Store className="h-4 w-4" />
            شعب حضوری
          </Link>
        </div>
        <div className="mt-6 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-600">
          {[
            { icon: <Clock className="h-3.5 w-3.5 text-brand" />, label: `پاسخ‌گویی ${meta.response_time}` },
            { icon: <Headset className="h-3.5 w-3.5 text-brand" />, label: "تلفنی، حضوری یا آنلاین" },
            { icon: <ShieldCheck className="h-3.5 w-3.5 text-brand" />, label: "اطلاعات تماس محرمانه می‌ماند" },
            { icon: <MapPin className="h-3.5 w-3.5 text-brand" />, label: "پوشش سراسر ایران" },
          ].map((item) => (
            <span
              key={item.label}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/85 px-3 py-1.5 shadow-sm backdrop-blur"
            >
              {item.icon}
              {item.label}
            </span>
          ))}
        </div>
      </PageHero>

      {/* Consultation topics */}
      <section className="container-page py-12 lg:py-16">
        <div className="max-w-2xl">
          <span className="eyebrow">موضوع‌های مشاوره</span>
          <h2 className="mt-4 text-2xl font-black leading-[1.5] tracking-tight text-ink sm:text-3xl">
            در چه زمینه‌ای به مشاوره نیاز دارید؟
          </h2>
          <p className="mt-3 text-sm leading-8 text-slate-600">
            یکی از موضوع‌ها را انتخاب کنید تا فرم مشاوره با همان موضوع آماده شود؛ اگر مطمئن نیستید، موضوع «خرید ملک»
            یا «ارزیابی قیمت ملک» را انتخاب کنید و کارشناس مسیر درست را راهنمایی‌تان می‌کند.
          </p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {TOPIC_CARDS.map((item) => (
            <Link
              key={item.value}
              href={`/consultation?topic=${item.value}#consultation-form`}
              className="group rounded-2xl border border-line bg-white p-5 shadow-[0_16px_40px_-32px_rgba(16,28,44,0.5)] transition hover:-translate-y-1 hover:border-brand/25 hover:shadow-card"
            >
              <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${item.tone}`}>
                {item.icon}
              </span>
              <h3 className="mt-4 text-base font-black text-ink">{item.title}</h3>
              <p className="mt-2 text-xs leading-7 text-slate-600 sm:text-sm">{item.description}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand">
                درخواست مشاوره
                <ArrowLeft className="h-3.5 w-3.5 transition group-hover:-translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Form + contact sidebar */}
      <section className="border-y border-slate-200/70 bg-cream/60 py-12 lg:py-16">
        <div className="container-page grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-8">
            <ConsultationForm meta={meta} cities={cities} initialTopic={initialTopic} />
          </div>

          <aside className="space-y-4 lg:col-span-4">
            <div className="rounded-3xl border border-line bg-white p-5 shadow-card">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                  <Headset className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-black text-ink">تماس مستقیم با پشتیبانی</h2>
                  <p className="mt-0.5 text-[11px] text-slate-500">پاسخ‌گویی در ساعات کاری</p>
                </div>
              </div>
              <div className="mt-4 space-y-3 text-xs text-slate-600">
                <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Clock className="h-3.5 w-3.5 text-brand" />
                    زمان پاسخ‌گویی
                  </span>
                  <span className="font-bold text-ink">{meta.response_time}</span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <CalendarDays className="h-3.5 w-3.5 text-brand" />
                    ساعات کاری
                  </span>
                  <span className="font-bold text-ink">{meta.support_hours}</span>
                </div>
                <a
                  href={`tel:${meta.support_phone.replace(/[^\d+]/g, "")}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-brand/15 bg-brand-soft/60 px-3.5 py-3 text-brand transition hover:bg-brand-soft"
                >
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <Phone className="h-4 w-4" />
                    تماس تلفنی
                  </span>
                  <span dir="ltr" className="text-sm font-black">
                    {meta.support_phone}
                  </span>
                </a>
              </div>
            </div>

            {branches.length > 0 && (
              <div className="rounded-3xl border border-line bg-white p-5 shadow-card">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="inline-flex items-center gap-2 text-base font-black text-ink">
                    <Store className="h-5 w-5 text-brand" />
                    مشاوره حضوری در شعب
                  </h2>
                  <Link href="/branches" className="text-[11px] font-bold text-brand hover:underline">
                    همه شعب
                  </Link>
                </div>
                <ul className="mt-4 space-y-2.5">
                  {branches.map((branch) => (
                    <li key={branch.id}>
                      <Link
                        href={`/branches/${encodeURIComponent(branch.slug)}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 transition hover:border-brand/25 hover:bg-white"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-bold text-ink">{branch.name}</span>
                          <span className="mt-0.5 block text-[10px] text-slate-500">{branch.city_name}</span>
                        </span>
                        <span className="shrink-0 text-[10px] font-semibold text-brand">جزئیات</span>
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[11px] leading-6 text-slate-500">
                  برای جلسه حضوری، پس از ثبت درخواست، نزدیک‌ترین شعبه رسمی به شما معرفی می‌شود.
                </p>
              </div>
            )}

            <div className="rounded-3xl border border-brand/15 bg-gradient-to-br from-brand-soft via-white to-amber-50 p-5 shadow-card">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-[11px] font-bold text-white">
                <Sparkles className="h-3.5 w-3.5" />
                شاید سریع‌تر جواب بگیرید
              </span>
              <h2 className="mt-3 text-base font-black leading-7 text-ink">
                دنبال ملک خاصی هستید؟ اول از دستیار هوش مصنوعی بپرسید
              </h2>
              <p className="mt-2 text-xs leading-7 text-slate-600">
                اگر سوال شما «خانه‌ای نزدیک مدرسه» یا «آپارتمان سرمایه‌گذاری زیر ۱۰ میلیارد» است، دستیار هوش مصنوعی
                می‌تواند در چند ثانیه آگهی‌های مناسب را پیدا کند.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link href="/assistant" className="btn-primary !px-4 !py-2.5 !text-xs">
                  <Sparkles className="h-3.5 w-3.5" />
                  پرسش از دستیار
                </Link>
                <Link href="/search" className="btn-secondary !px-4 !py-2.5 !text-xs">
                  جستجوی ملک
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* Process */}
      <section className="container-page py-12 lg:py-16">
        <div className="max-w-2xl">
          <span className="eyebrow">مسیر مشاوره</span>
          <h2 className="mt-4 text-2xl font-black leading-[1.5] tracking-tight text-ink sm:text-3xl">
            از ثبت درخواست تا تصمیم مطمئن، در چهار قدم
          </h2>
          <p className="mt-3 text-sm leading-8 text-slate-600">
            فرآیند مشاوره ساده و شفاف است؛ در هر مرحله می‌دانید چه اتفاقی می‌افتد و قدم بعدی چیست.
          </p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => (
            <div
              key={step.number}
              className="relative rounded-2xl border border-line bg-white p-5 shadow-[0_16px_40px_-32px_rgba(16,28,44,0.5)]"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-sm font-black text-white">
                {step.number}
              </span>
              <h3 className="mt-4 text-base font-black text-ink">{step.title}</h3>
              <p className="mt-2 text-xs leading-7 text-slate-600">{step.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <BadgeCheck className="h-4 w-4 shrink-0" />
          مشاوره فقط راهنمایی است؛ پیش از هرگونه پرداخت، ملک را حضوری بازدید کنید و مدارک را بررسی کنید.
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-slate-200/70 bg-cream/60 py-12 lg:py-16">
        <div className="container-page grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <span className="eyebrow">پرسش‌های متداول</span>
            <h2 className="mt-4 text-2xl font-black leading-[1.5] tracking-tight text-ink sm:text-3xl">
              سوال‌های رایج درباره مشاوره
            </h2>
            <p className="mt-3 text-sm leading-8 text-slate-600">
              اگر پاسخ سوال‌تان را پیدا نکردید، در فرم همین صفحه درخواست‌تان را بنویسید یا با دفتر مرکزی تماس بگیرید.
            </p>
            <Link href="/faq" className="btn-secondary mt-5">
              همه پرسش‌های متداول
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
          <div className="space-y-3 lg:col-span-8">
            {FAQS.map((item) => (
              <details
                key={item.question}
                className="group rounded-2xl border border-line bg-white px-4 py-3.5 shadow-[0_12px_34px_-30px_rgba(16,28,44,0.45)] [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-ink">
                  <span className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
                      <MessageSquareText className="h-3.5 w-3.5" />
                    </span>
                    {item.question}
                  </span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition group-open:rotate-180" />
                </summary>
                <p className="mt-3 pr-9 text-xs leading-7 text-slate-600 sm:text-sm">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-page py-12 lg:py-16">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-ink via-slate-900 to-brand p-6 text-white sm:p-8 lg:p-10">
          <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-amber-400/20 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold ring-1 ring-white/20">
                <CheckCircle2 className="h-3.5 w-3.5" />
                تصمیم بهتر با مشاوره تخصصی
              </span>
              <h2 className="mt-4 text-2xl font-black leading-[1.5] sm:text-3xl">
                هنوز مطمئن نیستید از کجا شروع کنید؟
              </h2>
              <p className="mt-3 text-sm leading-8 text-white/75">
                درخواست مشاوره‌تان را ثبت کنید یا همین حالا آگهی‌های فعال سراسر ایران را مرور کنید؛ کارشناسان ایران
                ملک تا رسیدن به تصمیم درست همراه شما هستند.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <a
                href="#consultation-form"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-black text-ink transition hover:bg-cream"
              >
                <MessageSquareText className="h-4 w-4 text-brand" />
                ثبت درخواست مشاوره
              </a>
              <Link
                href="/search"
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-5 py-3 text-sm font-bold text-white ring-1 ring-white/25 transition hover:bg-white/15"
              >
                <Building2 className="h-4 w-4" />
                جستجوی ملک
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
