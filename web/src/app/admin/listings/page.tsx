"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  Check,
  CircleDollarSign,
  Clock,
  ExternalLink,
  FileText,
  ImageOff,
  ListChecks,
  MapPin,
  Phone,
  RefreshCw,
  ShieldAlert,
  Star,
  TrendingUp,
  TriangleAlert,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { ReviewTabs } from "@/components/admin/review-tabs";
import { useModerationList } from "@/components/admin/use-moderation-list";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import {
  DEAL_BADGE_CLASS,
  DEAL_BADGE_LABEL,
  PROPERTY_LABEL,
  STATUS_BADGE_CLASS,
  STATUS_LABEL,
  VERIFICATION_LEVELS,
} from "@/lib/constants";
import {
  bedroomsLabel,
  getListingPrice,
  listingPath,
  locationLabel,
} from "@/lib/listings";
import { formatDateFa, formatDateTimeFa, formatNumber, formatToman } from "@/lib/format";
import type { DealType, ListingModeration, ListingStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

type ModerationTab = "pending" | "rejected" | "active" | "closed";

interface ListingCounts {
  pending: number;
  rejected: number;
  active: number;
  closed: number;
}

const TABS: { value: ModerationTab; label: string; tone: "amber" | "rose" | "emerald" | "default" }[] = [
  { value: "pending", label: "در انتظار تأیید", tone: "amber" },
  { value: "rejected", label: "ردشده", tone: "rose" },
  { value: "active", label: "فعال", tone: "emerald" },
  { value: "closed", label: "بسته‌شده", tone: "default" },
];

const EMPTY_COUNTS: ListingCounts = { pending: 0, rejected: 0, active: 0, closed: 0 };

function InvestmentFields({
  enabled,
  onEnabledChange,
  priceGood,
  onPriceGoodChange,
  growth,
  onGrowthChange,
  note,
  onNoteChange,
  noteId,
}: {
  enabled: boolean;
  onEnabledChange: (value: boolean) => void;
  priceGood: boolean;
  onPriceGoodChange: (value: boolean) => void;
  growth: boolean;
  onGrowthChange: (value: boolean) => void;
  note: string;
  onNoteChange: (value: string) => void;
  noteId: string;
}) {
  return (
    <div className="space-y-3">
      <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/60 px-3.5 py-3 text-xs leading-6 text-slate-700">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(event) => onEnabledChange(event.target.checked)}
          className="mt-1 h-4 w-4 accent-emerald-600"
        />
        <span>
          <span className="flex items-center gap-1.5 font-bold text-emerald-800">
            <TrendingUp className="h-3.5 w-3.5" />
            نمایش در تب «سرمایه‌گذاری»
          </span>
          <span className="mt-0.5 block text-slate-500">
            فقط پس از بررسی کارشناسی فعال کنید؛ آگهی در صفحه سرمایه‌گذاری و صفحه جزئیات آن با تحلیل شما نمایش داده می‌شود.
          </span>
        </span>
      </label>
      {enabled && (
        <>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={priceGood}
                onChange={(event) => onPriceGoodChange(event.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
              قیمت مناسب
            </label>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                checked={growth}
                onChange={(event) => onGrowthChange(event.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
              پتانسیل رشد قیمت
            </label>
          </div>
          <div>
            <label htmlFor={noteId} className="label-base">
              تحلیل سرمایه‌گذاری (نمایش عمومی)
            </label>
            <textarea
              id={noteId}
              value={note}
              onChange={(event) => onNoteChange(event.target.value)}
              className="input-base mt-1.5 min-h-20 resize-y text-sm leading-7"
              placeholder="مثلاً: قیمت هر متر پایین‌تر از میانگین منطقه است و محله در حال توسعه است؛ پتانسیل رشد قیمت و اجاره مناسب دارد."
              maxLength={300}
              rows={3}
            />
            <div className="mt-1 flex items-center justify-between">
              <p className="helper-text">حداکثر ۳۰۰ حرف؛ کوتاه و صریح بنویسید.</p>
              <span className="text-[11px] text-slate-400">{formatNumber(note.length)} / ۳۰۰</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function ReviewCardSkeleton() {
  return (
    <div className="rounded-2xl border border-line bg-white p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="skeleton h-40 w-full shrink-0 rounded-xl lg:h-36 lg:w-52" />
        <div className="flex-1 space-y-3">
          <div className="skeleton h-5 w-32 rounded-full" />
          <div className="skeleton h-6 w-2/3" />
          <div className="skeleton h-4 w-1/2" />
          <div className="skeleton h-4 w-1/3" />
          <div className="skeleton h-20 w-full" />
        </div>
      </div>
    </div>
  );
}

export default function AdminListingsPage() {
  const [status, setStatus] = useState<ModerationTab>("pending");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useModerationList<ListingModeration, ListingCounts>(
    "/moderation/listings/",
    status,
    page,
  );

  const [approveTarget, setApproveTarget] = useState<ListingModeration | null>(null);
  const [approveLevel, setApproveLevel] = useState("phone");
  const [approveFeatured, setApproveFeatured] = useState(false);
  const [approveInvest, setApproveInvest] = useState(false);
  const [approvePriceGood, setApprovePriceGood] = useState(false);
  const [approveGrowth, setApproveGrowth] = useState(false);
  const [approveNote, setApproveNote] = useState("");
  const [investTarget, setInvestTarget] = useState<ListingModeration | null>(null);
  const [investEnabled, setInvestEnabled] = useState(false);
  const [investPriceGood, setInvestPriceGood] = useState(false);
  const [investGrowth, setInvestGrowth] = useState(false);
  const [investNote, setInvestNote] = useState("");
  const [rejectTarget, setRejectTarget] = useState<ListingModeration | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"approve" | "reject" | "investment" | null>(null);

  const counts = data?.counts || EMPTY_COUNTS;
  const results = data?.results || [];

  const changeTab = (next: ModerationTab) => {
    setStatus(next);
    setPage(1);
  };

  const openApprove = (listing: ListingModeration) => {
    setApproveTarget(listing);
    setApproveLevel(listing.agency?.is_verified ? "license" : "phone");
    setApproveFeatured(Boolean(listing.is_featured));
    setApproveInvest(Boolean(listing.is_investment));
    setApprovePriceGood(Boolean(listing.investment_price_good));
    setApproveGrowth(Boolean(listing.investment_growth_potential));
    setApproveNote(listing.investment_note || "");
  };

  const openInvestment = (listing: ListingModeration) => {
    setInvestTarget(listing);
    setInvestEnabled(Boolean(listing.is_investment));
    setInvestPriceGood(Boolean(listing.investment_price_good));
    setInvestGrowth(Boolean(listing.investment_growth_potential));
    setInvestNote(listing.investment_note || "");
  };

  const openReject = (listing: ListingModeration) => {
    setRejectTarget(listing);
    setRejectReason("");
    setRejectError(null);
  };

  const afterRemoval = () => {
    if (results.length === 1 && page > 1) setPage((value) => value - 1);
    else reload();
  };

  const confirmApprove = async () => {
    if (!approveTarget || busy) return;
    setBusy("approve");
    try {
      const result = await apiFetch<{ detail: string; listing: ListingModeration }>(
        `/moderation/listings/${approveTarget.id}/approve/`,
        {
          method: "POST",
          body: {
            verification_level: approveLevel,
            is_featured: approveFeatured,
            is_investment: approveInvest,
            investment_price_good: approveInvest && approvePriceGood,
            investment_growth_potential: approveInvest && approveGrowth,
            investment_note: approveInvest ? approveNote.trim() : "",
          },
        },
      );
      toast.success(result.detail || "آگهی تأیید و منتشر شد.");
      setApproveTarget(null);
      afterRemoval();
    } catch (err) {
      toast.error(extractErrorMessages(err)[0] || "تأیید آگهی ممکن نشد.");
    } finally {
      setBusy(null);
    }
  };

  const confirmInvestment = async () => {
    if (!investTarget || busy) return;
    setBusy("investment");
    try {
      const result = await apiFetch<{ detail: string; listing: ListingModeration }>(
        `/moderation/listings/${investTarget.id}/investment/`,
        {
          method: "POST",
          body: {
            is_investment: investEnabled,
            investment_price_good: investEnabled && investPriceGood,
            investment_growth_potential: investEnabled && investGrowth,
            investment_note: investEnabled ? investNote.trim() : "",
          },
        },
      );
      toast.success(result.detail || "تنظیمات سرمایه‌گذاری ذخیره شد.");
      setInvestTarget(null);
      reload();
    } catch (err) {
      toast.error(extractErrorMessages(err)[0] || "ذخیره تنظیمات سرمایه‌گذاری ممکن نشد.");
    } finally {
      setBusy(null);
    }
  };

  const confirmReject = async () => {
    if (!rejectTarget || busy) return;
    const reason = rejectReason.trim();
    if (reason.length < 3) {
      setRejectError("دلیل رد آگهی را بنویسید (حداقل ۳ حرف).");
      return;
    }
    setBusy("reject");
    setRejectError(null);
    try {
      const result = await apiFetch<{ detail: string; listing: ListingModeration }>(
        `/moderation/listings/${rejectTarget.id}/reject/`,
        { method: "POST", body: { reason } },
      );
      toast.success(result.detail || "آگهی رد شد و دلیل آن برای آگهی‌دهنده ارسال می‌شود.");
      setRejectTarget(null);
      afterRemoval();
    } catch (err) {
      const messages = extractErrorMessages(err);
      setRejectError(messages[0] || "رد آگهی ممکن نشد.");
    } finally {
      setBusy(null);
    }
  };

  const currentTab = TABS.find((tab) => tab.value === status) || TABS[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-ink">بررسی آگهی‌ها</h2>
          <p className="mt-1.5 max-w-3xl text-sm leading-7 text-slate-500">
            آگهی‌های ارسال‌شده را از نظر صحت اطلاعات، قیمت، تصاویر و رعایت قوانین بررسی کنید. آگهی‌های تأییدشده به
            مدت ۴۵ روز در سایت منتشر می‌شوند و آگهی‌های ردشده با ذکر دلیل به آگهی‌دهنده بازگردانده می‌شوند.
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
        ariaLabel="وضعیت آگهی‌ها"
        value={status}
        onChange={changeTab}
        tabs={TABS.map((tab) => ({ ...tab, count: counts[tab.value] }))}
      />

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <ReviewCardSkeleton key={index} />
          ))}
        </div>
      ) : error || !data ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-rose-200 bg-rose-50/40 px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-rose-500 shadow-sm ring-1 ring-rose-100">
            <TriangleAlert className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-base font-bold text-ink">دریافت فهرست آگهی‌ها ممکن نشد</h3>
          <p className="mt-2 max-w-md text-sm leading-7 text-slate-500">{error || "لطفاً دوباره تلاش کنید."}</p>
          <button type="button" onClick={reload} className="btn-primary mt-5">
            <RefreshCw className="h-4 w-4" />
            تلاش دوباره
          </button>
        </div>
      ) : results.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-14 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
            {status === "pending" ? <ListChecks className="h-6 w-6" /> : status === "rejected" ? <ShieldAlert className="h-6 w-6" /> : <FileText className="h-6 w-6" />}
          </span>
          <h3 className="mt-4 text-base font-bold text-ink">
            {status === "pending"
              ? "صف بررسی آگهی‌ها خالی است"
              : status === "rejected"
                ? "آگهی ردشده‌ای وجود ندارد"
                : status === "active"
                  ? "آگهی فعالی در این صفحه نیست"
                  : "آگهی بسته‌شده‌ای وجود ندارد"}
          </h3>
          <p className="mt-2 max-w-md text-sm leading-7 text-slate-500">
            {status === "pending"
              ? "همه آگهی‌های ارسال‌شده بررسی شده‌اند. آگهی جدید پس از ارسال توسط آگهی‌دهنده در همین صف نمایش داده می‌شود."
              : "برای مشاهده وضعیت‌های دیگر از تب‌های بالا استفاده کنید."}
          </p>
        </div>
      ) : (
        <>
          <div className="space-y-3.5">
            {results.map((listing) => {
              const price = getListingPrice(listing);
              const cover = listing.cover_image || listing.images[0]?.url || null;
              const isResidential = listing.property_type === "apartment" || listing.property_type === "house";
              const withBuilding =
                listing.property_type === "apartment" ||
                listing.property_type === "office" ||
                listing.property_type === "commercial";
              const hasFeatures =
                listing.has_parking || listing.has_elevator || listing.has_storage || listing.has_balcony;
              return (
                <article
                  key={listing.id}
                  className="rounded-2xl border border-line bg-white p-4 shadow-[0_12px_34px_-28px_rgba(16,28,44,0.4)] sm:p-5"
                >
                  <div className="flex flex-col gap-4 lg:flex-row">
                    {/* Cover */}
                    <div className="relative h-44 w-full shrink-0 overflow-hidden rounded-xl bg-slate-100 lg:h-40 lg:w-56">
                      {cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={cover} alt={listing.title} className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        <span className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-slate-400">
                          <ImageOff className="h-7 w-7" />
                          <span className="text-[11px]">بدون تصویر</span>
                        </span>
                      )}
                      <span
                        className={cn(
                          "absolute right-2 top-2 rounded-full px-2.5 py-1 text-[10px] font-bold shadow-sm",
                          STATUS_BADGE_CLASS[listing.status as ListingStatus] || "bg-slate-100 text-slate-600",
                        )}
                      >
                        {STATUS_LABEL[listing.status as ListingStatus] || listing.status_label}
                      </span>
                      {listing.is_featured && (
                        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-ink/85 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur">
                          <Star className="h-3 w-3 fill-current" />
                          ویژه
                        </span>
                      )}
                      <span className="absolute bottom-2 left-2 rounded-full bg-ink/70 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur">
                        {formatNumber(listing.images.length)} تصویر
                      </span>
                    </div>

                    {/* Main info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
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
                        {listing.verification_level !== "none" && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
                            <BadgeCheck className="h-3.5 w-3.5" />
                            {listing.verification_level_label}
                          </span>
                        )}
                        {listing.agency && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700 ring-1 ring-sky-200/70">
                            <Building2 className="h-3.5 w-3.5" />
                            {listing.agency.name}
                            {listing.agency.is_verified ? " (پروانه تأییدشده)" : " (پروانه تأیید نشده)"}
                          </span>
                        )}
                        {listing.is_investment && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">
                            <TrendingUp className="h-3.5 w-3.5" />
                            سرمایه‌گذاری
                            {listing.investment_price_good ? " · قیمت مناسب" : ""}
                            {listing.investment_growth_potential ? " · پتانسیل رشد" : ""}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2 text-base font-black leading-8 text-ink sm:text-lg">{listing.title}</h3>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-brand" />
                          {locationLabel(listing)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays className="h-3.5 w-3.5" />
                          {listing.submitted_at
                            ? `ارسال برای بررسی: ${formatDateTimeFa(listing.submitted_at)}`
                            : `ثبت: ${formatDateFa(listing.created_at)}`}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <UserRound className="h-3.5 w-3.5" />
                          {listing.owner_full_name?.trim() || "کاربر بدون نام"}
                          {listing.owner_phone_number && (
                            <span dir="ltr" className="font-bold text-slate-600">
                              {listing.owner_phone_number}
                            </span>
                          )}
                        </span>
                      </div>

                      {/* Price + specs */}
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
                        <span
                          className={cn(
                            "inline-flex items-baseline gap-2 text-base font-extrabold",
                            price.accent === "brand" ? "text-brand" : "text-ink",
                          )}
                        >
                          {price.primary}
                          {price.secondary && (
                            <span className="text-xs font-medium text-slate-500">{price.secondary}</span>
                          )}
                        </span>
                        {listing.negotiable && (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                            قابل مذاکره
                          </span>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-slate-600">
                        <span className="rounded-lg bg-slate-50 px-2.5 py-1.5 font-medium ring-1 ring-slate-200/70">
                          متراژ: {formatNumber(listing.area)} متر
                        </span>
                        {isResidential && listing.bedrooms !== null && (
                          <span className="rounded-lg bg-slate-50 px-2.5 py-1.5 font-medium ring-1 ring-slate-200/70">
                            {bedroomsLabel(listing.bedrooms)}
                          </span>
                        )}
                        {listing.land_area ? (
                          <span className="rounded-lg bg-slate-50 px-2.5 py-1.5 font-medium ring-1 ring-slate-200/70">
                            زمین: {formatNumber(listing.land_area)} متر
                          </span>
                        ) : null}
                        {withBuilding && listing.floor !== null && (
                          <span className="rounded-lg bg-slate-50 px-2.5 py-1.5 font-medium ring-1 ring-slate-200/70">
                            طبقه {formatNumber(listing.floor)}
                            {listing.total_floors ? ` از ${formatNumber(listing.total_floors)}` : ""}
                          </span>
                        )}
                        {listing.build_year ? (
                          <span className="rounded-lg bg-slate-50 px-2.5 py-1.5 font-medium ring-1 ring-slate-200/70">
                            ساخت {formatNumber(listing.build_year)}
                          </span>
                        ) : null}
                        {listing.document_type_label ? (
                          <span className="rounded-lg bg-slate-50 px-2.5 py-1.5 font-medium ring-1 ring-slate-200/70">
                            {listing.document_type_label}
                          </span>
                        ) : null}
                        {listing.renovation_label ? (
                          <span className="rounded-lg bg-slate-50 px-2.5 py-1.5 font-medium ring-1 ring-slate-200/70">
                            {listing.renovation_label}
                          </span>
                        ) : null}
                        {hasFeatures && (
                          <span className="rounded-lg bg-slate-50 px-2.5 py-1.5 font-medium ring-1 ring-slate-200/70">
                            {[
                              listing.has_parking && "پارکینگ",
                              listing.has_elevator && "آسانسور",
                              listing.has_storage && "انباری",
                              listing.has_balcony && "بالکن",
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        )}
                      </div>

                      {listing.amenities.length > 0 && (
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {listing.amenities.map((item) => (
                            <span
                              key={item}
                              className="rounded-full bg-brand-soft px-2.5 py-1 text-[11px] font-medium text-brand"
                            >
                              {item}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Description + contact details */}
                  <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_260px]">
                    <div className="rounded-xl bg-slate-50 px-3.5 py-3">
                      <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
                        <FileText className="h-3.5 w-3.5" />
                        توضیحات آگهی‌دهنده
                      </p>
                      <p className="max-h-40 overflow-y-auto whitespace-pre-line text-xs leading-7 text-slate-700">
                        {listing.description || "توضیحی ثبت نشده است."}
                      </p>
                    </div>
                    <div className="space-y-2 rounded-xl bg-slate-50 px-3.5 py-3 text-[11px] leading-6 text-slate-600">
                      <p className="flex items-start gap-1.5">
                        <Phone className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>
                          تماس آگهی‌دهنده:{" "}
                          <span dir="ltr" className="font-bold text-ink">
                            {listing.owner_phone_number || listing.owner_phone || "—"}
                          </span>
                        </span>
                      </p>
                      <p className="flex items-start gap-1.5">
                        <MapPin className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>
                          نشانی دقیق (محرمانه): {listing.address?.trim() || "ثبت نشده"}
                        </span>
                      </p>
                      <p className="flex items-start gap-1.5">
                        <CircleDollarSign className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span>
                          قیمت دقیق:{" "}
                          {listing.deal_type === "sale"
                            ? formatToman(listing.sale_price)
                            : listing.deal_type === "rent"
                              ? `${listing.deposit ? formatToman(listing.deposit) : "بدون ودیعه"} + ${formatToman(listing.monthly_rent)} اجاره`
                              : formatToman(listing.deposit)}
                        </span>
                      </p>
                      {listing.latitude && listing.longitude && (
                        <p className="text-slate-400" dir="ltr">
                          {Number(listing.latitude).toFixed(3)}, {Number(listing.longitude).toFixed(3)}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Image thumbnails */}
                  {listing.images.length > 1 && (
                    <div className="scrollbar-hide mt-3 flex gap-2 overflow-x-auto pb-1">
                      {listing.images.map((image) => (
                        <a
                          key={image.id}
                          href={image.url}
                          target="_blank"
                          rel="noreferrer"
                          title="مشاهده تصویر در اندازه کامل"
                          className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={image.url}
                            alt="تصویر آگهی"
                            className="h-full w-full object-cover transition hover:scale-105"
                            loading="lazy"
                          />
                          {image.is_cover && (
                            <span className="absolute right-1 top-1 rounded bg-brand px-1.5 py-0.5 text-[9px] font-bold text-white">
                              کاور
                            </span>
                          )}
                        </a>
                      ))}
                    </div>
                  )}

                  {listing.status === "rejected" && listing.rejection_reason && (
                    <p className="mt-3.5 rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs leading-7 text-rose-700 ring-1 ring-rose-100">
                      <span className="font-bold">دلیل رد: </span>
                      {listing.rejection_reason}
                    </p>
                  )}
                  {listing.status === "active" && listing.expires_at && (
                    <p className="mt-3.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                      <Clock className="h-3.5 w-3.5" />
                      منتشرشده در {formatDateFa(listing.published_at)} · انقضا در {formatDateFa(listing.expires_at)} ·{" "}
                      {formatNumber(listing.views_count)} بازدید
                    </p>
                  )}

                  {(listing.status === "pending" || listing.status === "active") && (
                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3.5">
                      {listing.status === "active" && (
                        <>
                          <button
                            type="button"
                            onClick={() => openInvestment(listing)}
                            disabled={busy !== null}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-white px-4 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-50 disabled:opacity-60"
                          >
                            <TrendingUp className="h-4 w-4" />
                            {listing.is_investment ? "ویرایش سرمایه‌گذاری" : "افزودن به سرمایه‌گذاری"}
                          </button>
                          <Link
                            href={listingPath(listing.slug)}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-ghost border border-slate-200 !py-2 !text-xs !text-slate-600"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            مشاهده صفحه عمومی
                          </Link>
                        </>
                      )}
                      {listing.status === "pending" && (
                        <>
                          <button
                            type="button"
                            onClick={() => openReject(listing)}
                            disabled={busy !== null}
                            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-bold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60"
                          >
                            <X className="h-4 w-4" />
                            رد آگهی
                          </button>
                          <button
                            type="button"
                            onClick={() => openApprove(listing)}
                            disabled={busy !== null}
                            className="btn-primary !py-2 !text-xs"
                          >
                            <Check className="h-4 w-4" />
                            تأیید و انتشار
                          </button>
                        </>
                      )}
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
              {formatNumber(data.count)} آگهی در وضعیت «{currentTab.label}»
            </p>
          </div>
        </>
      )}

      {/* Approve dialog */}
      <ConfirmDialog
        open={approveTarget !== null}
        title="تأیید و انتشار آگهی"
        description={`آگهی «${approveTarget?.title || ""}» پس از تأیید به مدت ۴۵ روز برای عموم منتشر می‌شود.`}
        confirmLabel="تأیید و انتشار"
        tone="primary"
        loading={busy === "approve"}
        onConfirm={() => void confirmApprove()}
        onCancel={() => {
          if (busy !== "approve") setApproveTarget(null);
        }}
      >
        {approveTarget && (
          <div className="space-y-4">
            <div>
              <p className="label-base">سطح نشان تأیید آگهی</p>
              <div className="space-y-2">
                {VERIFICATION_LEVELS.map((level) => {
                  const licenseBlocked = level.value === "license" && !approveTarget.agency?.is_verified;
                  const checked = approveLevel === level.value;
                  return (
                    <label
                      key={level.value}
                      className={cn(
                        "flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition",
                        licenseBlocked
                          ? "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-400"
                          : checked
                            ? "border-brand bg-brand-soft font-bold text-brand"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
                      )}
                    >
                      <span className="flex items-center gap-2 text-xs">
                        <input
                          type="radio"
                          name="verification_level"
                          value={level.value}
                          checked={checked}
                          disabled={licenseBlocked}
                          onChange={() => setApproveLevel(level.value)}
                          className="h-4 w-4 accent-[#e11d2e]"
                        />
                        {level.label}
                      </span>
                      {level.value === "phone" && (
                        <span className="text-[10px] text-slate-400">پیش‌فرض برای مالک مستقیم</span>
                      )}
                      {level.value === "license" && (
                        <span className="text-[10px] text-slate-400">نیازمند آژانس دارای پروانه</span>
                      )}
                    </label>
                  );
                })}
              </div>
              {!approveTarget.agency?.is_verified && (
                <p className="helper-text">
                  برای اعطای نشان «پروانه آژانس تأییدشده»، آگهی باید به نام آژانسی باشد که پروانه کسب آن تأیید شده است.
                </p>
              )}
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-3 text-xs leading-6 text-slate-700">
              <input
                type="checkbox"
                checked={approveFeatured}
                onChange={(event) => setApproveFeatured(event.target.checked)}
                className="mt-1 h-4 w-4 accent-[#e11d2e]"
              />
              <span>
                <span className="font-bold text-ink">نمایش به‌عنوان آگهی ویژه</span>
                <span className="mt-0.5 block text-slate-500">
                  آگهی ویژه در بخش «آگهی‌های ویژه» صفحه اصلی نمایش داده می‌شود. برای MVP این گزینه رایگان است.
                </span>
              </span>
            </label>

            <InvestmentFields
              enabled={approveInvest}
              onEnabledChange={setApproveInvest}
              priceGood={approvePriceGood}
              onPriceGoodChange={setApprovePriceGood}
              growth={approveGrowth}
              onGrowthChange={setApproveGrowth}
              note={approveNote}
              onNoteChange={setApproveNote}
              noteId="approve-investment-note"
            />
          </div>
        )}
      </ConfirmDialog>

      {/* Investment dialog */}
      <ConfirmDialog
        open={investTarget !== null}
        title="تنظیم فرصت سرمایه‌گذاری"
        description={`آگهی «${investTarget?.title || ""}» در صورت فعال‌سازی در تب سرمایه‌گذاری نمایش داده می‌شود.`}
        confirmLabel="ذخیره تنظیمات سرمایه‌گذاری"
        tone="primary"
        loading={busy === "investment"}
        onConfirm={() => void confirmInvestment()}
        onCancel={() => {
          if (busy !== "investment") setInvestTarget(null);
        }}
      >
        {investTarget && (
          <InvestmentFields
            enabled={investEnabled}
            onEnabledChange={setInvestEnabled}
            priceGood={investPriceGood}
            onPriceGoodChange={setInvestPriceGood}
            growth={investGrowth}
            onGrowthChange={setInvestGrowth}
            note={investNote}
            onNoteChange={setInvestNote}
            noteId="investment-note"
          />
        )}
      </ConfirmDialog>

      {/* Reject dialog */}
      <ConfirmDialog
        open={rejectTarget !== null}
        title="رد آگهی"
        description={`دلیل رد برای آگهی‌دهنده نمایش داده می‌شود تا بتواند آگهی «${rejectTarget?.title || ""}» را اصلاح و دوباره ارسال کند.`}
        confirmLabel="ثبت رد آگهی"
        loading={busy === "reject"}
        onConfirm={() => void confirmReject()}
        onCancel={() => {
          if (busy !== "reject") setRejectTarget(null);
        }}
      >
        <div>
          <label htmlFor="reject-listing-reason" className="label-base">
            دلیل رد آگهی <span className="text-brand">*</span>
          </label>
          <textarea
            id="reject-listing-reason"
            value={rejectReason}
            onChange={(event) => {
              setRejectReason(event.target.value);
              if (rejectError) setRejectError(null);
            }}
            className="input-base min-h-24 resize-y text-sm leading-7"
            placeholder="مثلاً: قیمت واردشده با قیمت منطقه همخوانی ندارد؛ لطفاً قیمت واقعی را وارد کنید. یا: تصاویر آگهی مربوط به این ملک نیست."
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
