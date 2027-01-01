"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  Building2,
  Clock,
  Eye,
  Heart,
  Inbox,
  ListChecks,
  MessageSquareText,
  PlusCircle,
  RefreshCw,
  TriangleAlert,
} from "lucide-react";

import { EmptyState, Skeleton, StatTile } from "@/components/ui";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import { LEAD_STATUS_CLASS, LEAD_STATUS_LABEL, STATUS_BADGE_CLASS, STATUS_LABEL } from "@/lib/constants";
import { formatNumber, formatRelativeTime } from "@/lib/format";
import { getListingPrice, listingPath } from "@/lib/listings";
import type { DashboardSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

const AGENCY_STATUS_STYLE: Record<string, { box: string; label: string }> = {
  verified: { box: "border-emerald-200 bg-emerald-50 text-emerald-900", label: "پروانه آژانس شما تأیید شده است." },
  pending: { box: "border-amber-200 bg-amber-50 text-amber-900", label: "پروانه آژانس شما در صف بررسی است." },
  rejected: { box: "border-rose-200 bg-rose-50 text-rose-900", label: "پروانه آژانس شما رد شد." },
  suspended: { box: "border-rose-200 bg-rose-50 text-rose-900", label: "حساب آژانس شما معلق شده است." },
};

export default function DashboardHomePage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<DashboardSummary>("/dashboard/summary/");
      setSummary(data);
    } catch (err) {
      setError(extractErrorMessages(err)[0] || "دریافت اطلاعات پنل ممکن نشد.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-24" />
          ))}
        </div>
        <div className="grid gap-5 xl:grid-cols-2">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <EmptyState
        icon={<TriangleAlert className="h-6 w-6" />}
        title="دریافت اطلاعات پنل ممکن نشد"
        description={error || "لطفاً دوباره تلاش کنید."}
        action={
          <button type="button" onClick={() => void load()} className="btn-primary">
            <RefreshCw className="h-4 w-4" />
            تلاش دوباره
          </button>
        }
      />
    );
  }

  const { listings, agency } = summary;
  const agencyStyle = agency ? AGENCY_STATUS_STYLE[agency.status] : null;

  return (
    <div className="space-y-5">
      {agency && agencyStyle && (
        <div className={cn("flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between", agencyStyle.box)}>
          <div className="flex items-start gap-3">
            <Building2 className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="text-sm font-black">
                {agency.name} · {agency.status_label}
              </p>
              <p className="mt-1 text-xs leading-6 opacity-80">
                {agencyStyle.label}
                {agency.status === "pending" && " پس از تأیید می‌توانید آگهی‌ها را به نام آژانس منتشر کنید."}
                {agency.status === "verified" && " آگهی‌های جدید را می‌توانید به نام آژانس ثبت کنید."}
                {agency.status === "rejected" && " برای مشاهده دلیل و ارسال مجدد به صفحه آژانس من بروید."}
              </p>
            </div>
          </div>
          <Link href="/dashboard/agency" className="btn-secondary shrink-0 !bg-white/70 !py-2 text-xs">
            مدیریت آژانس
            <ArrowLeft className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatTile
          label="آگهی‌های فعال"
          value={formatNumber(listings.active)}
          icon={<ListChecks className="h-5 w-5" />}
          tone="emerald"
          hint={`از ${formatNumber(listings.total)} آگهی`}
        />
        <StatTile
          label="در انتظار تأیید"
          value={formatNumber(listings.pending)}
          icon={<Clock className="h-5 w-5" />}
          tone="amber"
          hint="بررسی معمولاً کمتر از ۲۴ ساعت"
        />
        <StatTile
          label="بازدید کل آگهی‌ها"
          value={formatNumber(summary.total_views)}
          icon={<Eye className="h-5 w-5" />}
          tone="sky"
        />
        <StatTile
          label="درخواست‌های جدید"
          value={formatNumber(summary.new_leads)}
          icon={<Inbox className="h-5 w-5" />}
          tone="brand"
          hint="تماس و بازدید دریافت‌شده"
        />
      </div>

      <div className="flex flex-wrap gap-2.5">
        <Link href="/dashboard/listings" className="btn-secondary !py-2.5">
          <ListChecks className="h-4 w-4" />
          مدیریت آگهی‌ها
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-black text-slate-600">
            {formatNumber(listings.total)}
          </span>
        </Link>
        <Link href="/dashboard/leads" className="btn-secondary !py-2.5">
          <Inbox className="h-4 w-4" />
          درخواست‌های دریافتی
        </Link>
        <Link href="/dashboard/favorites" className="btn-secondary !py-2.5">
          <Heart className="h-4 w-4" />
          علاقه‌مندی‌ها
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-black text-slate-600">
            {formatNumber(summary.favorites_count)}
          </span>
        </Link>
        <Link href="/dashboard/saved-searches" className="btn-secondary !py-2.5">
          <Bookmark className="h-4 w-4" />
          جستجوهای ذخیره‌شده
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-black text-slate-600">
            {formatNumber(summary.saved_searches_count)}
          </span>
        </Link>
      </div>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-black text-ink">آخرین آگهی‌های من</h2>
            <Link href="/dashboard/listings" className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline">
              مشاهده همه
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>

          {summary.recent_listings.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-8 text-center">
              <p className="text-sm font-bold text-ink">هنوز آگهی‌ای ثبت نکرده‌اید</p>
              <p className="mx-auto mt-1.5 max-w-xs text-xs leading-6 text-slate-500">
                ملک خود را در چند دقیقه رایگان ثبت کنید تا پس از تأیید در معرض دید متقاضیان قرار بگیرد.
              </p>
              <Link href="/dashboard/listings/new" className="btn-primary mt-4 !py-2 text-xs">
                <PlusCircle className="h-4 w-4" />
                ثبت اولین آگهی
              </Link>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {summary.recent_listings.map((listing) => {
                const price = getListingPrice(listing);
                return (
                  <li key={listing.id} className="flex items-center gap-3 py-3">
                    <Link
                      href={`/dashboard/listings/${encodeURIComponent(listing.slug)}/edit`}
                      className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100"
                    >
                      {listing.cover_image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={listing.cover_image} alt={listing.title} className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-[10px] text-slate-400">بدون عکس</span>
                      )}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/dashboard/listings/${encodeURIComponent(listing.slug)}/edit`}
                        className="line-clamp-1 text-sm font-bold text-ink transition hover:text-brand"
                      >
                        {listing.title}
                      </Link>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 font-bold",
                            STATUS_BADGE_CLASS[listing.status] || "bg-slate-100 text-slate-600",
                          )}
                        >
                          {STATUS_LABEL[listing.status] || listing.status_label}
                        </span>
                        <span className="font-bold text-ink">{price.primary}</span>
                      </div>
                      {listing.status === "rejected" && listing.rejection_reason && (
                        <p className="mt-1.5 line-clamp-1 text-[11px] text-rose-600">دلیل رد: {listing.rejection_reason}</p>
                      )}
                    </div>
                    <span className="hidden shrink-0 text-[11px] text-slate-400 sm:block">
                      {formatRelativeTime(listing.created_at)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-black text-ink">آخرین درخواست‌های دریافتی</h2>
            <Link href="/dashboard/leads" className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline">
              مشاهده همه
              <ArrowLeft className="h-3.5 w-3.5" />
            </Link>
          </div>

          {summary.recent_leads.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-8 text-center">
              <MessageSquareText className="mx-auto h-8 w-8 text-slate-300" />
              <p className="mt-2 text-sm font-bold text-ink">هنوز درخواستی دریافت نکرده‌اید</p>
              <p className="mx-auto mt-1.5 max-w-xs text-xs leading-6 text-slate-500">
                وقتی متقاضیان برای آگهی‌های شما درخواست تماس یا بازدید بفرستند، در این بخش نمایش داده می‌شود.
              </p>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {summary.recent_leads.map((lead) => (
                <li key={lead.id} className="flex items-start gap-3 py-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-sm font-black text-brand">
                    {lead.full_name.charAt(0) || "ک"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-ink">{lead.full_name}</span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-bold",
                          LEAD_STATUS_CLASS[lead.status] || "bg-slate-100 text-slate-600",
                        )}
                      >
                        {LEAD_STATUS_LABEL[lead.status] || lead.status_label}
                      </span>
                      <span className="text-[11px] text-slate-400">{lead.type_label}</span>
                    </div>
                    <Link
                      href={listingPath(lead.listing.slug)}
                      className="mt-1 line-clamp-1 text-xs text-slate-500 transition hover:text-brand"
                    >
                      {lead.listing.title}
                    </Link>
                    <p className="mt-1 line-clamp-1 text-xs text-slate-500">{lead.message || "—"}</p>
                  </div>
                  <span className="hidden shrink-0 text-[11px] text-slate-400 sm:block">
                    {formatRelativeTime(lead.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
