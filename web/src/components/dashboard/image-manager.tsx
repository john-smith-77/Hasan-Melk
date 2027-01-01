"use client";

import { useRef, useState } from "react";
import { ImagePlus, Lock, Star, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { ButtonSpinner } from "@/components/dashboard/button-spinner";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import { LISTING_MAX_IMAGES, MAX_IMAGE_MB } from "@/lib/constants";
import type { ListingImage } from "@/lib/types";
import { cn } from "@/lib/utils";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function ImageManager({
  slug,
  images,
  locked = false,
  onChanged,
}: {
  slug: string;
  images: ListingImage[];
  locked?: boolean;
  onChanged: () => Promise<void> | void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<{ current: number; total: number } | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ListingImage | null>(null);
  const [dragging, setDragging] = useState(false);

  const remaining = Math.max(0, LISTING_MAX_IMAGES - images.length);
  const sorted = [...images].sort(
    (a, b) => Number(b.is_cover) - Number(a.is_cover) || a.order - b.order || a.id - b.id,
  );
  const busy = uploading !== null;

  const uploadFiles = async (incoming: FileList | File[]) => {
    if (locked || busy) return;
    const files = Array.from(incoming);
    if (files.length === 0) return;

    const valid: File[] = [];
    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error(`«${file.name}» فرمت مجاز ندارد. فقط تصاویر JPG، PNG یا WEBP پذیرفته می‌شوند.`);
        continue;
      }
      if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
        toast.error(`حجم «${file.name}» بیشتر از ${MAX_IMAGE_MB.toLocaleString("fa-IR")} مگابایت است.`);
        continue;
      }
      valid.push(file);
    }
    if (valid.length === 0) {
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    if (remaining <= 0) {
      toast.error(`حداکثر ${LISTING_MAX_IMAGES.toLocaleString("fa-IR")} تصویر برای هر آگهی مجاز است.`);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    const queue = valid.slice(0, remaining);
    if (valid.length > remaining) {
      toast.info(
        `فقط ${remaining.toLocaleString("fa-IR")} تصویر دیگر می‌توانید اضافه کنید؛ ${(valid.length - remaining).toLocaleString("fa-IR")} فایل دیگر نادیده گرفته شد.`,
      );
    }

    let uploaded = 0;
    for (let index = 0; index < queue.length; index += 1) {
      setUploading({ current: index + 1, total: queue.length });
      const data = new FormData();
      data.append("image", queue[index]);
      try {
        await apiFetch(`/listings/${encodeURIComponent(slug)}/images/`, {
          method: "POST",
          body: data,
        });
        uploaded += 1;
      } catch (error) {
        toast.error(`بارگذاری «${queue[index].name}» ناموفق بود: ${extractErrorMessages(error)[0] || "خطای نامشخص"}`);
        break;
      }
    }

    setUploading(null);
    if (inputRef.current) inputRef.current.value = "";
    if (uploaded > 0) {
      toast.success(
        uploaded === 1
          ? "تصویر با موفقیت بارگذاری شد."
          : `${uploaded.toLocaleString("fa-IR")} تصویر با موفقیت بارگذاری شد.`,
      );
      await onChanged();
    }
  };

  const makeCover = async (image: ListingImage) => {
    if (locked || busy || image.is_cover) return;
    setBusyId(image.id);
    try {
      await apiFetch(`/listings/${encodeURIComponent(slug)}/images/${image.id}/`, {
        method: "PATCH",
        body: { is_cover: true },
      });
      toast.success("تصویر کاور آگهی تغییر کرد.");
      await onChanged();
    } catch (error) {
      toast.error(extractErrorMessages(error)[0] || "تغییر تصویر کاور ممکن نشد.");
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await apiFetch(`/listings/${encodeURIComponent(slug)}/images/${deleteTarget.id}/`, {
        method: "DELETE",
      });
      toast.success("تصویر حذف شد.");
      setDeleteTarget(null);
      await onChanged();
    } catch (error) {
      toast.error(extractErrorMessages(error)[0] || "حذف تصویر ممکن نشد.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)] sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-black text-ink">
            <ImagePlus className="h-5 w-5 text-brand" />
            تصاویر آگهی
          </h2>
          <p className="mt-1 text-xs leading-6 text-slate-500">
            تصویر کاور در کارت آگهی و نتایج جستجو نمایش داده می‌شود. برای تغییر کاور، روی تصویر مورد نظر گزینه
            «کاور» را بزنید.
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-3 py-1 text-xs font-bold ring-1",
            images.length >= LISTING_MAX_IMAGES
              ? "bg-amber-50 text-amber-700 ring-amber-200"
              : "bg-slate-50 text-slate-600 ring-slate-200",
          )}
        >
          {images.length.toLocaleString("fa-IR")} از {LISTING_MAX_IMAGES.toLocaleString("fa-IR")} تصویر
        </span>
      </div>

      {locked && (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-3 text-xs leading-6 text-amber-800 ring-1 ring-amber-100">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          آگهی در صف بررسی است و تا پایان بازبینی امکان افزودن، حذف یا تغییر تصاویر وجود ندارد.
        </p>
      )}

      {!locked && (
        <div
          onDragOver={(event) => {
            event.preventDefault();
            if (!busy && remaining > 0) setDragging(true);
          }}
          onDragLeave={(event) => {
            event.preventDefault();
            setDragging(false);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            if (event.dataTransfer.files?.length) void uploadFiles(event.dataTransfer.files);
          }}
          className={cn(
            "mt-4 rounded-2xl border-2 border-dashed p-5 text-center transition",
            dragging ? "border-brand bg-brand-soft" : "border-slate-300 bg-slate-50/60",
          )}
        >
          <input
            ref={inputRef}
            id="listing-images-input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            disabled={busy || remaining <= 0}
            onChange={(event) => {
              if (event.target.files?.length) void uploadFiles(event.target.files);
            }}
          />
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-brand shadow-sm ring-1 ring-slate-200">
            {busy ? <ButtonSpinner /> : <Upload className="h-5 w-5" />}
          </span>
          {busy && uploading ? (
            <p className="mt-3 text-sm font-bold text-ink">
              در حال بارگذاری تصویر {uploading.current.toLocaleString("fa-IR")} از{" "}
              {uploading.total.toLocaleString("fa-IR")}…
            </p>
          ) : remaining <= 0 ? (
            <>
              <p className="mt-3 text-sm font-bold text-ink">ظرفیت تصاویر آگهی تکمیل است</p>
              <p className="mt-1.5 text-xs leading-6 text-slate-500">
                برای افزودن تصویر جدید، ابتدا یکی از تصاویر فعلی را حذف کنید.
              </p>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm font-bold text-ink">تصاویر ملک را اینجا رها کنید یا انتخاب کنید</p>
              <p className="mt-1.5 text-xs leading-6 text-slate-500">
                فرمت JPG، PNG یا WEBP · هر تصویر حداکثر {MAX_IMAGE_MB.toLocaleString("fa-IR")} مگابایت · امکان افزودن{" "}
                {remaining.toLocaleString("fa-IR")} تصویر دیگر
              </p>
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={busy}
                className="btn-primary mt-4 !py-2.5"
              >
                <ImagePlus className="h-4 w-4" />
                انتخاب تصویر
              </button>
            </>
          )}
        </div>
      )}

      {sorted.length > 0 ? (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {sorted.map((image, index) => {
            const isBusy = busyId === image.id;
            return (
              <div
                key={image.id}
                className={cn(
                  "group relative overflow-hidden rounded-2xl border bg-slate-100",
                  image.is_cover ? "border-brand/40 ring-2 ring-brand/15" : "border-slate-200",
                )}
              >
                <div className="relative aspect-[4/3]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.url}
                    alt={`تصویر ${index + 1} آگهی`}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                  {image.is_cover && (
                    <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
                      <Star className="h-3 w-3 fill-current" />
                      کاور
                    </span>
                  )}
                  {image.is_cover && index === 0 && (
                    <span className="absolute left-2 top-2 rounded-full bg-ink/70 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur">
                      تصویر اول
                    </span>
                  )}
                </div>

                {!locked && (
                  <div className="flex items-center gap-1 border-t border-slate-100 bg-white p-1.5">
                    <button
                      type="button"
                      onClick={() => void makeCover(image)}
                      disabled={image.is_cover || isBusy || busy}
                      className={cn(
                        "inline-flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition",
                        image.is_cover
                          ? "cursor-default bg-brand-soft text-brand"
                          : "text-slate-600 hover:bg-slate-50 hover:text-ink disabled:opacity-50",
                      )}
                    >
                      {isBusy ? <ButtonSpinner /> : <Star className={cn("h-3.5 w-3.5", image.is_cover && "fill-current")} />}
                      {image.is_cover ? "کاور فعلی" : "انتخاب به‌عنوان کاور"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(image)}
                      disabled={isBusy || busy}
                      aria-label="حذف تصویر"
                      title="حذف تصویر"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-rose-500 transition hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center text-xs leading-6 text-slate-500">
          هنوز تصویری برای این آگهی بارگذاری نشده است. حداقل یک تصویر برای ارسال آگهی به بررسی لازم است.
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="حذف تصویر آگهی"
        description="این تصویر برای همیشه حذف می‌شود. اگر تصویر کاور باشد، اولین تصویر بعدی به‌صورت خودکار کاور می‌شود."
        confirmLabel="بله، حذف کن"
        loading={deleteTarget !== null && busyId === deleteTarget.id}
        onConfirm={() => void confirmDelete()}
        onCancel={() => {
          if (busyId === null) setDeleteTarget(null);
        }}
      >
        {deleteTarget && (
          <div className="overflow-hidden rounded-xl border border-slate-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={deleteTarget.url} alt="تصویر انتخابی برای حذف" className="h-36 w-full object-cover" />
          </div>
        )}
      </ConfirmDialog>
    </section>
  );
}
