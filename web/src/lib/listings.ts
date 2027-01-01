import type { Listing, ListingDetail } from "@/lib/types";
import { formatNumber, formatToman } from "@/lib/format";

export function listingPath(slug: string): string {
  return `/listing/${encodeURIComponent(slug)}`;
}

export interface PriceParts {
  primary: string;
  secondary: string | null;
  accent: "brand" | "ink";
}

export function getListingPrice(listing: Pick<Listing, "deal_type" | "sale_price" | "deposit" | "monthly_rent" | "price_per_sqm">): PriceParts {
  if (listing.deal_type === "sale") {
    return {
      primary: formatToman(listing.sale_price),
      secondary: listing.price_per_sqm ? `${formatToman(listing.price_per_sqm)} هر متر` : null,
      accent: "brand",
    };
  }
  if (listing.deal_type === "rent") {
    const depositLabel = listing.deposit && listing.deposit > 0 ? `ودیعه ${formatToman(listing.deposit)}` : "بدون ودیعه";
    return {
      primary: depositLabel,
      secondary: listing.monthly_rent ? `اجاره ${formatToman(listing.monthly_rent)}` : null,
      accent: "ink",
    };
  }
  return {
    primary: `رهن کامل ${formatToman(listing.deposit)}`,
    secondary: "بدون اجاره ماهانه",
    accent: "ink",
  };
}

export function bedroomsLabel(bedrooms: number | null | undefined): string {
  if (bedrooms === null || bedrooms === undefined) return "بدون اتاق";
  if (bedrooms === 0) return "بدون خواب";
  return `${formatNumber(bedrooms)} خواب`;
}

export function locationLabel(
  listing: Pick<Listing, "district" | "neighborhood"> & { city?: { name: string } },
): string {
  const parts: string[] = [];
  if (listing.neighborhood?.name) parts.push(listing.neighborhood.name);
  else if (listing.district?.name) parts.push(listing.district.name);
  if (listing.neighborhood && listing.district?.name) parts.push(`منطقه ${formatNumber(listing.district.number)}`);
  else if (!listing.neighborhood && listing.city?.name) parts.push(listing.city.name);
  return parts.join("، ");
}

export function listingStartingPrice(listing: ListingDetail): string {
  if (listing.deal_type === "sale") return formatToman(listing.sale_price);
  return formatToman(listing.deposit);
}
