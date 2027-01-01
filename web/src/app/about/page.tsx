import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BadgeCheck,
  Building2,
  EyeOff,
  Flag,
  HeartHandshake,
  Home as HomeIcon,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
} from "lucide-react";

import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = {
  title: "درباره ایران ملک",
  description:
    "ایران ملک پلتفرم تخصصی خرید، فروش، رهن و اجاره مسکن در سراسر ایران است؛ با شعب حضوری رسمی، آگهی‌های بررسی‌شده، آژانس‌های دارای پروانه و حفظ حریم خصوصی مالکان.",
};

const VALUES = [
  {
    icon: <ShieldCheck className="h-5 w-5" />,
    title: "بررسی پیش از انتشار",
    text: "هر آگهی پیش از انتشار توسط تیم بررسی محتوا بازبینی می‌شود تا اطلاعات نادرست، تکراری یا گمراه‌کننده حذف شود.",
  },
  {
    icon: <BadgeCheck className="h-5 w-5" />,
    title: "اعتبار آژانس‌ها",
    text: "پروانه کسب آژانس‌ها را بررسی می‌کنیم و فقط آژانس‌های دارای پروانه تأییدشده نشان اعتماد می‌گیرند.",
  },
  {
    icon: <EyeOff className="h-5 w-5" />,
    title: "حریم خصوصی واقعی",
    text: "شماره تماس و نشانی دقیق مالکان به‌صورت عمومی نمایش داده نمی‌شود؛ موقعیت ملک روی نقشه نیز تقریبی است.",
  },
  {
    icon: <Flag className="h-5 w-5" />,
    title: "پاسخ سریع به گزارش‌ها",
    text: "آگهی مشکوک را با یک کلیک گزارش دهید؛ تیم بررسی گزارش‌ها را بررسی و در صورت نیاز آگهی را بایگانی می‌کند.",
  },
  {
    icon: <HeartHandshake className="h-5 w-5" />,
    title: "شفافیت در قیمت",
    text: "قیمت فروش، ودیعه، اجاره ماهانه و قیمت هر متر به‌روشنی نمایش داده می‌شود تا مقایسه آگهی‌ها ساده باشد.",
  },
  {
    icon: <Users className="h-5 w-5" />,
    title: "شعب رسمی، مالک مستقیم و آژانس",
    text: "علاوه بر شعب حضوری ایران ملک، مالکان مستقیم و آژانس‌های دارای پروانه نیز می‌توانند آگهی ثبت کنند؛ انتخاب با شماست.",
  },
];

const STEPS = [
  {
    number: "۱",
    title: "جستجو و فیلتر",
    text: "بر اساس نوع معامله، منطقه، محله، بودجه، متراژ و امکانات، آگهی‌های مناسب را پیدا کنید.",
  },
  {
    number: "۲",
    title: "بررسی جزئیات",
    text: "تصاویر، مشخصات، امکانات و موقعیت تقریبی ملک را ببینید و آگهی‌های مورد علاقه را ذخیره کنید.",
  },
  {
    number: "۳",
    title: "ثبت درخواست بازدید",
    text: "درخواست تماس یا بازدید بفرستید؛ شماره شما فقط برای آگهی‌دهنده نمایش داده می‌شود.",
  },
  {
    number: "۴",
    title: "بازدید حضوری و معامله",
    text: "ملک را حضوری بازدید کنید، مدارک را بررسی کنید و معامله را با خیال راحت نهایی کنید.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        breadcrumb={[{ label: "درباره ما" }]}
        eyebrow="درباره ایران ملک"
        title="خانه‌ی بعدی‌ات را با خیال راحت پیدا کن"
        description="ایران ملک یک پلتفرم تخصصی مسکن در سراسر ایران است که خرید، فروش، رهن و اجاره را ساده، شفاف و قابل اعتماد می‌کند. ما علاوه بر معرفی مالکان و آژانس‌های دارای پروانه، از طریق دفتر مرکزی و شعب حضوری رسمی خودمان نیز مستقیم خانه، زمین و ملک تجاری می‌فروشیم، رهن می‌دهیم و اجاره می‌دهیم."
      >
        <div className="flex flex-wrap gap-3">
          <Link href="/search" className="btn-primary">
            <Search className="h-4 w-4" />
            شروع جستجوی ملک
          </Link>
          <Link href="/branches" className="btn-secondary">
            <Store className="h-4 w-4" />
            شعب حضوری
          </Link>
          <Link href="/dashboard/listings/new" className="btn-secondary">
            ثبت آگهی ملک
          </Link>
        </div>
      </PageHero>

      <section className="container-page py-12 lg:py-16">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: <HomeIcon className="h-6 w-6" />,
              title: "برای متقاضیان ملک",
              text: "جستجوی پیشرفته با فیلترهای دقیق، نقشه موقعیت تقریبی، ذخیره آگهی‌ها و جستجوها و ثبت درخواست بازدید بدون افشای شماره تماس.",
            },
            {
              icon: <Building2 className="h-6 w-6" />,
              title: "برای مالکان",
              text: "ثبت رایگان آگهی در چند دقیقه، مدیریت تصاویر و اطلاعات، دریافت درخواست‌های تماس و بازدید در پنل کاربری و تمدید آگهی پس از انقضا.",
            },
            {
              icon: <Store className="h-6 w-6" />,
              title: "شعبه‌های حضوری ایران ملک",
              text: "دفتر مرکزی و شعبه‌های رسمی ما مستقیم خانه، زمین و ملک تجاری می‌فروشند، رهن و اجاره می‌دهند و مشاوره حضوری ارائه می‌کنند.",
            },
            {
              icon: <Sparkles className="h-6 w-6" />,
              title: "برای آژانس‌های همکار",
              text: "پروفایل اختصاصی آژانس، نمایش نشان پروانه تأییدشده و انتشار آگهی‌ها با مدیریت کامل در پنل کاربری.",
            },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-line bg-white p-6 shadow-[0_16px_40px_-32px_rgba(16,28,44,0.5)]">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                {item.icon}
              </span>
              <h2 className="mt-5 text-lg font-black text-ink">{item.title}</h2>
              <p className="mt-2.5 text-sm leading-8 text-slate-600">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200/70 bg-cream/60 py-12 lg:py-16">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <span className="eyebrow">اصول ما</span>
            <h2 className="mt-3 text-2xl font-black tracking-tight text-ink sm:text-3xl">
              اعتماد، پایه‌ی هر خانه‌ی خوب است
            </h2>
            <p className="mt-3 text-sm leading-8 text-slate-600">
              بازار مسکن پر از اطلاعات ناقص و آگهی‌های تکراری است. ما چند اصل ساده را جدی می‌گیریم تا تجربه‌ای
              امن‌تر برای هر دو طرف معامله بسازیم.
            </p>
          </div>

          <div className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {VALUES.map((item) => (
              <div key={item.title} className="rounded-2xl border border-line bg-white p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-white">
                  {item.icon}
                </span>
                <h3 className="mt-4 text-base font-black text-ink">{item.title}</h3>
                <p className="mt-2 text-sm leading-8 text-slate-600">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-12 lg:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="eyebrow">مسیر شما</span>
          <h2 className="mt-3 text-2xl font-black tracking-tight text-ink sm:text-3xl">
            از جستجو تا بازدید، در چهار قدم
          </h2>
        </div>
        <ol className="mt-9 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => (
            <li key={step.number} className="relative rounded-2xl border border-line bg-white p-5 shadow-[0_16px_40px_-32px_rgba(16,28,44,0.45)]">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand text-lg font-black text-white">
                {step.number}
              </span>
              <h3 className="mt-4 text-base font-black text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-8 text-slate-600">{step.text}</p>
            </li>
          ))}
        </ol>

        <div className="mt-12 rounded-[2rem] bg-ink px-6 py-9 text-white sm:px-10">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-xl font-black sm:text-2xl">آماده‌اید ملک خود را معرفی کنید؟</h2>
              <p className="mt-2 max-w-xl text-sm leading-8 text-white/65">
                ثبت آگهی رایگان است و پس از تأیید تیم بررسی، آگهی شما در معرض دید متقاضیان قرار می‌گیرد.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/dashboard/listings/new" className="btn-primary">
                ثبت آگهی ملک
                <ArrowLeft className="h-4 w-4" />
              </Link>
              <Link href="/faq" className="inline-flex items-center justify-center rounded-xl border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10">
                سؤالات متداول
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
