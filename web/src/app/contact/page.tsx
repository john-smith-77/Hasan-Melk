import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Clock,
  LifeBuoy,
  Mail,
  MapPin,
  MessageSquareText,
  PhoneCall,
  ShieldAlert,
  Store,
} from "lucide-react";

import { PageHero } from "@/components/page-hero";

export const metadata: Metadata = {
  title: "تماس با ما",
  description: "راه‌های ارتباط با پشتیبانی ایران ملک برای پرسش‌ها، گزارش تخلف، همکاری آژانس‌ها و درخواست‌های مربوط به حریم خصوصی.",
};

export default function ContactPage() {
  return (
    <>
      <PageHero
        breadcrumb={[{ label: "تماس با ما" }]}
        eyebrow="پشتیبانی"
        title="با تیم ایران ملک در ارتباط باشید"
        description="برای پرسش درباره ثبت آگهی، تأیید آژانس، گزارش تخلف یا هر موضوع دیگر، از یکی از راه‌های زیر با ما تماس بگیرید. برای پاسخ سریع‌تر، ابتدا بخش سؤالات متداول را ببینید."
      />

      <div className="container-page py-10 lg:py-14">
        <div className="grid gap-5 md:grid-cols-3">
          <div className="rounded-2xl border border-line bg-white p-6 shadow-[0_16px_40px_-32px_rgba(16,28,44,0.5)]">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
              <PhoneCall className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-base font-black text-ink">تلفن پشتیبانی</h2>
            <p className="mt-2 text-sm leading-8 text-slate-600">
              شنبه تا چهارشنبه، از ساعت ۹ تا ۱۷ برای راهنمایی در ثبت آگهی و پیگیری درخواست‌ها پاسخگوی شما هستیم.
            </p>
            <a href="tel:02191000000" className="mt-4 inline-flex items-center gap-2 text-base font-black text-brand" dir="ltr">
              ۰۲۱-۹۱۰۰-۰۰۰۰
            </a>
          </div>

          <div className="rounded-2xl border border-line bg-white p-6 shadow-[0_16px_40px_-32px_rgba(16,28,44,0.5)]">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-700">
              <Mail className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-base font-black text-ink">ایمیل</h2>
            <p className="mt-2 text-sm leading-8 text-slate-600">
              برای ارسال مستندات، درخواست‌های حقوقی یا موضوعات مربوط به حریم خصوصی از ایمیل استفاده کنید. پاسخ حداکثر
              طی دو روز کاری داده می‌شود.
            </p>
            <a href="mailto:support@iranmalek.ir" className="mt-4 inline-flex items-center gap-2 text-sm font-black text-ink" dir="ltr">
              support@iranmalek.ir
            </a>
          </div>

          <div className="rounded-2xl border border-line bg-white p-6 shadow-[0_16px_40px_-32px_rgba(16,28,44,0.5)]">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
              <Clock className="h-6 w-6" />
            </span>
            <h2 className="mt-4 text-base font-black text-ink">ساعات پاسخ‌گویی</h2>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li className="flex items-center justify-between gap-2 border-b border-dashed border-slate-200 pb-2">
                <span>شنبه تا چهارشنبه</span>
                <span className="font-bold text-ink">۹:۰۰ تا ۱۷:۰۰</span>
              </li>
              <li className="flex items-center justify-between gap-2 border-b border-dashed border-slate-200 pb-2">
                <span>پنجشنبه</span>
                <span className="font-bold text-ink">۹:۰۰ تا ۱۳:۰۰</span>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>جمعه</span>
                <span className="font-bold text-slate-400">تعطیل</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          <div id="report" className="scroll-mt-28 rounded-2xl border border-rose-100 bg-brand-soft p-6 sm:p-7">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand text-white">
              <ShieldAlert className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-lg font-black text-ink">گزارش آگهی متخلف یا مشکوک</h2>
            <p className="mt-2 text-sm leading-8 text-slate-600">
              سریع‌ترین راه گزارش یک آگهی، استفاده از دکمه «گزارش این آگهی» در پایین صفحه همان آگهی است. گزارش شما
              همراه با جزئیات آگهی مستقیماً برای تیم بررسی ثبت می‌شود.
            </p>
            <Link href="/search" className="btn-primary mt-4">
              پیدا کردن آگهی و ثبت گزارش
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-2xl border border-line bg-white p-6 sm:p-7">
            <h2 className="text-lg font-black text-ink">راه‌های سریع‌تر</h2>
            <Link
              href="/support"
              className="mt-4 flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50/60 p-4 transition hover:border-teal-300 hover:bg-teal-50"
            >
              <LifeBuoy className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
              <span>
                <span className="block text-sm font-bold text-ink">مرکز پشتیبانی و ثبت تیکت</span>
                <span className="mt-1 block text-xs leading-6 text-slate-600">
                  ثبت تیکت با کد پیگیری اختصاصی، پیگیری آنلاین وضعیت و دسته‌بندی موضوعی مشکلات
                </span>
              </span>
            </Link>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Link
                href="/faq"
                className="group flex items-start gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-brand/30 hover:bg-brand-soft/40"
              >
                <BookOpen className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                <span>
                  <span className="block text-sm font-bold text-ink">سؤالات متداول</span>
                  <span className="mt-1 block text-xs leading-6 text-slate-500">پاسخ پرسش‌های رایج کاربران</span>
                </span>
              </Link>
              <Link
                href="/dashboard/listings/new"
                className="group flex items-start gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-brand/30 hover:bg-brand-soft/40"
              >
                <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                <span>
                  <span className="block text-sm font-bold text-ink">ثبت آگهی ملک</span>
                  <span className="mt-1 block text-xs leading-6 text-slate-500">شروع ثبت آگهی رایگان</span>
                </span>
              </Link>
              <Link
                href="/dashboard/agency"
                className="group flex items-start gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-brand/30 hover:bg-brand-soft/40"
              >
                <MessageSquareText className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                <span>
                  <span className="block text-sm font-bold text-ink">ثبت آژانس و پروانه کسب</span>
                  <span className="mt-1 block text-xs leading-6 text-slate-500">پروفایل اختصاصی آژانس شما</span>
                </span>
              </Link>
              <Link
                href="/branches"
                className="group flex items-start gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-brand/30 hover:bg-brand-soft/40"
              >
                <Store className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                <span>
                  <span className="block text-sm font-bold text-ink">شعب حضوری</span>
                  <span className="mt-1 block text-xs leading-6 text-slate-500">دفتر مرکزی و نمایندگی‌های رسمی</span>
                </span>
              </Link>
              <Link
                href="/privacy"
                className="group flex items-start gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-brand/30 hover:bg-brand-soft/40"
              >
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
                <span>
                  <span className="block text-sm font-bold text-ink">حریم خصوصی</span>
                  <span className="mt-1 block text-xs leading-6 text-slate-500">نحوه نگهداری اطلاعات شما</span>
                </span>
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-8 rounded-2xl border border-slate-200 bg-cream/70 p-6 text-sm leading-8 text-slate-600 sm:p-7">
          <h2 className="text-base font-black text-ink">دفتر مرکزی و شعب حضوری</h2>
          <p className="mt-2">
            تهران، خیابان ولیعصر، بالاتر از پارک ساعی، برج نگین، طبقه ۲
          </p>
          <p className="mt-2 text-xs leading-7 text-slate-500">
            نشانی، تلفن، ساعات کاری و خدمات دفتر مرکزی و شعبه‌های رسمی ایران ملک در صفحه{" "}
            <Link href="/branches" className="font-bold text-brand hover:underline">
              شعب حضوری
            </Link>{" "}
            آمده است. ایران ملک از طریق این شعب به‌صورت مستقیم خانه، زمین و ملک تجاری می‌فروشد، رهن و اجاره می‌دهد و
            بازدید ملک با هماهنگی شعبه یا آگهی‌دهنده مربوطه انجام می‌شود. در آگهی‌های مالکان و آژانس‌های همکار، ایران ملک
            واسطه معامله نیست و وجهی از خریداران یا مستأجران دریافت نمی‌کند.
          </p>
        </div>
      </div>
    </>
  );
}
