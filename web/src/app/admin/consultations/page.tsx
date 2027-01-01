"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Clock,
  Headset,
  MapPin,
  MessageSquareText,
  Phone,
  RefreshCw,
  Save,
  TriangleAlert,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { ReviewTabs } from "@/components/admin/review-tabs";
import { useModerationList } from "@/components/admin/use-moderation-list";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import {
  CONSULTATION_STATUS_BADGE,
  CONSULTATION_STATUS_LABEL,
} from "@/lib/constants";
import { formatDateFa, formatDateTimeFa, formatRelativeTime } from "@/lib/format";
import type { ConsultationRequest, ConsultationStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const TABS: { value: ConsultationStatus; label: string; tone: "amber" | "sky" | "emerald" | "default" }[] = [
  { value: "new", label: "جدید", tone: "amber" },
  { value: "contacted", label: "تماس گرفته شد", tone: "sky" },
  { value: "scheduled", label: "زمان‌بندی شد", tone: "default" },
  { value: "completed", label: "انجام شد", tone: "emerald" },
  { value: "cancelled", label: "لغو شد", tone: "default" },
];

const STATUS_OPTIONS: ConsultationStatus[] = [
  "new",
  "contacted",
  "scheduled",
  "completed",
  "cancelled",
];

function ConsultationSkeleton() {
  return (
    <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
      <div className="space-y-3">
        <div className="skeleton h-5 w-40 rounded-full" />
        <div className="skeleton h-5 w-2/3" />
        <div className="skeleton h-4 w-1/2" />
        <div className="skeleton h-16 w-full" />
      </div>
    </div>
  );
}

export default function AdminConsultationsPage() {
  const [status, setStatus] = useState<ConsultationStatus>("new");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useModerationList<
    ConsultationRequest,
    Record<ConsultationStatus, number>
  >("/consultations/", status, page);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [draftStatus, setDraftStatus] = useState<ConsultationStatus>("new");
  const [draftNote, setDraftNote] = useState("");
  const [saving, setSaving] = useState(false);

  const counts =
    data?.counts ||
    ({ new: 0, contacted: 0, scheduled: 0, completed: 0, cancelled: 0 } as Record<
      ConsultationStatus,
      number
    >);
  const results = data?.results || [];

  const changeTab = (next: ConsultationStatus) => {
    setStatus(next);
    setPage(1);
    setEditingId(null);
  };

  const startEdit = (item: ConsultationRequest) => {
    setEditingId(item.id);
    setDraftStatus(item.status);
    setDraftNote(item.admin_note || "");
  };

  const cancelEdit = () => {
    if (saving) return;
    setEditingId(null);
    setDraftNote("");
  };

  const saveEdit = async (item: ConsultationRequest) => {
    if (saving) return;
    setSaving(true);
    try {
      await apiFetch<{ detail: string; consultation: ConsultationRequest }>(
        `/consultations/${item.id}/`,
        {
          method: "PATCH",
          body: { status: draftStatus, admin_note: draftNote.trim() },
        },
      );
      toast.success("درخواست مشاوره به‌روزرسانی شد.");
      setEditingId(null);
      if (draftStatus !== status && results.length === 1 && page > 1) {
        setPage((value) => value - 1);
      } else {
        reload();
      }
    } catch (err) {
      toast.error(extractErrorMessages(err)[0] || "به‌روزرسانی درخواست مشاوره ممکن نشد.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-ink">درخواست‌های مشاوره</h2>
          <p className="mt-1.5 max-w-3xl text-sm leading-7 text-slate-500">
            درخواست‌های ثبت‌شده از صفحه «مشاوره تخصصی» را ببینید، پس از تماس وضعیت آن‌ها را به‌روزرسانی کنید و
            یادداشت کارشناس ثبت کنید.
          </p>
        </div>
        <button
          type="button"
          onClick={reload}
          disabled={loading}
          className="btn-secondary !py-2.5 !text-xs"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          به‌روزرسانی
        </button>
      </div>

      <ReviewTabs
        ariaLabel="وضعیت درخواست‌های مشاوره"
        value={status}
        onChange={changeTab}
        tabs={TABS.map((tab) => ({ ...tab, count: counts[tab.value] }))}
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <ConsultationSkeleton key={index} />
          ))}
        </div>
      ) : error || !data ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-rose-200 bg-rose-50/40 px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-rose-500 shadow-sm ring-1 ring-rose-100">
            <TriangleAlert className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-base font-bold text-ink">دریافت فهرست درخواست‌ها ممکن نشد</h3>
          <p className="mt-2 max-w-md text-sm leading-7 text-slate-500">
            {error || "لطفاً دوباره تلاش کنید."}
          </p>
          <button type="button" onClick={reload} className="btn-primary mt-5">
            <RefreshCw className="h-4 w-4" />
            تلاش دوباره
          </button>
        </div>
      ) : results.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
            <Headset className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-base font-bold text-ink">
            درخواست مشاوره‌ای در وضعیت «{CONSULTATION_STATUS_LABEL[status]}» وجود ندارد
          </h3>
          <p className="mt-2 max-w-md text-sm leading-7 text-slate-500">
            وقتی کاربران فرم مشاوره را ارسال کنند، درخواست‌های جدید در همین بخش نمایش داده می‌شوند.
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3.5">
            {results.map((item) => {
              const isEditing = editingId === item.id;
              return (
                <article
                  key={item.id}
                  className="rounded-2xl border border-line bg-white p-4 shadow-[0_12px_34px_-28px_rgba(16,28,44,0.4)] sm:p-5"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold",
                        CONSULTATION_STATUS_BADGE[item.status] || "bg-slate-100 text-slate-600",
                      )}
                    >
                      <Headset className="h-3 w-3" />
                      {item.status_label || CONSULTATION_STATUS_LABEL[item.status]}
                    </span>
                    <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-bold text-brand">
                      {item.topic_label}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                      {item.preferred_channel_label}
                    </span>
                    <span
                      dir="ltr"
                      className="rounded-full bg-ink px-2.5 py-1 text-[11px] font-black tracking-wider text-white"
                    >
                      {item.tracking_code}
                    </span>
                    <span className="mr-auto text-[11px] text-slate-400" title={formatDateTimeFa(item.created_at)}>
                      {formatDateTimeFa(item.created_at)} · {formatRelativeTime(item.created_at)}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <h3 className="inline-flex items-center gap-2 text-base font-black text-ink">
                      <UserRound className="h-4 w-4 text-slate-400" />
                      {item.full_name}
                    </h3>
                    <a
                      href={`tel:${item.phone}`}
                      dir="ltr"
                      className="inline-flex items-center gap-1.5 text-sm font-black text-brand hover:underline"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {item.phone}
                    </a>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
                    {item.city_name && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {item.city_name}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {item.preferred_time_label}
                    </span>
                    {item.preferred_date && (
                      <span className="inline-flex items-center gap-1">
                        <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                        تاریخ پیشنهادی: {formatDateFa(item.preferred_date)}
                      </span>
                    )}
                    {item.budget && (
                      <span className="inline-flex items-center gap-1">
                        <Wallet className="h-3.5 w-3.5 text-slate-400" />
                        بودجه: <span className="font-bold text-slate-700">{item.budget}</span>
                      </span>
                    )}
                  </div>

                  {item.message && (
                    <div className="mt-3 rounded-xl bg-slate-50 px-3.5 py-3">
                      <p className="mb-1 flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                        <MessageSquareText className="h-3.5 w-3.5" />
                        توضیحات درخواست‌کننده
                      </p>
                      <p className="whitespace-pre-line text-xs leading-7 text-slate-700">{item.message}</p>
                    </div>
                  )}

                  {item.admin_note && !isEditing && (
                    <div className="mt-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[11px] leading-6 text-slate-500">
                      <span className="font-bold text-slate-700">یادداشت کارشناس: </span>
                      {item.admin_note}
                    </div>
                  )}

                  {isEditing ? (
                    <div className="mt-4 rounded-2xl border border-brand/20 bg-brand-soft/40 p-4">
                      <div className="grid gap-3 sm:grid-cols-[200px_1fr]">
                        <div>
                          <label
                            htmlFor={`consultation-status-${item.id}`}
                            className="mb-1.5 block text-[11px] font-bold text-slate-600"
                          >
                            وضعیت درخواست
                          </label>
                          <select
                            id={`consultation-status-${item.id}`}
                            value={draftStatus}
                            onChange={(event) => setDraftStatus(event.target.value as ConsultationStatus)}
                            className="input-field !py-2.5 !text-xs"
                          >
                            {STATUS_OPTIONS.map((value) => (
                              <option key={value} value={value}>
                                {CONSULTATION_STATUS_LABEL[value]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label
                            htmlFor={`consultation-note-${item.id}`}
                            className="mb-1.5 block text-[11px] font-bold text-slate-600"
                          >
                            یادداشت کارشناس
                          </label>
                          <textarea
                            id={`consultation-note-${item.id}`}
                            value={draftNote}
                            onChange={(event) => setDraftNote(event.target.value)}
                            rows={2}
                            maxLength={2000}
                            placeholder="مثلاً: با کاربر تماس گرفته شد و جلسه حضوری برای پنجشنبه هماهنگ شد."
                            className="input-field !py-2.5 !text-xs leading-6"
                          />
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={cancelEdit}
                          disabled={saving}
                          className="btn-secondary !px-3.5 !py-2 !text-xs"
                        >
                          <X className="h-3.5 w-3.5" />
                          انصراف
                        </button>
                        <button
                          type="button"
                          onClick={() => void saveEdit(item)}
                          disabled={saving}
                          className="btn-primary !px-4 !py-2 !text-xs disabled:opacity-60"
                        >
                          <Save className="h-3.5 w-3.5" />
                          {saving ? "در حال ذخیره…" : "ذخیره تغییرات"}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3.5">
                      <Link
                        href={`/consultation?topic=${item.topic}#consultation-form`}
                        target="_blank"
                        className="btn-secondary !px-3.5 !py-2 !text-xs"
                      >
                        صفحه مشاوره
                      </Link>
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="btn-primary !px-4 !py-2 !text-xs"
                      >
                        <Headset className="h-3.5 w-3.5" />
                        پیگیری و تغییر وضعیت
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
                <span className="px-2 text-xs font-semibold text-slate-500">
                  صفحه {page} از {data.total_pages}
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
          </div>
        </>
      )}
    </div>
  );
}
