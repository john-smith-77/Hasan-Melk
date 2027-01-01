import type { Metadata } from "next";
import Link from "next/link";
import { CloudOff, Home } from "lucide-react";

import { OfflineRetry } from "@/components/offline-retry";

export const metadata: Metadata = {
  title: "اتصال اینترنت قطع است",
  description: "برای مشاهده آگهی‌ها و جستجو در ایران ملک به اتصال اینترنت نیاز دارید.",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <div className="hero-pattern flex min-h-[65vh] items-center py-16">
      <div className="container-page">
        <div className="mx-auto max-w-lg rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-card sm:p-10">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-brand-soft text-brand">
            <CloudOff className="h-9 w-9" />
          </span>
          <p className="eyebrow mt-6">ایران ملک</p>
          <h1 className="mt-3 text-2xl font-black text-ink">اتصال اینترنت شما قطع است</h1>
          <p className="mt-3 text-sm leading-8 text-slate-600">
            در حال حاضر به شبکه دسترسی نداریم. برای مشاهده آگهی‌ها، جستجو و استفاده از پنل کاربری، اتصال اینترنت خود را
            بررسی کنید و دوباره تلاش کنید. صفحه‌هایی که پیش‌تر باز کرده‌اید ممکن است پس از برقراری اتصال سریع‌تر بارگذاری
            شوند.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
            <OfflineRetry />
            <Link href="/" className="btn-secondary">
              <Home className="h-4 w-4" />
              صفحه اصلی
            </Link>
          </div>
          <p className="mt-6 text-[11px] leading-6 text-slate-400">
            اگر از اپلیکیشن (PWA) استفاده می‌کنید، پس از برقراری اتصال می‌توانید صفحه را دوباره بارگذاری کنید.
          </p>
        </div>
      </div>
    </div>
  );
}
