import type { Metadata } from "next";

import { SearchClient } from "@/components/search/search-client";
import { serverApiOrNull } from "@/lib/api";
import {
  filtersToQuery,
  firstParam,
  parseFiltersFromParams,
  type RawSearchParams,
} from "@/lib/search";
import type { Listing, LocationsResponse, Paginated } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "جستجوی ملک در سراسر ایران",
  description:
    "جستجوی پیشرفته آگهی‌های خرید، فروش، رهن و اجاره در شهرهای ایران؛ فیلتر بر اساس شهر، منطقه، قیمت، متراژ و امکانات.",
};

const EMPTY_PAGE: Paginated<Listing> = {
  count: 0,
  page: 1,
  page_size: 12,
  total_pages: 0,
  next: null,
  previous: null,
  results: [],
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>;
}) {
  const raw = await searchParams;
  const filters = parseFiltersFromParams(raw);
  const rawPage = Number(firstParam(raw.page));
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const query = filtersToQuery(filters, page);

  const [dataResult, locationsResult] = await Promise.all([
    serverApiOrNull<Paginated<Listing>>(`/listings/?${query}`),
    serverApiOrNull<LocationsResponse>("/locations/"),
  ]);

  // An out-of-range page returns 404 from DRF: fall back to an empty page for that page number.
  const data = dataResult || { ...EMPTY_PAGE, page };
  const locations = locationsResult || { cities: [] };

  return (
    <SearchClient
      initialData={data}
      locations={locations.cities}
      initialFilters={filters}
      initialPage={page}
      syncKey={query}
      loadFailed={!dataResult}
    />
  );
}
