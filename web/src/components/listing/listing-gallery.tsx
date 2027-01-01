"use client";

import { useCallback, useEffect, useState } from "react";
import { Camera, ChevronLeft, ChevronRight, ImageOff, X } from "lucide-react";

import { FavoriteButton } from "@/components/favorite-button";
import { Badge } from "@/components/ui";
import { DEAL_BADGE_CLASS, DEAL_BADGE_LABEL } from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import type { DealType, ListingImage } from "@/lib/types";
import { cn } from "@/lib/utils";

interface ListingGalleryProps {
  images: ListingImage[];
  title: string;
  dealType: DealType;
  isFeatured: boolean;
  slug: string;
  isFavorited: boolean;
  favoritesCount: number;
}

export function ListingGallery({
  images,
  title,
  dealType,
  isFeatured,
  slug,
  isFavorited,
  favoritesCount,
}: ListingGalleryProps) {
  const sorted = [...images].sort((a, b) => Number(b.is_cover) - Number(a.is_cover) || a.order - b.order);
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const total = sorted.length;
  const active = sorted[Math.min(index, Math.max(total - 1, 0))];

  const go = useCallback(
    (delta: number) => {
      if (total <= 1) return;
      setIndex((current) => (current + delta + total) % total);
    },
    [total],
  );

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightbox(false);
      if (event.key === "ArrowLeft") go(1);
      if (event.key === "ArrowRight") go(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [lightbox, go]);

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
      <div className="relative aspect-[16/10] bg-slate-100 sm:aspect-[16/9]">
        {active ? (
          <button
            type="button"
            onClick={() => setLightbox(true)}
            className="block h-full w-full cursor-zoom-in"
            aria-label="مشاهده تصویر در اندازه بزرگ"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={active.url} alt={`${title} - تصویر ${index + 1}`} className="h-full w-full object-cover" />
          </button>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-400">
            <ImageOff className="h-10 w-10" />
            <span className="text-sm">تصویری برای این آگهی ثبت نشده است</span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={cn("!px-3 !py-1.5 !text-xs shadow-sm", DEAL_BADGE_CLASS[dealType])}>
              {DEAL_BADGE_LABEL[dealType]}
            </Badge>
            {isFeatured && (
              <Badge className="!px-3 !py-1.5 !text-xs bg-ink/85 text-white backdrop-blur">ویژه</Badge>
            )}
          </div>
          <div className="pointer-events-auto">
            <FavoriteButton slug={slug} initialFavorited={isFavorited} initialCount={favoritesCount} />
          </div>
        </div>

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="تصویر قبلی"
              className="absolute right-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-md backdrop-blur transition hover:bg-white"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="تصویر بعدی"
              className="absolute left-3 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-md backdrop-blur transition hover:bg-white"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          </>
        )}

        <div className="pointer-events-none absolute bottom-3 left-3 z-10 inline-flex items-center gap-1.5 rounded-full bg-black/60 px-2.5 py-1.5 text-[11px] font-semibold text-white backdrop-blur">
          <Camera className="h-3.5 w-3.5" />
          {formatNumber(index + 1)} از {formatNumber(total)}
        </div>
      </div>

      {total > 1 && (
        <div className="scrollbar-hide flex gap-2 overflow-x-auto p-3">
          {sorted.map((image, imageIndex) => (
            <button
              key={image.id}
              type="button"
              onClick={() => setIndex(imageIndex)}
              aria-label={`نمایش تصویر ${imageIndex + 1}`}
              aria-current={imageIndex === index}
              className={cn(
                "relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition sm:h-[68px] sm:w-28",
                imageIndex === index
                  ? "border-brand ring-2 ring-brand/15"
                  : "border-transparent opacity-70 hover:opacity-100",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.url} alt="" className="h-full w-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      {lightbox && active && (
        <div
          className="fixed inset-0 z-[90] flex flex-col bg-black/92"
          role="dialog"
          aria-modal="true"
          aria-label="گالری تصاویر"
        >
          <div className="flex items-center justify-between px-4 py-4 text-white sm:px-6">
            <span className="text-sm font-semibold">
              {formatNumber(index + 1)} از {formatNumber(total)}
            </span>
            <button
              type="button"
              onClick={() => setLightbox(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 transition hover:bg-white/20"
              aria-label="بستن گالری"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-4 pb-6 sm:px-16">
            {total > 1 && (
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="تصویر قبلی"
                className="absolute right-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:right-6"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={active.url}
              alt={`${title} - تصویر بزرگ`}
              className="max-h-full max-w-full rounded-xl object-contain shadow-2xl"
            />
            {total > 1 && (
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="تصویر بعدی"
                className="absolute left-3 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:left-6"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
