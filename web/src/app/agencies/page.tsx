import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Building2, Search, Store } from "lucide-react";

import { AgencyCard } from "@/components/agencies/agency-card";
import { PageHero } from "@/components/page-hero";
import { EmptyState } from "@/components/ui";
import { serverApiOrNull } from "@/lib/api";
import type { AgencyPublic } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "آژانس‌های املاک دارای پروانه در سراسر ایران",
  description:
    "فهرست مشاوران املاک و آژانس‌های دارای پروانه کسب در شهرهای ایران؛ مشاهده پروفایل، آگهی‌های فعال و اطلاعات تماس آژانس‌های تأییدشده ایران ملک.",
};

export default async function AgenciesPage() {
  const agencies = (await serverApiOrNull<AgencyPublic[]>("/agencies/")) || [];
  const totalListings = agencies.reduce((sum, item) => sum + item.active_listings_count, 0);

  return (
    <>
      <PageHero
        breadcrumb={[{ label: "آژانس‌های املاک" }]}
        eyebrow="مشاوران معتبر"
        title="آژانس‌های املاک دارای پروانه در سراسر ایران"
        description="در ایران ملک فقط آژانس‌هایی نمایش داده می‌شوند که پروانه کسب آن‌ها توسط تیم بررسی تأیید شده است. پروفایل هر آژانس را ببینید و آگهی‌های فعال آن را مرور کنید."
      >
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/90 px-4 py-3 shadow-sm backdrop-blur">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
              <BadgeCheck className="h-5 w-5" />
            </span>
            <div>
              <p className="text-lg font-black leading-none text-ink">{agencies.length.toLocaleString("fa-IR")}</p>
              <p className="mt-1 text-[11px] text-slate-500">آژانس دارای پروانه</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-white/80 bg-white/90 px-4 py-3 shadow-sm backdrop-blur">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <Building2 className="h-5 w-5" />
            </span>
            <div>
              <p className="text-lg font-black leading-none text-ink">{totalListings.toLocaleString("fa-IR")}</p>
              <p className="mt-1 text-[11px] text-slate-500">آگهی فعال آژانس‌ها</p>
            </div>
          </div>
        </div>
      </PageHero>

      <div className="container-page py-10 lg:py-14">
        {agencies.length === 0 ? (
          <EmptyState
            icon={<Store className="h-6 w-6" />}
            title="هنوز آژانس تأییدشده‌ای ثبت نشده است"
            description="آژانس‌های املاک پس از ثبت پروانه کسب و تأیید تیم بررسی، در این صفحه نمایش داده می‌شوند."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link href="/dashboard/agency" className="btn-primary">
                  ثبت آژانس و پروانه کسب
                </Link>
                <Link href="/search" className="btn-secondary">
                  <Search className="h-4 w-4" />
                  جستجوی آگهی‌ها
                </Link>
              </div>
            }
          />
        ) : (
          <>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-black text-ink">فهرست آژانس‌های تأییدشده</h2>
              <Link
                href="/dashboard/agency"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline"
              >
                آژانس دارید؟ پروانه خود را ثبت کنید
              </Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {agencies.map((agency) => (
                <AgencyCard key={agency.id} agency={agency} />
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
