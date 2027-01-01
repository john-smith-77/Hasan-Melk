import type { DealType, PropertyType } from "@/lib/types";
import { buildQuery } from "@/lib/utils";

export type RawSearchParams = Record<string, string | string[] | undefined>;

export interface SearchFilters {
  q: string;
  deal_type: DealType | "";
  property_type: PropertyType | "";
  city: string;
  district: string;
  neighborhood: string;
  agency: string;
  minPriceM: string;
  maxPriceM: string;
  minDepositM: string;
  maxDepositM: string;
  minArea: string;
  maxArea: string;
  minBedrooms: string;
  has_parking: boolean;
  has_elevator: boolean;
  has_storage: boolean;
  has_balcony: boolean;
  verified: boolean;
  featured: boolean;
  investment: boolean;
  investment_tag: "" | "price" | "growth";
  ordering: string;
}

export const EMPTY_FILTERS: SearchFilters = {
  q: "",
  deal_type: "",
  property_type: "",
  city: "",
  district: "",
  neighborhood: "",
  agency: "",
  minPriceM: "",
  maxPriceM: "",
  minDepositM: "",
  maxDepositM: "",
  minArea: "",
  maxArea: "",
  minBedrooms: "",
  has_parking: false,
  has_elevator: false,
  has_storage: false,
  has_balcony: false,
  verified: false,
  featured: false,
  investment: false,
  investment_tag: "",
  ordering: "",
};

const DEAL_VALUES: DealType[] = ["sale", "rent", "full_mortgage"];
const PROPERTY_VALUES: PropertyType[] = ["apartment", "house", "land", "commercial", "office"];
const ORDERING_VALUES = ["newest", "price_asc", "price_desc", "area_desc", "most_viewed"];

export function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] || "";
  return value || "";
}

function clean(value: string, max = 120): string {
  return value.trim().slice(0, max);
}

function millionFromToman(value: string): string {
  if (!value) return "";
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return "";
  return String(Number((parsed / 1_000_000).toFixed(2)));
}

function tomanFromMillion(value: string): number | null {
  if (!value) return null;
  const parsed = Number(value.replace(/[,٬\s]/g, ""));
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return Math.round(parsed * 1_000_000);
}

export function parseFiltersFromParams(params: RawSearchParams): SearchFilters {
  const deal = firstParam(params.deal_type);
  const property = firstParam(params.property_type);
  const ordering = firstParam(params.ordering);
  const bedrooms = firstParam(params.min_bedrooms);
  const rawInvestment = firstParam(params.investment);
  const rawInvestmentTag = firstParam(params.investment_tag);
  const investmentTag: SearchFilters["investment_tag"] =
    rawInvestmentTag === "price" || rawInvestmentTag === "growth" ? rawInvestmentTag : "";
  const dealType = (DEAL_VALUES as string[]).includes(deal) ? (deal as DealType) : "";
  const propertyType = (PROPERTY_VALUES as string[]).includes(property) ? (property as PropertyType) : "";

  let minPriceM = "";
  let maxPriceM = "";
  let minDepositM = "";
  let maxDepositM = "";

  if (dealType === "rent") {
    minPriceM = millionFromToman(firstParam(params.min_monthly_rent));
    maxPriceM = millionFromToman(firstParam(params.max_monthly_rent));
    minDepositM = millionFromToman(firstParam(params.min_deposit));
    maxDepositM = millionFromToman(firstParam(params.max_deposit));
  } else if (dealType === "full_mortgage") {
    minPriceM = millionFromToman(firstParam(params.min_deposit));
    maxPriceM = millionFromToman(firstParam(params.max_deposit));
  } else if (dealType === "sale") {
    minPriceM = millionFromToman(firstParam(params.min_sale_price));
    maxPriceM = millionFromToman(firstParam(params.max_sale_price));
  }

  return {
    q: clean(firstParam(params.q), 120),
    deal_type: dealType,
    property_type: propertyType,
    city: clean(firstParam(params.city), 80),
    district: clean(firstParam(params.district), 60),
    neighborhood: clean(firstParam(params.neighborhood), 60),
    agency: clean(firstParam(params.agency), 120),
    minPriceM: clean(minPriceM, 20),
    maxPriceM: clean(maxPriceM, 20),
    minDepositM: clean(minDepositM, 20),
    maxDepositM: clean(maxDepositM, 20),
    minArea: clean(firstParam(params.min_area), 10),
    maxArea: clean(firstParam(params.max_area), 10),
    minBedrooms: /^[1-6]$/.test(bedrooms) ? bedrooms : "",
    has_parking: firstParam(params.has_parking) === "1",
    has_elevator: firstParam(params.has_elevator) === "1",
    has_storage: firstParam(params.has_storage) === "1",
    has_balcony: firstParam(params.has_balcony) === "1",
    verified: firstParam(params.verified) === "1",
    featured: firstParam(params.featured) === "1",
    investment: rawInvestment === "1" || rawInvestment === "true" || investmentTag !== "",
    investment_tag: investmentTag,
    ordering: ORDERING_VALUES.includes(ordering) ? ordering : "",
  };
}

/** Convert filters into API / URL query params. */
export function filtersToQuery(filters: SearchFilters, page = 1): string {
  const params: Record<string, string | number | boolean | null | undefined> = {
    q: filters.q.trim() || null,
    deal_type: filters.deal_type || null,
    property_type: filters.property_type || null,
    city: filters.city || null,
    district: filters.district || null,
    neighborhood: filters.neighborhood || null,
    agency: filters.agency || null,
    min_area: filters.minArea.trim() || null,
    max_area: filters.maxArea.trim() || null,
    min_bedrooms: filters.minBedrooms || null,
    has_parking: filters.has_parking ? 1 : null,
    has_elevator: filters.has_elevator ? 1 : null,
    has_storage: filters.has_storage ? 1 : null,
    has_balcony: filters.has_balcony ? 1 : null,
    verified: filters.verified ? 1 : null,
    featured: filters.featured ? 1 : null,
    investment: filters.investment ? 1 : null,
    investment_tag: filters.investment_tag || null,
    ordering: filters.ordering || null,
    page: page > 1 ? page : null,
  };

  const minPrice = tomanFromMillion(filters.minPriceM);
  const maxPrice = tomanFromMillion(filters.maxPriceM);
  const minDeposit = tomanFromMillion(filters.minDepositM);
  const maxDeposit = tomanFromMillion(filters.maxDepositM);

  if (filters.deal_type === "rent") {
    params.min_monthly_rent = minPrice;
    params.max_monthly_rent = maxPrice;
    params.min_deposit = minDeposit;
    params.max_deposit = maxDeposit;
  } else if (filters.deal_type === "full_mortgage") {
    params.min_deposit = minPrice;
    params.max_deposit = maxPrice;
  } else if (filters.deal_type === "sale") {
    params.min_sale_price = minPrice;
    params.max_sale_price = maxPrice;
  }

  return buildQuery(params);
}

export function countActiveFilters(filters: SearchFilters): number {
  let count = 0;
  if (filters.q) count += 1;
  if (filters.deal_type) count += 1;
  if (filters.property_type) count += 1;
  if (filters.city) count += 1;
  if (filters.district) count += 1;
  if (filters.neighborhood) count += 1;
  if (filters.agency) count += 1;
  if (filters.minPriceM || filters.maxPriceM) count += 1;
  if (filters.minDepositM || filters.maxDepositM) count += 1;
  if (filters.minArea || filters.maxArea) count += 1;
  if (filters.minBedrooms) count += 1;
  if (filters.has_parking) count += 1;
  if (filters.has_elevator) count += 1;
  if (filters.has_storage) count += 1;
  if (filters.has_balcony) count += 1;
  if (filters.verified) count += 1;
  if (filters.featured) count += 1;
  if (filters.investment) count += 1;
  return count;
}

export function filterChips(filters: SearchFilters): { key: string; label: string }[] {
  const chips: { key: string; label: string }[] = [];
  if (filters.q) chips.push({ key: "q", label: `جستجو: ${filters.q}` });
  if (filters.property_type) {
    const labels: Record<string, string> = {
      apartment: "آپارتمان",
      house: "ویلا و خانه",
      land: "زمین",
      commercial: "مغازه و تجاری",
      office: "اداری",
    };
    chips.push({ key: "property_type", label: labels[filters.property_type] || filters.property_type });
  }
  if (filters.minBedrooms) chips.push({ key: "minBedrooms", label: `${filters.minBedrooms} خواب و بیشتر` });
  if (filters.minPriceM || filters.maxPriceM) {
    const label =
      filters.deal_type === "rent"
        ? "اجاره ماهانه"
        : filters.deal_type === "full_mortgage"
          ? "مبلغ رهن"
          : "قیمت";
    chips.push({
      key: "price",
      label: `${label}: ${filters.minPriceM || "۰"} تا ${filters.maxPriceM || "بی‌نهایت"} میلیون`,
    });
  }
  if (filters.minDepositM || filters.maxDepositM) {
    chips.push({
      key: "deposit",
      label: `ودیعه: ${filters.minDepositM || "۰"} تا ${filters.maxDepositM || "بی‌نهایت"} میلیون`,
    });
  }
  if (filters.minArea || filters.maxArea) {
    chips.push({ key: "area", label: `متراژ: ${filters.minArea || "۰"} تا ${filters.maxArea || "بی‌نهایت"} متر` });
  }
  if (filters.has_parking) chips.push({ key: "has_parking", label: "پارکینگ" });
  if (filters.has_elevator) chips.push({ key: "has_elevator", label: "آسانسور" });
  if (filters.has_storage) chips.push({ key: "has_storage", label: "انباری" });
  if (filters.has_balcony) chips.push({ key: "has_balcony", label: "بالکن" });
  if (filters.verified) chips.push({ key: "verified", label: "تأییدشده" });
  if (filters.featured) chips.push({ key: "featured", label: "ویژه" });
  if (filters.investment) {
    const tagLabel =
      filters.investment_tag === "price"
        ? " · قیمت مناسب"
        : filters.investment_tag === "growth"
          ? " · پتانسیل رشد قیمت"
          : "";
    chips.push({ key: "investment", label: `فرصت سرمایه‌گذاری${tagLabel}` });
  }
  return chips;
}

export function clearChip(filters: SearchFilters, key: string): SearchFilters {
  const next = { ...filters };
  switch (key) {
    case "q":
      next.q = "";
      break;
    case "property_type":
      next.property_type = "";
      break;
    case "minBedrooms":
      next.minBedrooms = "";
      break;
    case "price":
      next.minPriceM = "";
      next.maxPriceM = "";
      break;
    case "deposit":
      next.minDepositM = "";
      next.maxDepositM = "";
      break;
    case "area":
      next.minArea = "";
      next.maxArea = "";
      break;
    case "has_parking":
      next.has_parking = false;
      break;
    case "has_elevator":
      next.has_elevator = false;
      break;
    case "has_storage":
      next.has_storage = false;
      break;
    case "has_balcony":
      next.has_balcony = false;
      break;
    case "verified":
      next.verified = false;
      break;
    case "featured":
      next.featured = false;
      break;
    case "investment":
      next.investment = false;
      next.investment_tag = "";
      break;
    case "city":
      next.city = "";
      next.district = "";
      next.neighborhood = "";
      break;
    case "district":
      next.district = "";
      next.neighborhood = "";
      break;
    case "neighborhood":
      next.neighborhood = "";
      break;
    default:
      break;
  }
  return next;
}
