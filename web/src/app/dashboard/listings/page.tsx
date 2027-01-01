"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Clock,
  Eye,
  ImageOff,
  ListChecks,
  MapPin,
  PlusCircle,
  RefreshCw,
  TriangleAlert,
} from "lucide-react";

import { ListingActions } from "@/components/dashboard/listing-actions";
import { PaginationBar } from "@/components/pagination";
import { EmptyState, Skeleton } from "@/components/ui";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import {
  DEAL_BADGE_CLASS,
  DEAL_BADGE_LABEL,
  PROPERTY_LABEL,
  STATUS_BADGE_CLASS,
  STATUS_LABEL,
} from "@/lib/constants";
import { formatDateFa, formatNumber } from "@/lib/format";
import { bedroomsLabel, getListingPrice, locationLabel } from "@/lib/listings";
import type { DealType, Listing, ListingStatus, Paginated } from "@/lib/types";
import { cn } from "@/lib/utils";

const TABS: { value: "" | ListingStatus; label: string }[] = [
  { value: "", label: "همه" },
  { value: "active", label: "فعال" },
  { value: "pending", label: "در انتظار تأیید" },
  { value: "draft", label: "پیش‌نویس" },
  { value: "rejected", label: "ردشده" },
  { value: "closed", label: "بسته‌شده" },
  { value: "archived", label: "بایگانی" },
];

const EMPTY: Paginated<Listing> = {
  count: 0,
  page: 1,
  page_size: 12,
  total_pages: 0,
  next: null,
  previous: null,
  results: [],
};

export default function DashboardListingsPage() {
  const [status, setStatus] = useState<"" | ListingStatus>("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<Listing>>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ mine: "1", ordering: "newest", page_size: "10" });
      if (status) params.set("status", status);
      if (status === "archived") params.set("include_archived", "1");
      if (page > 1) params.set("page", String(page));
      const result = await apiFetch<Paginated<Listing>>(`/listings/?${params.toString()}`);
      setData(result);
    } catch (err) {
      setError(extractErrorMessages(err)[0] || "دریافت فهرست آگهی‌ها ممکن نشد.");
    } finally {
      setLoading(false);
    }
  }, [status, page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const changeTab = (next: "" | ListingStatus) => {
    setStatus(next);
    setPage(1);
  };

  const handleUpdated = (updated: Listing) => {
    setData((prev) => {
      const nextResults = prev.results.map((item) => (item.id === updated.id ? { ...item, ...updated } : item));
      return {
        ...prev,
        results: status === "" || updated.status === status ? nextResults : nextResults.filter((item) => item.id !== updated.id),
      };
    });
  };

  const handleDeleted = () => {
    if (data.results.length === 1 && page > 1) {
      setPage((value) => value - 1);
    } else {
      setReloadKey((value) => value + 1);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-ink">آگهی‌های من</h2>
          <p className="mt-1.5 text-sm text-slate-500">
            آگهی‌های خود را ویرایش، تمدید، ببندید یا بایگانی کنید. آگهی‌های فعال و در انتظار تأیید قابل حذف نیستند.
          </p>
        </div>
        <Link href="/dashboard/listings/new" className="btn-primary !py-2.5">
          <PlusCircle className="h-4 w-4" />
          ثبت آگهی جدید
        </Link>
      </div>

      <div className="rounded-2xl border border-line bg-white p-2.5 shadow-[0_12px_34px_-28px_rgba(16,28,44,0.45)]">
        <div className="scrollbar-hide flex gap-1 overflow-x-auto rounded-xl bg-slate-50 p-1">
          {TABS.map((tab) => (
            <button
              key={tab.value || "all"}
              type="button"
              onClick={() => changeTab(tab.value)}
              aria-pressed={status === tab.value}
              className={cn(
                "shrink-0 rounded-lg px-3.5 py-2 text-sm font-bold transition",
                status === tab.value
                  ? "bg-white text-brand shadow-sm ring-1 ring-slate-200/70"
                  : "text-slate-500 hover:text-ink",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="rounded-2xl border border-line bg-white p-4">
              <div className="flex gap-4">
                <Skeleton className="h-24 w-36 shrink-0" />
                <div className="flex-1 space-y-3">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-8 w-1/2" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon={<TriangleAlert className="h-6 w-6" />}
          title="دریافت فهرست آگهی‌ها ممکن نشد"
          description={error}
          action={
            <button type="button" onClick={() => setReloadKey((value) => value + 1)} className="btn-primary">
              <RefreshCw className="h-4 w-4" />
              تلاش دوباره
            </button>
          }
        />
      ) : data.results.length === 0 ? (
        <EmptyState
          icon={<ListChecks className="h-6 w-6" />}
          title={status ? `آگهی‌ای با وضعیت «${STATUS_LABEL[status]}» ندارید` : "هنوز آگهی‌ای ثبت نکرده‌اید"}
          description={
            status
              ? "می‌توانید وضعیت‌های دیگر را ببینید یا آگهی جدیدی ثبت کنید."
              : "ملک خود را رایگان ثبت کنید؛ پس از تأیید تیم بررسی، آگهی شما در معرض دید متقاضیان قرار می‌گیرد."
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {status && (
                <button type="button" onClick={() => changeTab("")} className="btn-secondary">
                  نمایش همه آگهی‌ها
                </button>
              )}
              <Link href="/dashboard/listings/new" className="btn-primary">
                <PlusCircle className="h-4 w-4" />
                ثبت آگهی جدید
              </Link>
            </div>
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {data.results.map((listing) => {
              const price = getListingPrice(listing);
              const isResidential = listing.property_type === "apartment" || listing.property_type === "house";
              return (
                <article
                  key={listing.id}
                  className="rounded-2xl border border-line bg-white p-4 shadow-[0_12px_34px_-28px_rgba(16,28,44,0.4)]"
                >
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <Link
                      href={`/dashboard/listings/${encodeURIComponent(listing.slug)}/edit`}
                      className="relative block h-36 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-28 sm:w-40"
                    >
                      {listing.cover_image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={listing.cover_image}
                          alt={listing.title}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-slate-400">
                          <ImageOff className="h-6 w-6" />
                          <span className="text-[11px]">بدون تصویر</span>
                        </span>
                      )}
                      <span
                        className={cn(
                          "absolute right-2 top-2 rounded-full px-2.5 py-1 text-[10px] font-bold shadow-sm",
                          STATUS_BADGE_CLASS[listing.status] || "bg-slate-100 text-slate-600",
                        )}
                      >
                        {STATUS_LABEL[listing.status] || listing.status_label}
                      </span>
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-1 text-[11px] font-bold",
                            DEAL_BADGE_CLASS[listing.deal_type as DealType] || "bg-slate-100 text-slate-600",
                          )}
                        >
                          {DEAL_BADGE_LABEL[listing.deal_type as DealType] || listing.deal_type_label}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                          {PROPERTY_LABEL[listing.property_type] || listing.property_type_label}
                        </span>
                        {listing.status === "active" && listing.is_expired && (
                          <span className="rounded-full bg-rose-100 px-2.5 py-1 text-[11px] font-bold text-rose-700">
                            منقضی‌شده
                          </span>
                        )}
                        {listing.is_featured && (
                          <span className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-bold text-white">ویژه</span>
                        )}
                      </div>

                      <h3 className="mt-2 text-[15px] font-black leading-7 text-ink">
                        <Link
                          href={`/dashboard/listings/${encodeURIComponent(listing.slug)}/edit`}
                          className="transition hover:text-brand"
                        >
                          {listing.title}
                        </Link>
                      </h3>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-brand" />
                          {locationLabel(listing)}
                        </span>
                        <span>{formatNumber(listing.area)} متر</span>
                        {isResidential && listing.bedrooms !== null && <span>{bedroomsLabel(listing.bedrooms)}</span>}
                        <span className="inline-flex items-center gap-1">
                          <Eye className="h-3.5 w-3.5" />
                          {formatNumber(listing.views_count)} بازدید
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {listing.status === "active" && listing.expires_at
                            ? `انقضا: ${formatDateFa(listing.expires_at)}`
                            : `ثبت: ${formatDateFa(listing.created_at)}`}
                        </span>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <span
                          className={cn(
                            "text-base font-extrabold",
                            price.accent === "brand" ? "text-brand" : "text-ink",
                          )}
                        >
                          {price.primary}
                        </span>
                        {price.secondary && <span className="text-xs text-slate-500">{price.secondary}</span>}
                      </div>

                      {listing.status === "rejected" && listing.rejection_reason && (
                        <p className="mt-2.5 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs leading-6 text-rose-700 ring-1 ring-rose-100">
                          <span className="font-bold">دلیل رد آگهی: </span>
                          {listing.rejection_reason}
                        </p>
                      )}
                      {listing.status === "pending" && (
                        <p className="mt-2.5 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs leading-6 text-amber-800 ring-1 ring-amber-100">
                          آگهی در صف بررسی است و تا پایان بازبینی قابل ویرایش یا حذف نیست.
                        </p>
                      )}
                      {listing.status === "active" && listing.is_expired && (
                        <p className="mt-2.5 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs leading-6 text-rose-700 ring-1 ring-rose-100">
                          مدت اعتبار آگهی به پایان رسیده و از دید عموم پنهان است. برای نمایش دوباره، آن را تمدید کنید.
                        </p>
                      )}
                      {listing.status === "draft" && (
                        <p className="mt-2.5 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-6 text-slate-600">
                          این آگهی پیش‌نویس است و برای عموم نمایش داده نمی‌شود. پس از تکمیل اطلاعات و بارگذاری حداقل یک
                          تصویر، آن را برای بررسی ارسال کنید.
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-3.5 border-t border-slate-100 pt-3.5">
                    <ListingActions
                      listing={listing}
                      compact
                      onUpdated={handleUpdated}
                      onDeleted={handleDeleted}
                      className="justify-end"
                    />
                  </div>
                </article>
              );
            })}
          </div>

          <div className="flex flex-col items-center gap-2">
            <PaginationBar page={data.page} totalPages={data.total_pages} onChange={(next) => setPage(next)} />
            {data.total_pages > 1 && (
              <p className="text-xs text-slate-500">
                صفحه {formatNumber(data.page)} از {formatNumber(data.total_pages)} · {formatNumber(data.count)} آگهی
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
