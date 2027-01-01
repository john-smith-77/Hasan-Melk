import Link from "next/link";
import {
  Building2,
  Camera,
  Car,
  CheckCircle2,
  ImageOff,
  Layers,
  MapPin,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  Trees,
  Warehouse,
} from "lucide-react";

import { FavoriteButton } from "@/components/favorite-button";
import { Badge, VerifiedBadge } from "@/components/ui";
import {
  DEAL_BADGE_CLASS,
  DEAL_BADGE_LABEL,
  PROPERTY_LABEL,
} from "@/lib/constants";
import { formatNumber, formatRelativeTime, toPersianDigits } from "@/lib/format";
import { bedroomsLabel, getListingPrice, listingPath, locationLabel } from "@/lib/listings";
import type { Listing } from "@/lib/types";
import { cn } from "@/lib/utils";

const PROPERTY_ICONS: Record<string, React.ReactNode> = {
  apartment: <Building2 className="h-4 w-4" />,
  house: <Trees className="h-4 w-4" />,
  land: <Layers className="h-4 w-4" />,
  commercial: <Store className="h-4 w-4" />,
  office: <Building2 className="h-4 w-4" />,
};

export function ListingCard({
  listing,
  className,
  priority = false,
  onFavoriteChange,
  matchScore,
  matchReasons,
}: {
  listing: Listing;
  className?: string;
  priority?: boolean;
  onFavoriteChange?: (slug: string, favorited: boolean, count: number) => void;
  matchScore?: number;
  matchReasons?: string[];
}) {
  const price = getListingPrice(listing);
  const isResidential = listing.property_type === "apartment" || listing.property_type === "house";
  const showBedrooms = isResidential && listing.bedrooms !== null;
  const isRent = listing.deal_type !== "sale";

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_14px_36px_-28px_rgba(16,28,44,0.45)] transition duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-card",
        className,
      )}
    >
      <div className="relative aspect-[16/11] overflow-hidden bg-slate-100">
        <Link href={listingPath(listing.slug)} aria-label={listing.title} className="block h-full w-full">
          {listing.cover_image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={listing.cover_image}
              alt={listing.title}
              loading={priority ? "eager" : "lazy"}
              decoding="async"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 text-slate-400">
              <ImageOff className="h-8 w-8" />
              <span className="text-xs font-medium">بدون تصویر</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-black/5 opacity-80" />
        </Link>

        <div className="pointer-events-none absolute right-3 top-3 z-10 flex flex-wrap items-center gap-1.5">
          <Badge className={cn("shadow-sm", DEAL_BADGE_CLASS[listing.deal_type])}>
            {DEAL_BADGE_LABEL[listing.deal_type]}
          </Badge>
          {listing.is_featured && (
            <Badge className="bg-ink/85 text-white shadow-sm backdrop-blur">
              <Sparkles className="h-3 w-3" />
              ویژه
            </Badge>
          )}
          {listing.is_investment && (
            <Badge className="bg-emerald-600 text-white shadow-sm">
              <TrendingUp className="h-3 w-3" />
              سرمایه‌گذاری
            </Badge>
          )}
        </div>

        <div className="absolute left-3 top-3 z-20">
          <FavoriteButton
            slug={listing.slug}
            initialFavorited={listing.is_favorited}
            initialCount={listing.favorites_count}
            onChange={
              onFavoriteChange
                ? (favorited, count) => onFavoriteChange(listing.slug, favorited, count)
                : undefined
            }
          />
        </div>

        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex items-end justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {listing.verification_level && listing.verification_level !== "none" && (
              <VerifiedBadge level={listing.verification_level} compact className="bg-white/95 shadow-sm ring-0 backdrop-blur" />
            )}
          </div>
          {listing.image_count > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur">
              <Camera className="h-3 w-3" />
              {formatNumber(listing.image_count)}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center gap-1 text-xs font-medium text-slate-500">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
          <span className="truncate">{locationLabel(listing)}</span>
        </div>

        <h3 className="mt-2 line-clamp-2 min-h-[3.4rem] text-[15px] font-bold leading-7 text-ink">
          <Link href={listingPath(listing.slug)} className="transition hover:text-brand">
            {listing.title}
          </Link>
        </h3>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <span className="text-slate-400">{PROPERTY_ICONS[listing.property_type]}</span>
            {PROPERTY_LABEL[listing.property_type]}
          </span>
          <span className="h-3 w-px bg-slate-200" />
          <span>{formatNumber(listing.area)} متر</span>
          {showBedrooms && (
            <>
              <span className="h-3 w-px bg-slate-200" />
              <span>{bedroomsLabel(listing.bedrooms)}</span>
            </>
          )}
          {listing.has_parking && (
            <>
              <span className="h-3 w-px bg-slate-200" />
              <span className="inline-flex items-center gap-1">
                <Car className="h-3.5 w-3.5 text-slate-400" />
                پارکینگ
              </span>
            </>
          )}
          {listing.has_storage && (
            <span className="inline-flex items-center gap-1">
              <Warehouse className="h-3.5 w-3.5 text-slate-400" />
              انباری
            </span>
          )}
        </div>

        {listing.is_investment && (listing.investment_price_good || listing.investment_growth_potential || listing.investment_note) && (
          <div className="mt-3">
            <div className="flex flex-wrap gap-1.5">
              {listing.investment_price_good && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200/70">
                  قیمت مناسب
                </span>
              )}
              {listing.investment_growth_potential && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200/80">
                  <TrendingUp className="h-3 w-3" />
                  پتانسیل رشد قیمت
                </span>
              )}
            </div>
            {listing.investment_note && (
              <p className="mt-2 line-clamp-2 text-xs leading-6 text-slate-500">{listing.investment_note}</p>
            )}
          </div>
        )}

        {matchReasons && matchReasons.length > 0 && (
          <div className="mt-3 rounded-xl bg-brand-soft/70 px-3 py-2.5 ring-1 ring-brand/10">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand">
                <Sparkles className="h-3 w-3" />
                دلیل تطابق با درخواست
              </span>
              {typeof matchScore === "number" && (
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-brand ring-1 ring-brand/15">
                  {toPersianDigits(matchScore)}٪ تطابق
                </span>
              )}
            </div>
            <ul className="mt-1.5 space-y-1">
              {matchReasons.slice(0, 3).map((reason) => (
                <li key={reason} className="flex items-start gap-1.5 text-[11px] leading-5 text-slate-600">
                  <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-600" />
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-4 flex items-end justify-between gap-2 border-t border-dashed border-slate-200 pt-3.5">
          <div className="min-w-0">
            <p
              className={cn(
                "truncate text-base font-extrabold tracking-tight",
                price.accent === "brand" ? "text-brand" : "text-ink",
              )}
            >
              {price.primary}
            </p>
            {price.secondary ? (
              <p
                className={cn(
                  "mt-0.5 truncate text-xs",
                  isRent && listing.deal_type === "rent"
                    ? "font-semibold text-brand"
                    : "text-slate-500",
                )}
              >
                {price.secondary}
              </p>
            ) : (
              <p className="mt-0.5 truncate text-xs text-slate-400">{listing.owner_display}</p>
            )}
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-500">
            <Star className="h-3 w-3 text-amber-400" />
            {listing.published_at ? formatRelativeTime(listing.published_at) : `${formatNumber(listing.views_count)} بازدید`}
          </span>
        </div>
      </div>
    </article>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-white">
      <div className="skeleton aspect-[16/11] rounded-none" />
      <div className="space-y-3 p-4">
        <div className="skeleton h-3 w-1/3" />
        <div className="skeleton h-5 w-11/12" />
        <div className="skeleton h-5 w-2/3" />
        <div className="skeleton h-3 w-1/2" />
        <div className="flex justify-between border-t border-dashed border-slate-200 pt-3">
          <div className="skeleton h-6 w-2/5" />
          <div className="skeleton h-6 w-1/4" />
        </div>
      </div>
    </div>
  );
}
