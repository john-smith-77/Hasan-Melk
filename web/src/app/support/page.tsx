import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Clock,
  Flag,
  Headset,
  LifeBuoy,
  Lightbulb,
  Mail,
  MessageSquareText,
  Phone,
  PhoneCall,
  ShieldCheck,
  UserRound,
  Wrench,
} from "lucide-react";

import { PageHero } from "@/components/page-hero";
import { SupportForm } from "@/components/support/support-form";
import { SupportTracker } from "@/components/support/support-tracker";
import { serverApiOrNull } from "@/lib/api";
import {
  SUPPORT_CATEGORY_LABEL,
  SUPPORT_STATUS_LABEL,
} from "@/lib/constants";
import type {
  SupportCategory,
  SupportMeta,
  SupportStatus,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "پشتیبانی و ثبت تیکت",
  description:
    "مرکز پشتیبانی ایران ملک؛ ثبت تیکت برای مشکلات حساب کاربری، آگهی، آژانس، گزارش تخلف و مشکلات فنی، پیگیری آنلاین وضعیت تیکت با کد اختصاصی و راه‌های تماس مستقیم با تیم پشتیبانی.",
  alternates: { canonical: "/support" },
  openGraph: {
    type: "website",
    title: "پشتیبانی و ثبت تیکت | ایران ملک",
    description:
      "پرسش یا مشکلی دارید؟ تیکت پشتیبانی ثبت کنید، وضعیت آن را با کد پیگیری ببینید یا با تیم پشتیبانی ایران ملک تماس بگیرید.",
    url: "/support",
  },
};

const FALLBACK_META: SupportMeta = {
  categories: Object.entries(SUPPORT_CATEGORY_LABEL).map(([value, label]) => ({
    value: value as SupportCategory,
    label,
  })),
  statuses: Object.entries(SUPPORT_STATUS_LABEL).map(([value, label]) => ({
    value: value as SupportStatus,
    label,
  })),
  response_time: "حداکثر ۱ روز کاری",
  support_hours: "شنبه تا چهارشنبه ۹ تا ۱۷، پنجشنبه ۹ تا ۱۳",
  support_phone: "021-91000000",
  support_email: "support@iranmalek.ir",
};

const CATEGORY_ICONS: Record<SupportCategory, React.ReactNode> = {
  account: <UserRound className="h-5 w-5" />,
  listing: <Building2 className="h-5 w-5" />,
  agency: <BadgeCheck className="h-5 w-5" />,
  consultation: <Headset className="h-5 w-5" />,
  report: <Flag className="h-5 w-5" />,
  technical: <Wrench className="h-5 w-5" />,
  suggestion: <Lightbulb className="h-5 w-5" />,
  other: <CircleHelp className="h-5 w-5" />,
};

const CATEGORY_TONES: Record<SupportCategory, string> = {
  account: "bg-sky-50 text-sky-700",
  listing: "bg-emerald-50 text-emerald-700",
  agency: "bg-violet-50 text-violet-700",
  consultation: "bg-amber-50 text-amber-700",
  report: "bg-rose-50 text-rose-700",
  technical: "bg-slate-100 text-slate-700",
  suggestion: "bg-teal-50 text-teal-700",
  other: "bg-brand-soft text-brand",
};

const CATEGORY_DESCRIPTIONS: Record<SupportCategory, string> = {
  account: "ورود با کد یک‌بارمصرف، ویرایش پروفایل و دسترسی به حساب کاربری.",
  listing: "ثبت، ویرایش، تأیید، تمدید، بایگانی یا حذف آگهی ملک.",
  agency: "ثبت آژانس، بارگذاری پروانه کسب و بررسی وضعیت تأیید.",
  consultation: "پیگیری درخواست مشاوره یا راهنمایی درباره روند آن.",
  report: "اعلام آگهی تکراری، غیرواقعی، نامناسب یا مشکل‌دار.",
  technical: "خطا در نمایش صفحه، جستجو، نقشه یا بارگذاری تصاویر.",
  suggestion: "ایده یا پیشنهادی برای بهتر شدن تجربه استفاده از ایران ملک.",
  other: "هر پرسش یا موضوعی که در دسته‌های بالا قرار نمی‌گیرد.",
};

const STEPS = [
  {
    number: "۱",
    title: "ثبت تیکت",
    text: "موضوع را انتخاب کنید و مشکل یا پرسش خود را با جزئیات کامل در فرم بنویسید.",
  },
  {
    number: "۲",
    title: "دسته‌بندی و ارجاع",
    text: "تیکت شما بر اساس موضوع به کارشناس همان حوزه ارجاع داده می‌شود.",
  },
  {
    number: "۳",
    title: "بررسی و اقدام",
    text: "کارشناس مشکل را بررسی می‌کند، راهنمایی لازم را می‌دهد و اقدام مناسب را انجام می‌دهد.",
  },
  {
    number: "۴",
    title: "اعلام نتیجه",
    text: "وضعیت تیکت به‌روزرسانی می‌شود و می‌توانید آن را با کد پیگیری ببینید.",
  },
];

const SUPPORT_FAQS = [
  {
    question: "چقدر طول می‌کشد تا به تیکت من پاسخ داده شود؟",
    answer:
      "تیکت‌ها در روزهای کاری بررسی می‌شوند و زمان پاسخ‌گویی معمولاً حداکثر یک روز کاری است. برای موضوع‌های فوری مثل گزارش آگهی متخلف یا اختلال سایت، تیم پشتیبانی تلاش می‌کند سریع‌تر رسیدگی کند.",
  },
  {
    question: "کد پیگیری تیکت چیست و کجا استفاده می‌شود؟",
    answer:
      "پس از ثبت تیکت، یک کد یکتا با فرمت SUP-XXXXXX صادر می‌شود. با این کد و شماره موبایلی که ثبت کرده‌اید می‌توانید در بخش «پیگیری تیکت» همین صفحه، آخرین وضعیت تیکت را ببینید. لطفاً کد را تا پایان رسیدگی نزد خود نگه دارید.",
  },
  {
    question: "اگر مشکل فوری دارم چه کنم؟",
    answer:
      "اگر موضوع فوری است، در ساعات کاری با شماره پشتیبانی تماس بگیرید. برای گزارش یک آگهی متخلف یا مشکوک، سریع‌ترین راه استفاده از دکمه «گزارش این آگهی» در صفحه همان آگهی است تا گزارش همراه با جزئیات برای تیم بررسی ثبت شود.",
  },
  {
    question: "آیا می‌توانم تیکتی را که ثبت کرده‌ام ویرایش کنم یا پاسخ دهم؟",
    answer:
      "امکان ویرایش مستقیم تیکت از سایت وجود ندارد. اگر اطلاعات تکمیلی دارید یا موضوع تغییر کرده است، یک تیکت جدید با ارجاع به کد پیگیری قبلی ثبت کنید یا در تماس تلفنی کد پیگیری را اعلام کنید تا کارشناس سابقه را ببیند.",
  },
  {
    question: "اطلاعات تماس من در تیکت پشتیبانی محرمانه می‌ماند؟",
    answer:
      "بله. نام و شماره تماس شما فقط در اختیار تیم پشتیبانی ایران ملک قرار می‌گیرد و برای هماهنگی و پاسخ به همین تیکت استفاده می‌شود. این اطلاعات در سایت یا نزد سایر کاربران نمایش داده نمی‌شود.",
  },
];

const QUICK_LINKS = [
  {
    href: "/faq",
    icon: <BookOpen className="h-4 w-4" />,
    title: "پرسش‌های متداول",
    hint: "پاسخ پرسش‌های رایج کاربران",
  },
  {
    href: "/dashboard/listings/new",
    icon: <Building2 className="h-4 w-4" />,
    title: "ثبت آگهی ملک",
    hint: "شروع ثبت رایگان آگهی",
  },
  {
    href: "/dashboard/agency",
    icon: <BadgeCheck className="h-4 w-4" />,
    title: "ثبت آژانس",
    hint: "بارگذاری پروانه کسب",
  },
  {
    href: "/privacy",
    icon: <ShieldCheck className="h-4 w-4" />,
    title: "حریم خصوصی",
    hint: "نحوه نگهداری اطلاعات شما",
  },
];

function firstParam(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function SupportPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const rawCategory = firstParam(params.category);
  const metaResult = await serverApiOrNull<SupportMeta>("/support/meta/");
  const meta = metaResult || FALLBACK_META;
  const initialCategory = meta.categories.some((item) => item.value === rawCategory)
    ? (rawCategory as SupportCategory)
    : undefined;

  return (
    <>
      <PageHero
        breadcrumb={[{ label: "پشتیبانی" }]}
        eyebrow="مرکز پشتیبانی ایران ملک"
        title="هر سؤال یا مشکلی دارید، ما کنار شما هستیم"
        description="برای مشکلات حساب کاربری، ثبت و مدیریت آگهی، تأیید آژانس، گزارش تخلف، اختلال سایت یا هر موضوع دیگر تیکت ثبت کنید؛ وضعیت تیکت را با کد پیگیری ببینید یا در ساعات کاری با پشتیبانی تماس بگیرید."
      >
        <div className="flex flex-wrap gap-3">
          <a href="#support-form" className="btn-primary">
            <LifeBuoy className="h-4 w-4" />
            ثبت تیکت پشتیبانی
          </a>
          <a href={`tel:${meta.support_phone.replace(/[^\d+]/g, "")}`} className="btn-secondary">
            <Phone className="h-4 w-4" />
            تماس تلفنی
          </a>
          <Link href="/faq" className="btn-secondary">
            <BookOpen className="h-4 w-4" />
            پرسش‌های متداول
          </Link>
        </div>
        <div className="mt-6 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-600">
          {[
            { icon: <Clock className="h-3.5 w-3.5 text-teal-600" />, label: `پاسخ‌گویی ${meta.response_time}` },
            { icon: <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />, label: "ثبت تیکت بدون نیاز به ورود" },
            { icon: <SearchIcon />, label: "پیگیری آنلاین با کد اختصاصی" },
            { icon: <LifeBuoy className="h-3.5 w-3.5 text-teal-600" />, label: "اطلاعات تماس محرمانه می‌ماند" },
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

      {/* Categories */}
      <section className="container-page py-12 lg:py-16">
        <div className="max-w-2xl">
          <span className="eyebrow">دسته‌بندی پشتیبانی</span>
          <h2 className="mt-4 text-2xl font-black leading-[1.5] tracking-tight text-ink sm:text-3xl">
            راهنمای سریع؛ موضوع خود را انتخاب کنید
          </h2>
          <p className="mt-3 text-sm leading-8 text-slate-600">
            موضوع موردنظر خود را انتخاب کنید تا فرم ثبت تیکت با همان دسته‌بندی آماده شود. اگر دسته مناسبی پیدا نکردید،
            «سایر موضوع‌ها» را انتخاب کنید و در توضیحات، مشکل را کامل‌تر بنویسید.
          </p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {meta.categories.map((item) => (
            <Link
              key={item.value}
              href={`/support?category=${item.value}#support-form`}
              className="group rounded-2xl border border-line bg-white p-5 shadow-[0_16px_40px_-32px_rgba(16,28,44,0.5)] transition hover:-translate-y-1 hover:border-teal-300 hover:shadow-card"
            >
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                  CATEGORY_TONES[item.value] || "bg-slate-100 text-slate-700"
                }`}
              >
                {CATEGORY_ICONS[item.value] || <CircleHelp className="h-5 w-5" />}
              </span>
              <h3 className="mt-4 text-sm font-black text-ink sm:text-base">{item.label}</h3>
              <p className="mt-2 text-xs leading-7 text-slate-600">
                {CATEGORY_DESCRIPTIONS[item.value] || "ثبت درخواست پشتیبانی برای این موضوع."}
              </p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-teal-600">
                ثبت تیکت
                <ArrowLeft className="h-3.5 w-3.5 transition group-hover:-translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Form + sidebar */}
      <section className="border-y border-slate-200/70 bg-cream/60 py-12 lg:py-16">
        <div className="container-page grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-8">
            <SupportForm meta={meta} initialCategory={initialCategory} />
          </div>

          <aside className="space-y-4 lg:col-span-4">
            <div className="rounded-3xl border border-line bg-white p-5 shadow-card">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                  <PhoneCall className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-black text-ink">تماس مستقیم با پشتیبانی</h2>
                  <p className="mt-0.5 text-[11px] text-slate-500">در ساعات کاری پاسخ‌گوی شما هستیم</p>
                </div>
              </div>
              <div className="mt-4 space-y-3 text-xs text-slate-600">
                <div className="flex items-start justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" />
                    ساعات پاسخ‌گویی
                  </span>
                  <span className="text-left font-bold leading-5 text-ink">{meta.support_hours}</span>
                </div>
                <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5">
                  <span className="inline-flex items-center gap-1.5 font-medium">
                    <LifeBuoy className="h-3.5 w-3.5 text-teal-600" />
                    زمان پاسخ به تیکت
                  </span>
                  <span className="font-bold text-ink">{meta.response_time}</span>
                </div>
                <a
                  href={`tel:${meta.support_phone.replace(/[^\d+]/g, "")}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-teal-500/15 bg-teal-50/60 px-3.5 py-3 text-teal-700 transition hover:bg-teal-50"
                >
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <Phone className="h-4 w-4" />
                    تماس تلفنی
                  </span>
                  <span dir="ltr" className="text-sm font-black">
                    {meta.support_phone}
                  </span>
                </a>
                <a
                  href={`mailto:${meta.support_email}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-slate-700 transition hover:border-teal-200 hover:bg-teal-50/40"
                >
                  <span className="inline-flex items-center gap-1.5 font-bold">
                    <Mail className="h-4 w-4 text-teal-600" />
                    ارسال ایمیل
                  </span>
                  <span dir="ltr" className="text-[11px] font-black">
                    {meta.support_email}
                  </span>
                </a>
              </div>
              <p className="mt-3 text-[11px] leading-6 text-slate-500">
                برای پیگیری سریع‌تر، کد پیگیری تیکت یا شماره موبایل ثبت‌شده را همراه داشته باشید.
              </p>
            </div>

            <div className="rounded-3xl border border-line bg-white p-5 shadow-card">
              <h2 className="inline-flex items-center gap-2 text-base font-black text-ink">
                <BookOpen className="h-5 w-5 text-teal-600" />
                دسترسی‌های سریع
              </h2>
              <div className="mt-4 grid gap-2.5">
                {QUICK_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 transition hover:border-teal-200 hover:bg-white"
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-teal-600 ring-1 ring-slate-200">
                        {item.icon}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-bold text-ink">{item.title}</span>
                        <span className="mt-0.5 block truncate text-[10px] text-slate-500">{item.hint}</span>
                      </span>
                    </span>
                    <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-brand/15 bg-gradient-to-br from-brand-soft via-white to-amber-50 p-5 shadow-card">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand px-3 py-1 text-[11px] font-bold text-white">
                <Headset className="h-3.5 w-3.5" />
                مشاوره تخصصی ملک
              </span>
              <h2 className="mt-3 text-base font-black leading-7 text-ink">
                درباره خرید، فروش یا اجاره ملک سؤال دارید؟
              </h2>
              <p className="mt-2 text-xs leading-7 text-slate-600">
                برای راهنمایی کارشناسی درباره قیمت، سند، سرمایه‌گذاری یا انتخاب ملک، درخواست مشاوره تخصصی ثبت کنید تا
                کارشناس ایران ملک با شما تماس بگیرد.
              </p>
              <Link href="/consultation" className="btn-primary mt-4 !px-4 !py-2.5 !text-xs">
                <Headset className="h-3.5 w-3.5" />
                درخواست مشاوره تخصصی
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {/* Ticket tracking */}
      <section id="track-ticket" className="container-page scroll-mt-24 py-12 lg:py-16">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-ink via-slate-900 to-teal-700 p-6 text-white sm:p-8 lg:p-10">
          <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full bg-teal-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 right-1/3 h-56 w-56 rounded-full bg-amber-400/10 blur-3xl" />
          <div className="relative grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold ring-1 ring-white/20">
                <SearchIcon />
                پیگیری آنلاین تیکت
              </span>
              <h2 className="mt-4 text-2xl font-black leading-[1.5] tracking-tight sm:text-3xl">
                وضعیت تیکت خود را پیگیری کنید
              </h2>
              <p className="mt-3 text-sm leading-8 text-white/75">
                کد پیگیری صادرشده پس از ثبت تیکت و شماره موبایلی که وارد کرده‌اید را در فرم روبه‌رو وارد کنید تا آخرین
                وضعیت رسیدگی و زمان ثبت را ببینید.
              </p>
              <ul className="mt-5 space-y-2.5 text-xs text-white/80">
                {[
                  "کد پیگیری با فرمت SUP-XXXXXX است.",
                  "شماره موبایل باید همان شماره ثبت‌شده در تیکت باشد.",
                  "برای تغییر وضعیت یا اطلاعات، تیم پشتیبانی با شما تماس می‌گیرد.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:col-span-7">
              <SupportTracker />
            </div>
          </div>
        </div>
      </section>

      {/* Process */}
      <section className="container-page pb-12 lg:pb-16">
        <div className="max-w-2xl">
          <span className="eyebrow">مسیر رسیدگی</span>
          <h2 className="mt-4 text-2xl font-black leading-[1.5] tracking-tight text-ink sm:text-3xl">
            از ثبت تیکت تا اعلام نتیجه، در چهار قدم
          </h2>
          <p className="mt-3 text-sm leading-8 text-slate-600">
            فرآیند پشتیبانی ساده و شفاف است؛ در هر مرحله می‌دانید تیکت شما کجاست و قدم بعدی چیست.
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
        <div className="mt-6 flex flex-wrap items-center gap-2.5 rounded-2xl border border-teal-200 bg-teal-50 px-4 py-3 text-xs font-semibold text-teal-800">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          ایران ملک هرگز از طریق پیامک یا تلفن درخواست رمز عبور، کد یک‌بارمصرف یا اطلاعات کارت بانکی نمی‌کند.
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-slate-200/70 bg-cream/60 py-12 lg:py-16">
        <div className="container-page grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <span className="eyebrow">پرسش‌های متداول پشتیبانی</span>
            <h2 className="mt-4 text-2xl font-black leading-[1.5] tracking-tight text-ink sm:text-3xl">
              سؤال‌های رایج درباره پشتیبانی
            </h2>
            <p className="mt-3 text-sm leading-8 text-slate-600">
              اگر پاسخ سؤال‌تان را پیدا نکردید، در همین صفحه تیکت ثبت کنید یا با دفتر پشتیبانی تماس بگیرید. راهنمای کامل
              کاربران نیز در صفحه پرسش‌های متداول در دسترس است.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link href="/faq" className="btn-secondary">
                همه پرسش‌های متداول
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <Link href="/contact" className="btn-secondary">
                تماس با ما
              </Link>
            </div>
          </div>
          <div className="space-y-3 lg:col-span-8">
            {SUPPORT_FAQS.map((item) => (
              <details
                key={item.question}
                className="group rounded-2xl border border-line bg-white px-4 py-3.5 shadow-[0_12px_34px_-30px_rgba(16,28,44,0.45)] [&_summary::-webkit-details-marker]:hidden"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-sm font-bold text-ink">
                  <span className="flex items-center gap-2">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-600">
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
        <div className="relative overflow-hidden rounded-3xl border border-line bg-gradient-to-l from-cream via-white to-teal-50/70 p-6 shadow-[0_18px_50px_-34px_rgba(16,28,44,0.55)] sm:p-8 lg:p-10">
          <div className="pointer-events-none absolute -left-16 -bottom-20 h-56 w-56 rounded-full bg-teal-200/30 blur-3xl" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-600 px-3 py-1 text-[11px] font-bold text-white">
                <LifeBuoy className="h-3.5 w-3.5" />
                پشتیبانی ایران ملک
              </span>
              <h2 className="mt-4 text-2xl font-black leading-[1.5] tracking-tight text-ink sm:text-3xl">
                هنوز مشکل‌تان حل نشده است؟
              </h2>
              <p className="mt-3 text-sm leading-8 text-slate-600">
                تیکت جدید ثبت کنید یا در ساعات کاری با تیم پشتیبانی تماس بگیرید؛ برای انتخاب ملک و تصمیم‌های مرتبط با
                خرید، فروش و اجاره هم می‌توانید از مشاوره تخصصی ایران ملک استفاده کنید.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2.5">
              <a href="#support-form" className="btn-primary">
                <LifeBuoy className="h-4 w-4" />
                ثبت تیکت جدید
              </a>
              <Link href="/consultation" className="btn-secondary">
                <Headset className="h-4 w-4" />
                مشاوره تخصصی
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function SearchIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="h-3.5 w-3.5 text-teal-500"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}
