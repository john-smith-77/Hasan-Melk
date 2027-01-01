"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CalendarDays,
  CheckCheck,
  Clock,
  Inbox,
  MapPin,
  Phone,
  PhoneCall,
  RefreshCw,
  Send,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { PaginationBar } from "@/components/pagination";
import { EmptyState, Skeleton, Spinner } from "@/components/ui";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import {
  DEAL_BADGE_CLASS,
  DEAL_BADGE_LABEL,
  LEAD_STATUS_CLASS,
  LEAD_STATUS_LABEL,
} from "@/lib/constants";
import { formatDateTimeFa, formatNumber, formatRelativeTime, toPersianDigits } from "@/lib/format";
import { listingPath } from "@/lib/listings";
import type { DealType, Lead, Paginated } from "@/lib/types";
import { cn } from "@/lib/utils";

const EMPTY: Paginated<Lead> = {
  count: 0,
  page: 1,
  page_size: 10,
  total_pages: 0,
  next: null,
  previous: null,
  results: [],
};

const STATUS_TABS: { value: "" | Lead["status"]; label: string }[] = [
  { value: "", label: "همه" },
  { value: "new", label: "جدید" },
  { value: "contacted", label: "تماس گرفته شد" },
  { value: "closed", label: "بسته‌شده" },
];

function formatPreferredDate(value: string | null): string {
  if (!value) return "";
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  try {
    return new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "long", day: "numeric", weekday: "long" }).format(date);
  } catch {
    return value;
  }
}

export function LeadsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const box: "received" | "sent" = searchParams.get("box") === "sent" ? "sent" : "received";

  const [status, setStatus] = useState<"" | Lead["status"]>("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<Lead>>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ box, page_size: "10" });
      if (status) params.set("status", status);
      if (page > 1) params.set("page", String(page));
      const result = await apiFetch<Paginated<Lead> & { box?: string }>(`/leads/?${params.toString()}`);
      setData(result);
    } catch (err) {
      setError(extractErrorMessages(err)[0] || "دریافت درخواست‌ها ممکن نشد.");
    } finally {
      setLoading(false);
    }
  }, [box, status, page]);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const switchBox = (next: "received" | "sent") => {
    if (next === box) return;
    setStatus("");
    setPage(1);
    router.replace(next === "sent" ? "/dashboard/leads?box=sent" : "/dashboard/leads", { scroll: false });
  };

  const changeStatus = (next: "" | Lead["status"]) => {
    setStatus(next);
    setPage(1);
  };

  const updateLeadStatus = async (lead: Lead, nextStatus: Lead["status"]) => {
    setUpdatingId(lead.id);
    try {
      const updated = await apiFetch<Lead>(`/leads/${lead.id}/`, {
        method: "PATCH",
        body: { status: nextStatus },
      });
      toast.success(`وضعیت درخواست به «${LEAD_STATUS_LABEL[nextStatus]}» تغییر کرد.`);
      setData((prev) => {
        const mapped = prev.results.map((item) => (item.id === updated.id ? updated : item));
        const filtered = status && updated.status !== status ? mapped.filter((item) => item.id !== updated.id) : mapped;
        return { ...prev, results: filtered };
      });
    } catch (err) {
      toast.error(extractErrorMessages(err)[0] || "تغییر وضعیت ممکن نشد.");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-black text-ink">درخواست‌های تماس و بازدید</h2>
        <p className="mt-1.5 text-sm leading-7 text-slate-500">
          درخواست‌هایی که برای آگهی‌های شما ثبت شده یا شما برای آگهی‌های دیگران فرستاده‌اید را اینجا پیگیری کنید.
        </p>
      </div>

      <div className="rounded-2xl border border-line bg-white p-2.5 shadow-[0_12px_34px_-28px_rgba(16,28,44,0.45)]">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => switchBox("received")}
            aria-pressed={box === "received"}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold transition",
              box === "received" ? "bg-white text-brand shadow-sm ring-1 ring-slate-200/70" : "text-slate-500 hover:text-ink",
            )}
          >
            <Inbox className="h-4 w-4" />
            درخواست‌های دریافتی
          </button>
          <button
            type="button"
            onClick={() => switchBox("sent")}
            aria-pressed={box === "sent"}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-bold transition",
              box === "sent" ? "bg-white text-brand shadow-sm ring-1 ring-slate-200/70" : "text-slate-500 hover:text-ink",
            )}
          >
            <Send className="h-4 w-4" />
            درخواست‌های ارسالی من
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value || "all"}
            type="button"
            onClick={() => changeStatus(tab.value)}
            aria-pressed={status === tab.value}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-bold transition",
              status === tab.value
                ? "border-brand bg-brand-soft text-brand"
                : "border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-ink",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="rounded-2xl border border-line bg-white p-5">
              <div className="space-y-3">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-16 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon={<TriangleAlert className="h-6 w-6" />}
          title="دریافت درخواست‌ها ممکن نشد"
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
          icon={box === "received" ? <Inbox className="h-6 w-6" /> : <Send className="h-6 w-6" />}
          title={
            box === "received"
              ? status
                ? `درخواستی با وضعیت «${LEAD_STATUS_LABEL[status]}» ندارید`
                : "هنوز درخواستی دریافت نکرده‌اید"
              : "هنوز درخواستی ارسال نکرده‌اید"
          }
          description={
            box === "received"
              ? "وقتی متقاضیان برای آگهی‌های شما درخواست تماس یا بازدید ثبت کنند، در این بخش نمایش داده می‌شود."
              : "از صفحه هر آگهی می‌توانید درخواست تماس یا بازدید برای آگهی‌دهنده بفرستید. درخواست‌های ارسالی شما در این بخش قابل پیگیری است."
          }
          action={
            box === "sent" ? (
              <Link href="/search" className="btn-primary">
                جستجوی آگهی‌ها
              </Link>
            ) : (
              <Link href="/dashboard/listings" className="btn-secondary">
                مدیریت آگهی‌های من
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {data.results.map((lead) => (
              <article
                key={lead.id}
                className={cn(
                  "rounded-2xl border bg-white p-4 shadow-[0_12px_34px_-28px_rgba(16,28,44,0.4)] sm:p-5",
                  lead.status === "new" && box === "received" ? "border-brand/25 ring-1 ring-brand/10" : "border-line",
                )}
              >
                <div className="flex flex-col gap-4 sm:flex-row">
                  <Link
                    href={listingPath(lead.listing.slug)}
                    className="relative block h-24 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-24 sm:w-32"
                  >
                    {lead.listing.cover_image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={lead.listing.cover_image}
                        alt={lead.listing.title}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <span className="flex h-full w-full items-center justify-center text-[11px] text-slate-400">
                        بدون تصویر
                      </span>
                    )}
                    <span
                      className={cn(
                        "absolute right-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-bold shadow-sm",
                        DEAL_BADGE_CLASS[lead.listing.deal_type as DealType] || "bg-slate-100 text-slate-600",
                      )}
                    >
                      {DEAL_BADGE_LABEL[lead.listing.deal_type as DealType] || lead.listing.deal_type_label}
                    </span>
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold",
                          lead.type === "viewing" ? "bg-sky-50 text-sky-700" : "bg-slate-100 text-slate-700",
                        )}
                      >
                        {lead.type === "viewing" ? <CalendarDays className="h-3.5 w-3.5" /> : <PhoneCall className="h-3.5 w-3.5" />}
                        {lead.type_label}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[11px] font-bold",
                          LEAD_STATUS_CLASS[lead.status] || "bg-slate-100 text-slate-600",
                        )}
                      >
                        {LEAD_STATUS_LABEL[lead.status] || lead.status_label}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-400" title={formatDateTimeFa(lead.created_at)}>
                        <Clock className="h-3.5 w-3.5" />
                        {formatRelativeTime(lead.created_at)}
                      </span>
                    </div>

                    <Link
                      href={listingPath(lead.listing.slug)}
                      className="mt-2.5 block text-sm font-black leading-7 text-ink transition hover:text-brand"
                    >
                      {lead.listing.title}
                    </Link>
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-brand" />
                      {lead.listing.city_name}، {lead.listing.district_name}
                    </p>

                    {box === "received" ? (
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-slate-50 px-3.5 py-2.5">
                        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-ink">
                          <UserRound className="h-4 w-4 text-slate-400" />
                          {lead.full_name}
                        </span>
                        <a
                          href={`tel:${lead.phone}`}
                          className="inline-flex items-center gap-1.5 text-sm font-bold text-brand hover:underline"
                          dir="ltr"
                        >
                          <Phone className="h-4 w-4" />
                          {toPersianDigits(lead.phone)}
                        </a>
                      </div>
                    ) : (
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <UserRound className="h-3.5 w-3.5 text-slate-400" />
                          {lead.full_name}
                        </span>
                        <span dir="ltr">{toPersianDigits(lead.phone)}</span>
                      </div>
                    )}

                    {lead.type === "viewing" && lead.preferred_date && (
                      <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-sky-50 px-3.5 py-2.5 text-xs font-medium text-sky-900 ring-1 ring-sky-100">
                        <CalendarDays className="h-4 w-4" />
                        زمان پیشنهادی بازدید: {formatPreferredDate(lead.preferred_date)}
                        {lead.preferred_time && <span className="text-sky-700">· {lead.preferred_time}</span>}
                      </p>
                    )}

                    {lead.message && (
                      <p className="mt-3 whitespace-pre-line rounded-xl border border-slate-100 bg-white px-3.5 py-3 text-sm leading-8 text-slate-700">
                        {lead.message}
                      </p>
                    )}
                  </div>
                </div>

                {box === "received" && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                    <span className="text-xs font-semibold text-slate-500">تغییر وضعیت:</span>
                    {(
                      [
                        { value: "new", label: "جدید", icon: <Clock className="h-3.5 w-3.5" /> },
                        { value: "contacted", label: "تماس گرفته شد", icon: <PhoneCall className="h-3.5 w-3.5" /> },
                        { value: "closed", label: "بسته‌شده", icon: <CheckCheck className="h-3.5 w-3.5" /> },
                      ] as const
                    ).map((option) => {
                      const active = lead.status === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          disabled={active || updatingId === lead.id}
                          onClick={() => void updateLeadStatus(lead, option.value)}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition disabled:cursor-default",
                            active
                              ? "border-brand bg-brand-soft text-brand"
                              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-ink",
                          )}
                        >
                          {updatingId === lead.id && !active ? <Spinner className="h-3.5 w-3.5" /> : option.icon}
                          {option.label}
                        </button>
                      );
                    })}
                    <span className="mr-auto hidden text-[11px] text-slate-400 sm:block">
                      {formatDateTimeFa(lead.created_at)}
                    </span>
                  </div>
                )}
              </article>
            ))}
          </div>

          <div className="flex flex-col items-center gap-2">
            <PaginationBar page={data.page} totalPages={data.total_pages} onChange={(next) => setPage(next)} />
            {data.total_pages > 1 && (
              <p className="text-xs text-slate-500">
                صفحه {formatNumber(data.page)} از {formatNumber(data.total_pages)} · {formatNumber(data.count)} درخواست
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
