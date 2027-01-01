import { formatToman } from "@/lib/format";

export interface MapListingItem {
  id: number;
  slug: string;
  title: string;
  latitude: number;
  longitude: number;
  priceLabel: string;
  coverImage?: string | null;
  isFeatured?: boolean;
  dealType?: string;
}

export function dealPriceLabel(dealType: string | undefined, price: number | null): string {
  if (!price) return "قیمت توافقی";
  if (dealType === "rent") return `ودیعه ${formatToman(price, { withUnit: false })}`;
  if (dealType === "full_mortgage") return `رهن ${formatToman(price, { withUnit: false })}`;
  return formatToman(price, { withUnit: false });
}
