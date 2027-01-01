"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Archive,
  CircleCheck,
  ExternalLink,
  Pencil,
  RefreshCw,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { Spinner } from "@/components/ui";
import { apiFetch, ApiError, extractErrorMessages } from "@/lib/api";
import { listingPath } from "@/lib/listings";
import type { Listing, ListingDetail } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ListingActionsProps {
  listing: Listing;
  onUpdated: (listing: ListingDetail) => void;
  onDeleted?: () => void;
  hideEdit?: boolean;
  hideView?: boolean;
  compact?: boolean;
  className?: string;
}

export function ListingActions({
  listing,
  onUpdated,
  onDeleted,
  hideEdit = false,
  hideView = false,
  compact = false,
  className,
}: ListingActionsProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const [closeOpen, setCloseOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [closure, setClosure] = useState<"sold" | "rented">(
    listing.deal_type === "sale" ? "sold" : "rented",
  );

  const status = listing.status;
  const canEdit = status !== "pending" && status !== "archived";
  const canSubmit = status === "draft" || status === "rejected";
  const canRenew = status === "closed" || (status === "active" && listing.is_expired);
  const canClose = status === "active";
  const canArchive = status !== "archived" && status !== "pending";
  const canDelete = status === "draft" || status === "rejected" || status === "archived";

  const btn = compact ? "!rounded-lg !px-2.5 !py-1.5 !text-xs" : "";
  const iconClass = compact ? "h-3.5 w-3.5" : "h-4 w-4";

  const reportError = (error: unknown) => {
    const messages = extractErrorMessages(error);
    const isList = error instanceof ApiError && Array.isArray(error.errors);
    if (isList && messages.length > 1) {
      toast.error("برای ارسال آگهی این موارد را تکمیل کنید:", {
        description: messages.join(" • "),
        duration: 8000,
      });
    } else {
      toast.error(messages[0] || "عملیات با خطا مواجه شد.");
    }
  };

  const runAction = async (action: string, request: () => Promise<ListingDetail>, successMessage: string) => {
    setBusy(action);
    try {
      const updated = await request();
      toast.success(successMessage);
      onUpdated(updated);
      return true;
    } catch (error) {
      reportError(error);
      return false;
    } finally {
      setBusy(null);
    }
  };

  const handleSubmit = () =>
    runAction(
      "submit",
      () => apiFetch<ListingDetail>(`/listings/${encodeURIComponent(listing.slug)}/submit/`, { method: "POST" }),
      "آگهی برای بررسی ارسال شد. نتیجه پس از بازبینی به شما اطلاع داده می‌شود.",
    );

  const handleRenew = () =>
    runAction(
      "renew",
      () => apiFetch<ListingDetail>(`/listings/${encodeURIComponent(listing.slug)}/renew/`, { method: "POST" }),
      "آگهی با موفقیت تمدید و دوباره فعال شد.",
    );

  const handleClose = async () => {
    const ok = await runAction(
      "close",
      () =>
        apiFetch<ListingDetail>(`/listings/${encodeURIComponent(listing.slug)}/close/`, {
          method: "POST",
          body: { closure },
        }),
      "آگهی بسته شد و از دید عموم پنهان شد.",
    );
    if (ok) setCloseOpen(false);
  };

  const handleArchive = async () => {
    const ok = await runAction(
      "archive",
      () => apiFetch<ListingDetail>(`/listings/${encodeURIComponent(listing.slug)}/archive/`, { method: "POST" }),
      "آگهی بایگانی شد.",
    );
    if (ok) setArchiveOpen(false);
  };

  const handleDelete = async () => {
    setBusy("delete");
    try {
      await apiFetch(`/listings/${encodeURIComponent(listing.slug)}/`, { method: "DELETE" });
      toast.success("آگهی برای همیشه حذف شد.");
      setDeleteOpen(false);
      onDeleted?.();
    } catch (error) {
      reportError(error);
    } finally {
      setBusy(null);
    }
  };

  const anyBusy = busy !== null;

  return (
    <>
      <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
        {!hideView && (
          <Link
            href={listingPath(listing.slug)}
            target="_blank"
            rel="noreferrer"
            className={cn("btn-ghost border border-slate-200 !text-slate-600", btn)}
            title="مشاهده صفحه آگهی"
          >
            <ExternalLink className={iconClass} />
            مشاهده
          </Link>
        )}

        {!hideEdit && canEdit && (
          <Link
            href={`/dashboard/listings/${encodeURIComponent(listing.slug)}/edit`}
            className={cn("btn-secondary", btn)}
          >
            <Pencil className={iconClass} />
            ویرایش
          </Link>
        )}

        {canSubmit && (
          <button type="button" onClick={() => void handleSubmit()} disabled={anyBusy} className={cn("btn-primary", btn)}>
            {busy === "submit" ? <Spinner className={iconClass} /> : <Send className={iconClass} />}
            ارسال برای بررسی
          </button>
        )}

        {canRenew && (
          <button type="button" onClick={() => void handleRenew()} disabled={anyBusy} className={cn("btn-primary", btn)}>
            {busy === "renew" ? <Spinner className={iconClass} /> : <RefreshCw className={iconClass} />}
            تمدید آگهی
          </button>
        )}

        {canClose && (
          <button
            type="button"
            onClick={() => setCloseOpen(true)}
            disabled={anyBusy}
            className={cn("btn-secondary", btn)}
          >
            <CircleCheck className={iconClass} />
            بستن آگهی
          </button>
        )}

        {canArchive && (
          <button
            type="button"
            onClick={() => setArchiveOpen(true)}
            disabled={anyBusy}
            className={cn("btn-ghost !text-slate-500 hover:!text-ink", btn)}
            title="بایگانی آگهی"
          >
            <Archive className={iconClass} />
            بایگانی
          </button>
        )}

        {canDelete && (
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            disabled={anyBusy}
            className={cn("btn-ghost !text-rose-600 hover:!bg-rose-50", btn)}
          >
            <Trash2 className={iconClass} />
            حذف
          </button>
        )}
      </div>

      <ConfirmDialog
        open={closeOpen}
        title="بستن آگهی"
        description="پس از بستن، آگهی از دید عموم پنهان می‌شود. اگر ملک هنوز موجود است می‌توانید بعداً آن را تمدید کنید."
        confirmLabel="ثبت و بستن آگهی"
        loading={busy === "close"}
        onConfirm={() => void handleClose()}
        onCancel={() => setCloseOpen(false)}
      >
        <div className="space-y-2 rounded-2xl bg-slate-50 p-3">
          <p className="text-xs font-bold text-slate-600">نتیجه معامله چیست؟</p>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { value: "sold", label: "فروش رفت" },
                { value: "rented", label: "اجاره رفت" },
              ] as const
            ).map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setClosure(item.value)}
                aria-pressed={closure === item.value}
                className={cn(
                  "rounded-xl border px-3 py-2.5 text-sm font-bold transition",
                  closure === item.value
                    ? "border-brand bg-white text-brand ring-2 ring-brand/15"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </ConfirmDialog>

      <ConfirmDialog
        open={archiveOpen}
        title="بایگانی آگهی"
        description="آگهی بایگانی‌شده از دید عموم و از فهرست آگهی‌های فعال شما حذف می‌شود و دیگر قابل ویرایش نیست. برای انتشار دوباره باید آگهی جدیدی ثبت کنید."
        confirmLabel="بله، بایگانی کن"
        loading={busy === "archive"}
        onConfirm={() => void handleArchive()}
        onCancel={() => setArchiveOpen(false)}
      >
        {listing.status === "active" && (
          <p className="rounded-xl bg-amber-50 px-3.5 py-3 text-xs leading-6 text-amber-800">
            اگر ملک فروش رفته یا اجاره داده شده است، به جای بایگانی از گزینه «بستن آگهی» استفاده کنید تا در آمار
            شما ثبت شود.
          </p>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={deleteOpen}
        title="حذف آگهی"
        description="آگهی و تصاویر آن برای همیشه حذف می‌شوند و امکان بازگردانی وجود ندارد."
        confirmLabel="بله، حذف کن"
        loading={busy === "delete"}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteOpen(false)}
      >
        <p className="flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-3 text-xs leading-6 text-rose-700">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          «{listing.title}»
        </p>
      </ConfirmDialog>
    </>
  );
}
