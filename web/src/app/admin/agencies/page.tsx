"use client";

import { useState } from "react";
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  Check,
  Clock,
  ExternalLink,
  FileBadge2,
  FileImage,
  MapPin,
  Phone,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { ReviewTabs } from "@/components/admin/review-tabs";
import { useModerationList } from "@/components/admin/use-moderation-list";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import { formatDateFa, formatDateTimeFa, formatNumber } from "@/lib/format";
import type { AgencyMe } from "@/lib/types";
import { cn } from "@/lib/utils";

type AgencyTab = "pending" | "verified" | "rejected";

interface AgencyCounts {
  pending: number;
  verified: number;
  rejected: number;
}

const TABS: { value: AgencyTab; label: string; tone: "amber" | "emerald" | "rose" }[] = [
  { value: "pending", label: "در انتظار تأیید", tone: "amber" },
  { value: "verified", label: "تأییدشده", tone: "emerald" },
  { value: "rejected", label: "ردشده", tone: "rose" },
];

const EMPTY_COUNTS: AgencyCounts = { pending: 0, verified: 0, rejected: 0 };

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800",
  verified: "bg-emerald-100 text-emerald-800",
  rejected: "bg-rose-100 text-rose-700",
  suspended: "bg-slate-200 text-slate-600",
};

function AgencyCardSkeleton() {
  return (
    <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row">
        <div className="skeleton h-20 w-20 shrink-0 rounded-2xl" />
        <div className="flex-1 space-y-3">
          <div className="skeleton h-5 w-1/3" />
          <div className="skeleton h-4 w-1/2" />
          <div className="skeleton h-4 w-2/3" />
          <div className="skeleton h-24 w-full" />
        </div>
      </div>
    </div>
  );
}

export default function AdminAgenciesPage() {
  const [status, setStatus] = useState<AgencyTab>("pending");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useModerationList<AgencyMe, AgencyCounts>(
    "/moderation/agencies/",
    status,
    page,
  );

  const [approveTarget, setApproveTarget] = useState<AgencyMe | null>(null);
  const [rejectTarget, setRejectTarget] = useState<AgencyMe | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);

  const counts = data?.counts || EMPTY_COUNTS;
  const results = data?.results || [];

  const changeTab = (next: AgencyTab) => {
    setStatus(next);
    setPage(1);
  };

  const afterRemoval = () => {
    if (results.length === 1 && page > 1) setPage((value) => value - 1);
    else reload();
  };

  const confirmApprove = async () => {
    if (!approveTarget || busy) return;
    setBusy("approve");
    try {
      const result = await apiFetch<{ detail: string; agency: AgencyMe }>(
        `/moderation/agencies/${approveTarget.id}/approve/`,
        { method: "POST" },
      );
      toast.success(result.detail || "پروانه آژانس تأیید شد.");
      setApproveTarget(null);
      afterRemoval();
    } catch (err) {
      toast.error(extractErrorMessages(err)[0] || "تأیید آژانس ممکن نشد.");
    } finally {
      setBusy(null);
    }
  };

  const openReject = (agency: AgencyMe) => {
    setRejectTarget(agency);
    setRejectReason("");
    setRejectError(null);
  };

  const confirmReject = async () => {
    if (!rejectTarget || busy) return;
    const reason = rejectReason.trim();
    if (reason.length < 3) {
      setRejectError("دلیل رد پروانه آژانس را بنویسید (حداقل ۳ حرف).");
      return;
    }
    setBusy("reject");
    setRejectError(null);
    try {
      const result = await apiFetch<{ detail: string; agency: AgencyMe }>(
        `/moderation/agencies/${rejectTarget.id}/reject/`,
        { method: "POST", body: { reason } },
      );
      toast.success(result.detail || "آژانس رد شد و دلیل آن برای مدیر آژانس نمایش داده می‌شود.");
      setRejectTarget(null);
      afterRemoval();
    } catch (err) {
      const messages = extractErrorMessages(err);
      setRejectError(messages[0] || "رد آژانس ممکن نشد.");
    } finally {
      setBusy(null);
    }
  };

  const currentTab = TABS.find((tab) => tab.value === status) || TABS[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-ink">تأیید آژانس‌ها</h2>
          <p className="mt-1.5 max-w-3xl text-sm leading-7 text-slate-500">
            تصویر پروانه کسب و شماره پروانه را با اطلاعات ثبت‌شده تطبیق دهید. آژانس‌های تأییدشده در صفحه عمومی
            «آژانس‌های املاک» نمایش داده می‌شوند و آگهی‌های آن‌ها نشان «پروانه آژانس تأییدشده» می‌گیرد.
          </p>
        </div>
        <button type="button" onClick={reload} disabled={loading} className="btn-secondary !py-2.5 !text-xs">
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          به‌روزرسانی
        </button>
      </div>

      <ReviewTabs
        ariaLabel="وضعیت آژانس‌ها"
        value={status}
        onChange={changeTab}
        tabs={TABS.map((tab) => ({ ...tab, count: counts[tab.value] }))}
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <AgencyCardSkeleton key={index} />
          ))}
        </div>
      ) : error || !data ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-rose-200 bg-rose-50/40 px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-rose-500 shadow-sm ring-1 ring-rose-100">
            <TriangleAlert className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-base font-bold text-ink">دریافت فهرست آژانس‌ها ممکن نشد</h3>
          <p className="mt-2 max-w-md text-sm leading-7 text-slate-500">{error || "لطفاً دوباره تلاش کنید."}</p>
          <button type="button" onClick={reload} className="btn-primary mt-5">
            <RefreshCw className="h-4 w-4" />
            تلاش دوباره
          </button>
        </div>
      ) : results.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
            {status === "pending" ? <Building2 className="h-6 w-6" /> : status === "verified" ? <ShieldCheck className="h-6 w-6" /> : <ShieldAlert className="h-6 w-6" />}
          </span>
          <h3 className="mt-4 text-base font-bold text-ink">
            {status === "pending"
              ? "درخواست تأیید آژانسی در صف نیست"
              : status === "verified"
                ? "هنوز آژانس تأییدشده‌ای ثبت نشده است"
                : "آژانس ردشده‌ای وجود ندارد"}
          </h3>
          <p className="mt-2 max-w-md text-sm leading-7 text-slate-500">
            {status === "pending"
              ? "درخواست‌های جدید آژانس‌ها پس از ثبت پروانه کسب توسط مدیر آژانس در همین صف نمایش داده می‌شود."
              : "برای مشاهده وضعیت‌های دیگر از تب‌های بالا استفاده کنید."}
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3.5">
            {results.map((agency) => {
              const hasLicenseImage = Boolean(agency.license_image_url);
              return (
                <article
                  key={agency.id}
                  className="rounded-2xl border border-line bg-white p-4 shadow-[0_12px_34px_-28px_rgba(16,28,44,0.4)] sm:p-5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row">
                    {/* Identity */}
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      <span className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-100 text-slate-400 ring-1 ring-slate-200">
                        {agency.logo_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={agency.logo_url} alt={agency.name} className="h-full w-full object-cover" />
                        ) : (
                          <Building2 className="h-7 w-7" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-black text-ink sm:text-lg">{agency.name}</h3>
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-1 text-[11px] font-bold",
                              STATUS_BADGE[agency.status] || "bg-slate-100 text-slate-600",
                            )}
                          >
                            {agency.status_label}
                          </span>
                          {agency.status === "verified" && agency.verified_at && (
                            <span className="text-[11px] text-slate-400">
                              تأیید در {formatDateFa(agency.verified_at)}
                            </span>
                          )}
                        </div>

                        <dl className="mt-2.5 grid gap-x-5 gap-y-1.5 text-xs text-slate-600 sm:grid-cols-2">
                          <div className="flex items-center gap-1.5">
                            <FileBadge2 className="h-3.5 w-3.5 shrink-0 text-brand" />
                            <dt className="text-slate-400">شماره پروانه:</dt>
                            <dd className="font-bold text-ink">{agency.license_number}</dd>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <dt className="text-slate-400">شهر:</dt>
                            <dd className="font-medium text-ink">{agency.city_name}</dd>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <UserRound className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <dt className="text-slate-400">مدیر آژانس:</dt>
                            <dd className="font-medium text-ink">
                              {agency.owner_name?.trim() || "بدون نام"}{" "}
                              {agency.owner_phone && (
                                <span dir="ltr" className="font-bold text-slate-600">
                                  ({agency.owner_phone})
                                </span>
                              )}
                            </dd>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <dt className="text-slate-400">تلفن دفتر:</dt>
                            <dd className="font-medium text-ink" dir="ltr">
                              {agency.phone || "ثبت نشده"}
                            </dd>
                          </div>
                          {agency.address && (
                            <div className="flex items-start gap-1.5 sm:col-span-2">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                              <dt className="shrink-0 text-slate-400">نشانی دفتر:</dt>
                              <dd className="font-medium text-ink">{agency.address}</dd>
                            </div>
                          )}
                          <div className="flex items-center gap-1.5">
                            <CalendarDays className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <dt className="text-slate-400">ثبت در سامانه:</dt>
                            <dd className="font-medium text-ink">{formatDateTimeFa(agency.created_at)}</dd>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <dt className="text-slate-400">آگهی‌های فعال:</dt>
                            <dd className="font-medium text-ink">{formatNumber(agency.active_listings_count)} آگهی</dd>
                          </div>
                        </dl>

                        {agency.bio && (
                          <p className="mt-3 max-h-32 overflow-y-auto whitespace-pre-line rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-7 text-slate-600">
                            {agency.bio}
                          </p>
                        )}

                        {agency.status === "rejected" && agency.rejection_reason && (
                          <p className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs leading-7 text-rose-700 ring-1 ring-rose-100">
                            <span className="font-bold">دلیل رد: </span>
                            {agency.rejection_reason}
                          </p>
                        )}

                        {agency.status === "verified" && (
                          <a
                            href={`/agencies/${encodeURIComponent(agency.slug)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-brand hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            مشاهده پروفایل عمومی آژانس
                          </a>
                        )}
                      </div>
                    </div>

                    {/* License image */}
                    <div className="w-full shrink-0 lg:w-64">
                      <p className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-500">
                        <FileImage className="h-3.5 w-3.5" />
                        تصویر پروانه کسب
                      </p>
                      {hasLicenseImage ? (
                        <a
                          href={agency.license_image_url as string}
                          target="_blank"
                          rel="noreferrer"
                          title="مشاهده تصویر پروانه در اندازه کامل"
                          className="group relative block h-44 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={agency.license_image_url as string}
                            alt={`تصویر پروانه کسب ${agency.name}`}
                            className="h-full w-full object-contain transition group-hover:scale-[1.02]"
                            loading="lazy"
                          />
                          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-lg bg-ink/75 px-2 py-1 text-[10px] font-bold text-white backdrop-blur">
                            <ExternalLink className="h-3 w-3" />
                            نمایش کامل تصویر
                          </span>
                        </a>
                      ) : (
                        <div className="flex h-44 w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-amber-300 bg-amber-50 px-4 text-center text-xs leading-6 text-amber-800">
                          <FileImage className="h-6 w-6" />
                          تصویر پروانه کسب بارگذاری نشده است. پیش از تأیید، از مدیر آژانس بخواهید تصویر پروانه را بارگذاری
                          کند.
                        </div>
                      )}
                      <p className="mt-2 text-[11px] leading-6 text-slate-400">
                        نام آژانس، شماره پروانه و تصویر بارگذاری‌شده باید با هم مطابقت داشته باشند.
                      </p>
                    </div>
                  </div>

                  {agency.status === "pending" && (
                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3.5">
                      <button
                        type="button"
                        onClick={() => openReject(agency)}
                        disabled={busy !== null}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60"
                      >
                        <X className="h-4 w-4" />
                        رد پروانه
                      </button>
                      <button
                        type="button"
                        onClick={() => setApproveTarget(agency)}
                        disabled={busy !== null || !hasLicenseImage}
                        title={!hasLicenseImage ? "ابتدا باید تصویر پروانه کسب بارگذاری شود" : undefined}
                        className="btn-primary !py-2 !text-xs"
                      >
                        <Check className="h-4 w-4" />
                        تأیید پروانه آژانس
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
              {formatNumber(data.count)} آژانس در وضعیت «{currentTab.label}»
            </p>
          </div>
        </>
      )}

      {/* Approve dialog */}
      <ConfirmDialog
        open={approveTarget !== null}
        title="تأیید پروانه آژانس"
        description={`با تأیید «${approveTarget?.name || ""}»، پروفایل آژانس در صفحه عمومی آژانس‌ها نمایش داده می‌شود، نشان پروانه تأییدشده به آگهی‌های فعال آن اضافه می‌شود و امکان انتشار آگهی به نام آژانس فراهم می‌گردد.`}
        confirmLabel="تأیید پروانه"
        tone="primary"
        loading={busy === "approve"}
        onConfirm={() => void confirmApprove()}
        onCancel={() => {
          if (busy !== "approve") setApproveTarget(null);
        }}
      >
        {approveTarget && (
          <div className="space-y-3 rounded-2xl bg-slate-50 p-3.5 text-xs leading-6 text-slate-600">
            <p>
              <span className="font-bold text-ink">آژانس: </span>
              {approveTarget.name}
            </p>
            <p>
              <span className="font-bold text-ink">شماره پروانه: </span>
              {approveTarget.license_number}
            </p>
            <p>
              <span className="font-bold text-ink">مدیر آژانس: </span>
              {approveTarget.owner_name?.trim() || "بدون نام"}
              {approveTarget.owner_phone ? ` — ${approveTarget.owner_phone}` : ""}
            </p>
            <p className="flex items-start gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-amber-800">
              <Clock className="mt-1 h-3.5 w-3.5 shrink-0" />
              پیش از تأیید حتماً تصویر پروانه کسب را با موارد بالا تطبیق دهید.
            </p>
          </div>
        )}
      </ConfirmDialog>

      {/* Reject dialog */}
      <ConfirmDialog
        open={rejectTarget !== null}
        title="رد پروانه آژانس"
        description={`دلیل رد برای مدیر «${rejectTarget?.name || ""}» نمایش داده می‌شود تا اطلاعات یا تصویر پروانه را اصلاح و دوباره ارسال کند.`}
        confirmLabel="ثبت رد پروانه"
        loading={busy === "reject"}
        onConfirm={() => void confirmReject()}
        onCancel={() => {
          if (busy !== "reject") setRejectTarget(null);
        }}
      >
        <div>
          <label htmlFor="reject-agency-reason" className="label-base">
            دلیل رد پروانه <span className="text-brand">*</span>
          </label>
          <textarea
            id="reject-agency-reason"
            value={rejectReason}
            onChange={(event) => {
              setRejectReason(event.target.value);
              if (rejectError) setRejectError(null);
            }}
            className="input-base min-h-24 resize-y text-sm leading-7"
            placeholder="مثلاً: تصویر پروانه ناخواناست؛ لطفاً تصویر واضح‌تری بارگذاری کنید. یا: شماره پروانه با تصویر بارگذاری‌شده مطابقت ندارد."
            maxLength={500}
            rows={4}
            autoFocus
            aria-invalid={Boolean(rejectError)}
          />
          <div className="mt-1 flex items-center justify-between">
            {rejectError ? (
              <p className="field-error !mt-0">{rejectError}</p>
            ) : (
              <p className="helper-text">حداقل ۳ حرف؛ حداکثر ۵۰۰ حرف.</p>
            )}
            <span className="text-[11px] text-slate-400">{formatNumber(rejectReason.length)} / ۵۰۰</span>
          </div>
        </div>
      </ConfirmDialog>
    </div>
  );
}
