"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Clock,
  FileText,
  Flag,
  Home,
  ListChecks,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
  Users,
} from "lucide-react";

import { EmptyState, Skeleton, StatTile } from "@/components/ui";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import { formatDateTimeFa, formatNumber, formatRelativeTime } from "@/lib/format";
import type { ModerationSummary } from "@/lib/types";
import { cn } from "@/lib/utils";

const LOG_ACTION_LABEL: Record<string, string> = {
  listing_approved: "تأیید آگهی",
  listing_rejected: "رد آگهی",
  agency_approved: "تأیید آژانس",
  agency_rejected: "رد آژانس",
  report_dismiss: "رد گزارش تخلف",
  report_remove_listing: "بایگانی آگهی به دلیل گزارش",
  report_mark_reviewed: "بررسی و بستن گزارش",
};

const LOG_ACTION_TONE: Record<string, string> = {
  listing_approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  agency_approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  listing_rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  agency_rejected: "bg-rose-50 text-rose-700 ring-rose-200",
  report_remove_listing: "bg-rose-50 text-rose-700 ring-rose-200",
  report_dismiss: "bg-slate-100 text-slate-600 ring-slate-200",
  report_mark_reviewed: "bg-sky-50 text-sky-700 ring-sky-200",
};

export default function AdminSummaryPage() {
  const [summary, setSummary] = useState<ModerationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<ModerationSummary>("/moderation/summary/");
      setSummary(data);
    } catch (err) {
      setError(extractErrorMessages(err)[0] || "دریافت خلاصه وضعیت ممکن نشد.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (error || !summary) {
    return (
      <EmptyState
        icon={<TriangleAlert className="h-6 w-6" />}
        title="دریافت خلاصه وضعیت ممکن نشد"
        description={error || "لطفاً دوباره تلاش کنید."}
        action={
          <button type="button" onClick={() => setReloadKey((value) => value + 1)} className="btn-primary">
            <RefreshCw className="h-4 w-4" />
            تلاش دوباره
          </button>
        }
      />
    );
  }

  const queues = [
    {
      href: "/admin/listings",
      label: "آگهی‌های در انتظار تأیید",
      value: summary.pending_listings,
      icon: <Clock className="h-5 w-5" />,
      tone: "amber" as const,
      hint: "بررسی، تأیید یا رد آگهی‌های جدید",
    },
    {
      href: "/admin/agencies",
      label: "آژانس‌های در انتظار تأیید",
      value: summary.pending_agencies,
      icon: <Building2 className="h-5 w-5" />,
      tone: "sky" as const,
      hint: "بررسی پروانه کسب آژانس‌ها",
    },
    {
      href: "/admin/reports",
      label: "گزارش‌های تخلف جدید",
      value: summary.new_reports,
      icon: <Flag className="h-5 w-5" />,
      tone: "brand" as const,
      hint: "رسیدگی به گزارش‌های کاربران",
    },
    {
      href: "/admin/listings",
      label: "آگهی‌های فعال",
      value: summary.active_listings,
      icon: <ListChecks className="h-5 w-5" />,
      tone: "emerald" as const,
      hint: "منتشرشده و در دسترس عموم",
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-ink">خلاصه وضعیت</h2>
          <p className="mt-1.5 text-sm leading-7 text-slate-500">
            وضعیت صف‌های بررسی و آمار کلی پلتفرم را ببینید. آگهی‌ها و آژانس‌های جدید تا زمان بررسی و تأیید شما
            به‌صورت عمومی نمایش داده نمی‌شوند.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReloadKey((value) => value + 1)}
          className="btn-secondary !py-2.5 !text-xs"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          به‌روزرسانی
        </button>
      </div>

      {/* Queues */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {queues.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="group rounded-2xl border border-line bg-white p-5 shadow-[0_10px_30px_-24px_rgba(16,28,44,0.4)] transition hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-card"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-500 sm:text-sm">{item.label}</p>
                <p
                  className={cn(
                    "mt-2 text-3xl font-black tracking-tight",
                    item.value > 0 && (item.tone === "amber" || item.tone === "brand" || item.tone === "sky")
                      ? "text-brand"
                      : "text-ink",
                  )}
                >
                  {formatNumber(item.value)}
                </p>
              </div>
              <span
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                  item.tone === "amber" && "bg-amber-100 text-amber-700",
                  item.tone === "sky" && "bg-sky-100 text-sky-700",
                  item.tone === "brand" && "bg-brand-soft text-brand",
                  item.tone === "emerald" && "bg-emerald-100 text-emerald-700",
                )}
              >
                {item.icon}
              </span>
            </div>
            <p className="mt-3 flex items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>{item.hint}</span>
              <ArrowLeft className="h-3.5 w-3.5 transition group-hover:-translate-x-0.5 group-hover:text-brand" />
            </p>
          </Link>
        ))}
      </div>

      {/* Global stats */}
      <div className="grid gap-4 lg:grid-cols-3">
        <StatTile
          label="کل آگهی‌های ثبت‌شده"
          value={formatNumber(summary.total_listings)}
          icon={<Home className="h-5 w-5" />}
          tone="default"
          hint={`${formatNumber(summary.active_listings)} آگهی فعال`}
        />
        <StatTile
          label="آژانس‌های دارای پروانه تأییدشده"
          value={formatNumber(summary.verified_agencies)}
          icon={<ShieldCheck className="h-5 w-5" />}
          tone="emerald"
          hint={`${formatNumber(summary.pending_agencies)} آژانس در انتظار تأیید`}
        />
        <StatTile
          label="کاربران ثبت‌شده"
          value={formatNumber(summary.total_users)}
          icon={<Users className="h-5 w-5" />}
          tone="sky"
        />
      </div>

      {/* Recent activity */}
      <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)] sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-base font-black text-ink">
            <FileText className="h-5 w-5 text-brand" />
            آخرین اقدامات بررسی
          </h3>
        </div>

        {summary.recent_logs.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 px-4 py-10 text-center">
            <p className="text-sm font-bold text-ink">هنوز اقدامی در پنل مدیریت ثبت نشده است</p>
            <p className="mx-auto mt-1.5 max-w-sm text-xs leading-6 text-slate-500">
              پس از تأیید یا رد آگهی‌ها، آژانس‌ها و گزارش‌های تخلف، سابقه اقدامات در این بخش نمایش داده می‌شود.
            </p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {summary.recent_logs.map((log) => (
              <li key={log.id} className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-[11px] font-bold ring-1",
                        LOG_ACTION_TONE[log.action] || "bg-slate-100 text-slate-600 ring-slate-200",
                      )}
                    >
                      {LOG_ACTION_LABEL[log.action] || log.action}
                    </span>
                    {log.listing_title && (
                      <span className="truncate text-sm font-bold text-ink">{log.listing_title}</span>
                    )}
                  </div>
                  {log.note && <p className="mt-1.5 text-xs leading-6 text-slate-600">{log.note}</p>}
                  <p className="mt-1.5 text-[11px] text-slate-400">توسط {log.actor_name || "سیستم"}</p>
                </div>
                <span className="shrink-0 text-[11px] text-slate-400" title={formatDateTimeFa(log.created_at)}>
                  {formatRelativeTime(log.created_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
