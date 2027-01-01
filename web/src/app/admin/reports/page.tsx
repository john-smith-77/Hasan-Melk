"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Archive,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  ImageOff,
  MessageSquareText,
  Phone,
  RefreshCw,
  TriangleAlert,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";

import { ReviewTabs } from "@/components/admin/review-tabs";
import { useModerationList } from "@/components/admin/use-moderation-list";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import { STATUS_BADGE_CLASS, STATUS_LABEL } from "@/lib/constants";
import { formatDateTimeFa, formatNumber, formatRelativeTime } from "@/lib/format";
import { listingPath } from "@/lib/listings";
import type { ListingStatus, ReportAdmin } from "@/lib/types";
import { cn } from "@/lib/utils";

type ReportTab = "new" | "reviewed" | "dismissed";
type ResolveAction = "mark_reviewed" | "dismiss" | "remove_listing";

interface ReportCounts {
  new: number;
  reviewed: number;
  dismissed: number;
}

const TABS: { value: ReportTab; label: string; tone: "amber" | "emerald" | "default" }[] = [
  { value: "new", label: "گزارش‌های جدید", tone: "amber" },
  { value: "reviewed", label: "بررسی‌شده", tone: "emerald" },
  { value: "dismissed", label: "ردشده", tone: "default" },
];

const EMPTY_COUNTS: ReportCounts = { new: 0, reviewed: 0, dismissed: 0 };

const REPORT_STATUS_BADGE: Record<string, string> = {
  new: "bg-amber-100 text-amber-800",
  reviewed: "bg-sky-100 text-sky-800",
  dismissed: "bg-slate-100 text-slate-500",
};

const REPORT_STATUS_LABEL: Record<string, string> = {
  new: "گزارش جدید",
  reviewed: "بررسی‌شده",
  dismissed: "ردشده",
};

const ACTION_META: Record<
  ResolveAction,
  {
    title: string;
    confirmLabel: string;
    tone: "primary" | "dark" | "danger";
    boxClass: string;
    icon: React.ReactNode;
    description: (report: ReportAdmin) => string;
    notePlaceholder: string;
  }
> = {
  mark_reviewed: {
    title: "بررسی و بستن گزارش",
    confirmLabel: "ثبت بررسی",
    tone: "primary",
    boxClass: "border-sky-200 bg-sky-50 text-sky-900",
    icon: <Eye className="h-5 w-5" />,
    description: (report) =>
      `گزارش مربوط به «${report.listing_title}» بررسی شد و بدون نیاز به اقدام دیگری بسته می‌شود. آگهی تغییری نمی‌کند.`,
    notePlaceholder: "مثلاً: با آگهی‌دهنده تماس گرفته شد و توضیحات کافی بود.",
  },
  dismiss: {
    title: "رد گزارش تخلف",
    confirmLabel: "رد گزارش",
    tone: "dark",
    boxClass: "border-slate-200 bg-slate-50 text-slate-700",
    icon: <EyeOff className="h-5 w-5" />,
    description: (report) =>
      `گزارش مربوط به «${report.listing_title}» رد می‌شود. از نظر شما این گزارش تخلف محسوب نمی‌شود و آگهی روی سایت باقی می‌ماند.`,
    notePlaceholder: "مثلاً: آگهی با قوانین مطابقت دارد و اطلاعات آن نادرست نیست.",
  },
  remove_listing: {
    title: "بایگانی آگهی به دلیل گزارش تخلف",
    confirmLabel: "بایگانی آگهی و بستن گزارش",
    tone: "danger",
    boxClass: "border-rose-200 bg-rose-50 text-rose-800",
    icon: <Archive className="h-5 w-5" />,
    description: (report) =>
      `آگهی «${report.listing_title}» بایگانی و از دید عموم پنهان می‌شود و گزارش تخلف نیز «بررسی‌شده» ثبت می‌گردد. آگهی‌دهنده دیگر نمی‌تواند این آگهی را ویرایش یا منتشر کند.`,
    notePlaceholder: "مثلاً: آگهی تکراری است و قیمت واقعی را نمایش نمی‌دهد.",
  },
};

function ReportCardSkeleton() {
  return (
    <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="skeleton h-24 w-full shrink-0 rounded-xl sm:w-36" />
        <div className="flex-1 space-y-3">
          <div className="skeleton h-5 w-32 rounded-full" />
          <div className="skeleton h-5 w-2/3" />
          <div className="skeleton h-4 w-1/2" />
          <div className="skeleton h-16 w-full" />
        </div>
      </div>
    </div>
  );
}

export default function AdminReportsPage() {
  const [status, setStatus] = useState<ReportTab>("new");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useModerationList<ReportAdmin, ReportCounts>(
    "/moderation/reports/",
    status,
    page,
  );

  const [target, setTarget] = useState<{ report: ReportAdmin; action: ResolveAction } | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const counts = data?.counts || EMPTY_COUNTS;
  const results = data?.results || [];
  const currentTab = TABS.find((tab) => tab.value === status) || TABS[0];

  const changeTab = (next: ReportTab) => {
    setStatus(next);
    setPage(1);
  };

  const openAction = (report: ReportAdmin, action: ResolveAction) => {
    setTarget({ report, action });
    setNote("");
  };

  const closeAction = () => {
    if (busy) return;
    setTarget(null);
    setNote("");
  };

  const confirmAction = async () => {
    if (!target || busy) return;
    setBusy(true);
    try {
      const result = await apiFetch<{ detail: string; report: ReportAdmin }>(
        `/moderation/reports/${target.report.id}/resolve/`,
        { method: "POST", body: { action: target.action, note: note.trim() } },
      );
      toast.success(result.detail || "گزارش بررسی و ثبت شد.");
      setTarget(null);
      setNote("");
      if (results.length === 1 && page > 1) setPage((value) => value - 1);
      else reload();
    } catch (err) {
      toast.error(extractErrorMessages(err)[0] || "ثبت نتیجه بررسی گزارش ممکن نشد.");
    } finally {
      setBusy(false);
    }
  };

  const meta = target ? ACTION_META[target.action] : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-ink">گزارش‌های تخلف</h2>
          <p className="mt-1.5 max-w-3xl text-sm leading-7 text-slate-500">
            گزارش‌های کاربران درباره آگهی‌های مشکوک را بررسی کنید. می‌توانید گزارش را بدون تغییر آگهی ببندید یا رد کنید،
            یا در صورت تخلف، آگهی را بایگانی کنید. نتیجه همه اقدامات در تاریخچه پنل مدیریت ثبت می‌شود.
          </p>
        </div>
        <button type="button" onClick={reload} disabled={loading} className="btn-secondary !py-2.5 !text-xs">
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          به‌روزرسانی
        </button>
      </div>

      <ReviewTabs
        ariaLabel="وضعیت گزارش‌ها"
        value={status}
        onChange={changeTab}
        tabs={TABS.map((tab) => ({ ...tab, count: counts[tab.value] }))}
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <ReportCardSkeleton key={index} />
          ))}
        </div>
      ) : error || !data ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-rose-200 bg-rose-50/40 px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-rose-500 shadow-sm ring-1 ring-rose-100">
            <TriangleAlert className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-base font-bold text-ink">دریافت فهرست گزارش‌ها ممکن نشد</h3>
          <p className="mt-2 max-w-md text-sm leading-7 text-slate-500">{error || "لطفاً دوباره تلاش کنید."}</p>
          <button type="button" onClick={reload} className="btn-primary mt-5">
            <RefreshCw className="h-4 w-4" />
            تلاش دوباره
          </button>
        </div>
      ) : results.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
            {status === "new" ? <Flag className="h-6 w-6" /> : status === "reviewed" ? <UserCheck className="h-6 w-6" /> : <EyeOff className="h-6 w-6" />}
          </span>
          <h3 className="mt-4 text-base font-bold text-ink">
            {status === "new"
              ? "گزارش تخلف جدیدی وجود ندارد"
              : status === "reviewed"
                ? "گزارش بررسی‌شده‌ای وجود ندارد"
                : "گزارش ردشده‌ای وجود ندارد"}
          </h3>
          <p className="mt-2 max-w-md text-sm leading-7 text-slate-500">
            {status === "new"
              ? "وقتی کاربران آگهی مشکوکی را گزارش کنند، گزارش آن‌ها در همین بخش نمایش داده می‌شود."
              : "برای مشاهده وضعیت‌های دیگر از تب‌های بالا استفاده کنید."}
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3.5">
            {results.map((report) => {
              const listingActive = report.listing_status === "active";
              const isNew = report.status === "new";
              return (
                <article
                  key={report.id}
                  className="rounded-2xl border border-line bg-white p-4 shadow-[0_12px_34px_-28px_rgba(16,28,44,0.4)] sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row">
                    {/* Listing thumbnail */}
                    <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-24 sm:w-36">
                      {report.listing_cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={report.listing_cover}
                          alt={report.listing_title}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <span className="flex h-full w-full flex-col items-center justify-center gap-1 text-slate-400">
                          <ImageOff className="h-5 w-5" />
                          <span className="text-[10px]">بدون تصویر</span>
                        </span>
                      )}
                    </div>

                    {/* Info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold",
                            REPORT_STATUS_BADGE[report.status] || "bg-slate-100 text-slate-600",
                          )}
                        >
                          <Flag className="h-3 w-3" />
                          {REPORT_STATUS_LABEL[report.status] || report.status_label}
                        </span>
                        <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 ring-1 ring-rose-100">
                          {report.reason_label}
                        </span>
                        {report.listing_status && (
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-1 text-[11px] font-bold",
                              STATUS_BADGE_CLASS[report.listing_status as ListingStatus] ||
                                "bg-slate-100 text-slate-600",
                            )}
                          >
                            وضعیت آگهی:{" "}
                            {STATUS_LABEL[report.listing_status as ListingStatus] || report.listing_status}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2 text-base font-black leading-7 text-ink">{report.listing_title}</h3>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
                        <span title={formatDateTimeFa(report.created_at)}>
                          گزارش در {formatDateTimeFa(report.created_at)} ({formatRelativeTime(report.created_at)})
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          گزارش‌دهنده:{" "}
                          {report.reporter_phone ? (
                            <span dir="ltr" className="font-bold text-slate-700">
                              {report.reporter_phone}
                            </span>
                          ) : (
                            "کاربر مهمان / حذف‌شده"
                          )}
                        </span>
                        {listingActive && (
                          <Link
                            href={listingPath(report.listing_slug)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-bold text-brand hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            مشاهده صفحه آگهی
                          </Link>
                        )}
                      </div>

                      <div className="mt-3 rounded-xl bg-slate-50 px-3.5 py-3">
                        <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                          <MessageSquareText className="h-3.5 w-3.5" />
                          توضیحات گزارش‌دهنده
                        </p>
                        <p className="whitespace-pre-line text-xs leading-7 text-slate-700">
                          {report.description?.trim() || "توضیح بیشتری توسط گزارش‌دهنده ثبت نشده است."}
                        </p>
                      </div>

                      {(report.admin_note || report.reviewed_at) && (
                        <div className="mt-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[11px] leading-6 text-slate-500">
                          {report.admin_note && (
                            <p>
                              <span className="font-bold text-slate-700">یادداشت بررسی: </span>
                              {report.admin_note}
                            </p>
                          )}
                          {(report.reviewed_by_name || report.reviewed_at) && (
                            <p className="mt-0.5 text-slate-400">
                              {report.reviewed_by_name ? `بررسی توسط ${report.reviewed_by_name}` : "بررسی‌شده"}
                              {report.reviewed_at ? ` · ${formatDateTimeFa(report.reviewed_at)}` : ""}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {isNew && (
                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3.5">
                      <button
                        type="button"
                        onClick={() => openAction(report, "dismiss")}
                        disabled={busy}
                        className="inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-500 transition hover:bg-slate-100 hover:text-ink disabled:opacity-60"
                      >
                        <EyeOff className="h-4 w-4" />
                        رد گزارش
                      </button>
                      <button
                        type="button"
                        onClick={() => openAction(report, "remove_listing")}
                        disabled={busy || report.listing_status === "archived"}
                        title={
                          report.listing_status === "archived" ? "این آگهی قبلاً بایگانی شده است" : undefined
                        }
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Archive className="h-4 w-4" />
                        بایگانی آگهی
                      </button>
                      <button
                        type="button"
                        onClick={() => openAction(report, "mark_reviewed")}
                        disabled={busy}
                        className="btn-primary !py-2 !text-xs"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        بررسی و بستن گزارش
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>

          <div className="flex flex-col items-center gap-2">
            {data.total_pages > 1 && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  disabled={page <= 1}
                  className="btn-secondary !px-3.5 !py-2 !text-xs"
                >
                  قبلی
                </button>
                <span className="px-2 text-xs font-bold text-slate-600">
                  صفحه {formatNumber(data.page)} از {formatNumber(data.total_pages)}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.min(data.total_pages, value + 1))}
                  disabled={page >= data.total_pages}
                  className="btn-secondary !px-3.5 !py-2 !text-xs"
                >
                  بعدی
                </button>
              </div>
            )}
            <p className="text-[11px] text-slate-400">
              {formatNumber(data.count)} گزارش در وضعیت «{currentTab.label}»
            </p>
          </div>
        </>
      )}

      <ConfirmDialog
        open={target !== null && meta !== null}
        title={meta?.title || ""}
        description={target && meta ? meta.description(target.report) : undefined}
        confirmLabel={meta?.confirmLabel || "تأیید"}
        tone={meta?.tone || "primary"}
        loading={busy}
        onConfirm={() => void confirmAction()}
        onCancel={closeAction}
      >
        {target && meta && (
          <div
            className={cn(
              "flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-6",
              meta.boxClass,
            )}
          >
            <span className="mt-0.5 shrink-0">{meta.icon}</span>
            <div className="min-w-0">
              <p className="font-bold">«{target.report.listing_title}»</p>
              <p className="mt-0.5 text-[11px] opacity-80">
                گزارش‌دهنده: {target.report.reporter_phone || "نامشخص"} · دلیل: {target.report.reason_label}
              </p>
            </div>
          </div>
        )}
        <div className="mt-4">
          <label htmlFor="report-admin-note" className="label-base">
            یادداشت بررسی <span className="text-xs font-normal text-slate-400">(اختیاری)</span>
          </label>
          <textarea
            id="report-admin-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className="input-base min-h-20 resize-y text-sm leading-7"
            placeholder={meta?.notePlaceholder}
            maxLength={500}
            rows={3}
            disabled={busy}
          />
          <div className="mt-1 flex items-center justify-between">
            <p className="helper-text">این یادداشت در تاریخچه بررسی‌ها ثبت می‌شود.</p>
            <span className="text-[11px] text-slate-400">{formatNumber(note.length)} / ۵۰۰</span>
          </div>
        </div>
      </ConfirmDialog>
    </div>
  );
}
