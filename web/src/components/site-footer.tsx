import Link from "next/link";
import { Clock, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";

import { Logo } from "@/components/logo";

export function SiteFooter() {
  const year = new Intl.DateTimeFormat("fa-IR", { year: "numeric" }).format(new Date());

  return (
    <footer className="mt-auto border-t border-slate-200 bg-cream">
      <div className="container-page grid gap-10 py-12 lg:grid-cols-12 lg:gap-8 lg:py-16">
        <div className="lg:col-span-4">
          <Logo />
          <p className="mt-5 max-w-sm text-sm leading-7 text-slate-600">
            ایران ملک پلتفرم شفاف خرید، فروش، رهن و اجاره مسکن در سراسر ایران است؛ با شعب حضوری
            رسمی، آگهی‌های تأییدشده، مالکان مستقیم و آژانس‌های دارای پروانه کسب در کنار هم.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
            <ShieldCheck className="h-4 w-4" />
            بررسی آگهی‌ها پیش از انتشار
          </div>
        </div>

        <div className="lg:col-span-2">
          <h3 className="text-sm font-bold text-ink">دسترسی سریع</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
            <li>
              <Link href="/search?deal_type=sale" className="transition hover:text-brand">
                خرید ملک در سراسر ایران
              </Link>
            </li>
            <li>
              <Link href="/search?deal_type=rent" className="transition hover:text-brand">
                رهن و اجاره
              </Link>
            </li>
            <li>
              <Link href="/search?deal_type=full_mortgage" className="transition hover:text-brand">
                رهن کامل
              </Link>
            </li>
            <li>
              <Link href="/assistant" className="transition hover:text-brand">
                دستیار هوش مصنوعی
              </Link>
            </li>
            <li>
              <Link href="/investment" className="transition hover:text-brand">
                فرصت‌های سرمایه‌گذاری
              </Link>
            </li>
            <li>
              <Link href="/statistics" className="transition hover:text-brand">
                آمار بازار مسکن ایران
              </Link>
            </li>
            <li>
              <Link href="/blog" className="transition hover:text-brand">
                بلاگ و راهنمای مسکن
              </Link>
            </li>
            <li>
              <Link href="/consultation" className="transition hover:text-brand">
                مشاوره تخصصی ملک
              </Link>
            </li>
            <li>
              <Link href="/branches" className="transition hover:text-brand">
                شعب حضوری ایران ملک
              </Link>
            </li>
            <li>
              <Link href="/agencies" className="transition hover:text-brand">
                آژانس‌های املاک
              </Link>
            </li>
            <li>
              <Link href="/dashboard/listings/new" className="transition hover:text-brand">
                ثبت آگهی ملک
              </Link>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-2">
          <h3 className="text-sm font-bold text-ink">راهنما و قوانین</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
            <li>
              <Link href="/about" className="transition hover:text-brand">
                درباره ایران ملک
              </Link>
            </li>
            <li>
              <Link href="/faq" className="transition hover:text-brand">
                پرسش‌های متداول
              </Link>
            </li>
            <li>
              <Link href="/terms" className="transition hover:text-brand">
                قوانین و مقررات
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="transition hover:text-brand">
                حریم خصوصی
              </Link>
            </li>
            <li>
              <Link href="/support" className="transition hover:text-brand">
                پشتیبانی و ثبت تیکت
              </Link>
            </li>
            <li>
              <Link href="/contact" className="transition hover:text-brand">
                تماس با ما
              </Link>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-4">
          <h3 className="text-sm font-bold text-ink">ارتباط با پشتیبانی</h3>
          <ul className="mt-4 space-y-3.5 text-sm text-slate-600">
            <li className="flex items-start gap-2.5">
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <span dir="ltr">۰۲۱ - ۹۱۰۰ ۰۰۰۰</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <span dir="ltr">support@iranmalek.ir</span>
            </li>
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <span>دفتر مرکزی: تهران، خیابان ولیعصر، مرکز نوآوری املاک</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <span>شنبه تا پنجشنبه، ۹ تا ۱۸</span>
            </li>
          </ul>
          <Link
            href="/support"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2 text-xs font-bold text-white transition hover:bg-brand/90"
          >
            ثبت تیکت پشتیبانی
          </Link>
        </div>
      </div>

      <div className="border-t border-slate-200/80">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-5 text-xs text-slate-500 sm:flex-row">
          <p>© {year} ایران ملک. تمامی حقوق محفوظ است.</p>
          <p className="text-center sm:text-left">
            قیمت‌ها به تومان است. اطلاعات تماس مالکان فقط از طریق ثبت درخواست در دسترس قرار می‌گیرد.
          </p>
        </div>
      </div>
    </footer>
  );
}
