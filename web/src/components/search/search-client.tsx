"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Bookmark,
  BookmarkPlus,
  ChevronLeft,
  List,
  Map as MapIcon,
  MapPin,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { ListingCard } from "@/components/listing-card";
import { ListingMap } from "@/components/map/listing-map";
import { dealPriceLabel, type MapListingItem } from "@/lib/map";
import { PaginationBar } from "@/components/pagination";
import { FilterDrawer } from "@/components/search/filter-drawer";
import { EmptyState, Spinner } from "@/components/ui";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import {
  DEAL_TAB_LABEL,
  DEAL_TYPES,
  ORDERING_OPTIONS,
  PROPERTY_LABEL,
} from "@/lib/constants";
import { formatNumber } from "@/lib/format";
import { cityCenter } from "@/lib/locations";
import {
  EMPTY_FILTERS,
  clearChip,
  countActiveFilters,
  filterChips,
  filtersToQuery,
  type SearchFilters,
} from "@/lib/search";
import type { City, Listing, Paginated } from "@/lib/types";
import { cn } from "@/lib/utils";

interface SearchClientProps {
  initialData: Paginated<Listing>;
  locations: City[];
  initialFilters: SearchFilters;
  initialPage: number;
  syncKey: string;
  loadFailed: boolean;
}

const PAGE_TITLES: Record<string, string> = {
  sale: "خرید و فروش ملک",
  rent: "رهن و اجاره ملک",
  full_mortgage: "رهن کامل ملک",
  "": "جستجوی ملک",
};

export function SearchClient({
  initialData,
  locations,
  initialFilters,
  initialPage,
  syncKey,
  loadFailed,
}: SearchClientProps) {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [filters, setFilters] = useState<SearchFilters>(initialFilters);
  const [, setPage] = useState(initialPage);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [showMap, setShowMap] = useState(true);
  const [mobileView, setMobileView] = useState<"list" | "map">("list");
  const [searchInput, setSearchInput] = useState(initialFilters.q);
  const [saveOpen, setSaveOpen] = useState(false);
  const [saveTitle, setSaveTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [isPending, startTransition] = useTransition();
  const resultsTopRef = useRef<HTMLDivElement>(null);

  // Sync local state when the server-rendered results change (back/forward, links, etc.).
  useEffect(() => {
    setFilters(initialFilters);
    setPage(initialPage);
    setSearchInput(initialFilters.q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncKey]);

  const navigate = useCallback(
    (nextFilters: SearchFilters, nextPage = 1) => {
      const query = filtersToQuery(nextFilters, nextPage);
      setFilters(nextFilters);
      setPage(nextPage);
      setDrawerOpen(false);
      startTransition(() => {
        router.push(query ? `/search?${query}` : "/search", { scroll: false });
      });
      window.setTimeout(() => {
        resultsTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    },
    [router],
  );

  const selectedCity = useMemo(
    () => locations.find((item) => item.slug === filters.city) || null,
    [locations, filters.city],
  );
  const { district, neighborhood, resolvedCity } = useMemo(() => {
    let city: City | null = selectedCity;
    let matchedDistrict = null;
    if (city) {
      matchedDistrict =
        city.districts.find(
          (item) => String(item.id) === filters.district || item.slug === filters.district,
        ) || null;
    } else if (filters.district) {
      for (const item of locations) {
        const found = item.districts.find(
          (entry) => String(entry.id) === filters.district || entry.slug === filters.district,
        );
        if (found) {
          city = item;
          matchedDistrict = found;
          break;
        }
      }
    }
    const matchedNeighborhood =
      matchedDistrict && filters.neighborhood
        ? matchedDistrict.neighborhoods.find(
            (item) => String(item.id) === filters.neighborhood || item.slug === filters.neighborhood,
          ) || null
        : null;
    return {
      resolvedCity: city,
      district: matchedDistrict,
      neighborhood: matchedNeighborhood,
    };
  }, [locations, selectedCity, filters.district, filters.neighborhood]);

  const activeCount = countActiveFilters(filters);
  const allChips = useMemo(() => {
    const chips: { key: string; label: string }[] = [];
    if (filters.city && resolvedCity) chips.push({ key: "city", label: `شهر: ${resolvedCity.name}` });
    if (district) chips.push({ key: "district", label: district.label });
    if (neighborhood) chips.push({ key: "neighborhood", label: neighborhood.name });
    if (filters.agency) chips.push({ key: "agency", label: "فیلتر آژانس یا شعبه" });
    return [...chips, ...filterChips(filters)];
  }, [district, neighborhood, resolvedCity, filters]);
  const mapCenter = useMemo(() => cityCenter(resolvedCity), [resolvedCity]);

  const mapItems: MapListingItem[] = useMemo(
    () =>
      initialData.results
        .filter((item) => item.latitude && item.longitude)
        .map((item) => ({
          id: item.id,
          slug: item.slug,
          title: item.title,
          latitude: Number(item.latitude),
          longitude: Number(item.longitude),
          priceLabel: dealPriceLabel(
            item.deal_type,
            item.deal_type === "sale" ? item.sale_price : item.deposit,
          ),
          coverImage: item.cover_image,
          isFeatured: item.is_featured,
          dealType: item.deal_type,
        })),
    [initialData.results],
  );

  const changeDealType = (dealType: SearchFilters["deal_type"]) => {
    if (dealType === filters.deal_type) return;
    navigate(
      {
        ...filters,
        deal_type: dealType,
        minPriceM: "",
        maxPriceM: "",
        minDepositM: "",
        maxDepositM: "",
      },
      1,
    );
  };

  const submitTextSearch = (event: React.FormEvent) => {
    event.preventDefault();
    navigate({ ...filters, q: searchInput.trim() }, 1);
  };

  const removeChip = (key: string) => {
    if (key === "agency") {
      navigate({ ...filters, agency: "" }, 1);
      return;
    }
    navigate(clearChip(filters, key), 1);
  };

  const openSaveDialog = () => {
    if (!user) {
      const nextUrl = `/search?${filtersToQuery(filters, 1)}`;
      router.push(`/login?next=${encodeURIComponent(nextUrl)}`);
      return;
    }
    const where = district
      ? resolvedCity
        ? `در ${district.name}، ${resolvedCity.name}`
        : `در ${district.name}`
      : resolvedCity
        ? `در ${resolvedCity.name}`
        : "در سراسر ایران";
    const parts = [
      (filters.deal_type && DEAL_TAB_LABEL[filters.deal_type]) || "جستجوی ملک",
      filters.property_type ? PROPERTY_LABEL[filters.property_type] : "",
      where,
    ].filter(Boolean);
    setSaveTitle(parts.join(" "));
    setSaveOpen(true);
  };

  const submitSavedSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    if (saveTitle.trim().length < 2) {
      toast.error("عنوان جستجو را کامل وارد کنید.");
      return;
    }
    setSaving(true);
    try {
      await apiFetch("/saved-searches/", {
        method: "POST",
        body: { title: saveTitle.trim(), query: filtersToQuery(filters, 1) },
      });
      toast.success("جستجوی شما ذخیره شد.", {
        description: "از بخش «جستجوهای ذخیره‌شده» در پنل کاربری می‌توانید آن را دوباره باز کنید.",
      });
      setSaveOpen(false);
    } catch (error) {
      toast.error(extractMessages(error));
    } finally {
      setSaving(false);
    }
  };

  const handleMapSelect = (id: number) => {
    setSelectedId(id);
    if (window.innerWidth >= 1024) {
      document.getElementById(`listing-card-${id}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  const title = `${PAGE_TITLES[filters.deal_type] || PAGE_TITLES[""]} ${
    resolvedCity ? `در ${resolvedCity.name}` : "در سراسر ایران"
  }`;
  const showMapPanel = showMap || mobileView === "map";

  return (
    <div className="min-h-screen bg-[#faf9f6]">
      {/* Page heading + text search */}
      <section className="border-b border-slate-200/70 bg-white">
        <div className="container-page py-6 lg:py-8">
          <nav className="flex items-center gap-1.5 text-xs text-slate-500" aria-label="مسیر صفحه">
            <Link href="/" className="transition hover:text-brand">
              خانه
            </Link>
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="font-medium text-slate-700">جستجوی ملک</span>
          </nav>
          <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-2xl font-black tracking-tight text-ink sm:text-[1.75rem]">{title}</h1>
              <p className="mt-2 text-sm text-slate-500">
                {isPending ? "در حال به‌روزرسانی نتایج…" : `${formatNumber(initialData.count)} آگهی مطابق جستجوی شما پیدا شد`}
              </p>
            </div>
            <form onSubmit={submitTextSearch} className="flex w-full max-w-md items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="جستجو در عنوان، شهر، محله یا آژانس…"
                  className="input-base !h-11 pr-10"
                  aria-label="جستجوی متنی"
                />
              </div>
              <button type="submit" className="btn-dark !h-11 shrink-0">
                جستجو
              </button>
            </form>
          </div>
        </div>
      </section>

      <div className="container-page py-6">
        <div ref={resultsTopRef} className="scroll-mt-24">
          {/* Controls */}
          <div className="rounded-2xl border border-line bg-white p-2.5 shadow-[0_12px_34px_-28px_rgba(16,28,44,0.45)] sm:p-3">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div className="scrollbar-hide flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-50 p-1">
                <button
                  type="button"
                  onClick={() => changeDealType("")}
                  className={cn(
                    "shrink-0 rounded-lg px-4 py-2 text-sm font-bold transition",
                    filters.deal_type === "" ? "bg-white text-brand shadow-sm ring-1 ring-slate-200/70" : "text-slate-500 hover:text-ink",
                  )}
                >
                  همه
                </button>
                {DEAL_TYPES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    onClick={() => changeDealType(item.value)}
                    className={cn(
                      "shrink-0 rounded-lg px-4 py-2 text-sm font-bold transition",
                      filters.deal_type === item.value
                        ? "bg-white text-brand shadow-sm ring-1 ring-slate-200/70"
                        : "text-slate-500 hover:text-ink",
                    )}
                  >
                    {item.tab}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  className={cn(
                    "btn-secondary relative !h-10 !py-2",
                    activeCount > 0 && "!border-brand/30 !bg-brand-soft !text-brand",
                  )}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  فیلترها
                  {activeCount > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-[10px] font-black text-white">
                      {formatNumber(activeCount)}
                    </span>
                  )}
                </button>

                <select
                  value={filters.ordering}
                  onChange={(event) => navigate({ ...filters, ordering: event.target.value }, 1)}
                  className="input-base !h-10 !w-auto !rounded-xl !py-2 pl-8 text-sm font-semibold"
                  aria-label="مرتب‌سازی نتایج"
                >
                  <option value="">مرتب‌سازی: پیشنهاد ایران ملک</option>
                  {ORDERING_OPTIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setShowMap((value) => !value)}
                  className={cn(
                    "hidden h-10 items-center gap-1.5 rounded-xl border px-3.5 text-sm font-semibold transition lg:inline-flex",
                    showMap
                      ? "border-ink bg-ink text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
                  )}
                  aria-pressed={showMap}
                >
                  <MapIcon className="h-4 w-4" />
                  نمایش نقشه
                </button>

                <button
                  type="button"
                  onClick={openSaveDialog}
                  disabled={authLoading}
                  className="btn-ghost !h-10 border border-slate-200 !px-3.5"
                  title={user ? "ذخیره این جستجو" : "برای ذخیره جستجو وارد شوید"}
                >
                  <BookmarkPlus className="h-4 w-4" />
                  <span className="hidden sm:inline">ذخیره جستجو</span>
                </button>
              </div>
            </div>
          </div>

          {/* Chips */}
          {allChips.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {allChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => removeChip(chip.key)}
                  className="group inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white py-1.5 pr-3 pl-2 text-xs font-semibold text-slate-700 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                >
                  {chip.label}
                  <X className="h-3.5 w-3.5 text-slate-400 transition group-hover:text-rose-500" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => navigate({ ...EMPTY_FILTERS, ordering: filters.ordering }, 1)}
                className="text-xs font-bold text-brand hover:underline"
              >
                حذف همه فیلترها
              </button>
            </div>
          )}

          {/* Mobile list/map switch */}
          <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileView("list")}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-bold transition",
                mobileView === "list" ? "bg-white text-ink shadow-sm" : "text-slate-500",
              )}
            >
              <List className="h-4 w-4" />
              نمایش لیست
            </button>
            <button
              type="button"
              onClick={() => setMobileView("map")}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-bold transition",
                mobileView === "map" ? "bg-white text-ink shadow-sm" : "text-slate-500",
              )}
            >
              <MapIcon className="h-4 w-4" />
              نمایش روی نقشه
            </button>
          </div>

          {/* Results + map */}
          <div
            className={cn(
              "relative mt-5 grid items-start gap-6 transition",
              showMap && "lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_400px]",
              isPending && "pointer-events-none",
            )}
            aria-busy={isPending}
          >
            {isPending && (
              <div className="absolute inset-0 z-30 flex items-start justify-center rounded-2xl bg-white/45 pt-24 backdrop-blur-[1px]">
                <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-ink shadow-card">
                  <Spinner className="h-4 w-4 text-brand" />
                  در حال به‌روزرسانی…
                </span>
              </div>
            )}

            <div className={cn(mobileView === "map" && "hidden lg:block")}>
              {loadFailed ? (
                <EmptyState
                  icon={<AlertCircle className="h-6 w-6" />}
                  title="دریافت آگهی‌ها ممکن نشد"
                  description="ارتباط با سرور برقرار نشد یا صفحه مورد نظر یافت نشد. لطفاً دوباره تلاش کنید."
                  action={
                    <button type="button" onClick={() => router.refresh()} className="btn-primary">
                      تلاش دوباره
                    </button>
                  }
                />
              ) : initialData.results.length === 0 ? (
                <EmptyState
                  icon={<Search className="h-6 w-6" />}
                  title="آگهی‌ای با این مشخصات پیدا نشد"
                  description="فیلترها را تغییر دهید یا شهر، محدوده قیمت و منطقه را بازتر در نظر بگیرید. می‌توانید جستجو را ذخیره کنید تا آگهی‌های جدید را بعداً ببینید."
                  action={
                    <div className="flex flex-wrap justify-center gap-2">
                      <Link href="/search" className="btn-primary">
                        نمایش همه آگهی‌ها
                      </Link>
                      <button type="button" onClick={() => setDrawerOpen(true)} className="btn-secondary">
                        <SlidersHorizontal className="h-4 w-4" />
                        تغییر فیلترها
                      </button>
                    </div>
                  }
                />
              ) : (
                <>
                  <div
                    className={cn(
                      "grid gap-5 sm:grid-cols-2",
                      !showMap && "lg:grid-cols-3",
                    )}
                  >
                    {initialData.results.map((listing) => (
                      <div
                        key={listing.id}
                        id={`listing-card-${listing.id}`}
                        onMouseEnter={() => setSelectedId(listing.id)}
                        className={cn(
                          "rounded-2xl transition-all duration-300",
                          selectedId === listing.id && showMap && "ring-2 ring-brand ring-offset-4 ring-offset-[#faf9f6]",
                        )}
                      >
                        <ListingCard listing={listing} className="h-full" />
                      </div>
                    ))}
                  </div>

                  <div className="mt-8">
                    <PaginationBar
                      page={initialData.page}
                      totalPages={initialData.total_pages}
                      onChange={(nextPage) => navigate(filters, nextPage)}
                    />
                    {initialData.total_pages > 1 && (
                      <p className="mt-3 text-center text-xs text-slate-500">
                        صفحه {formatNumber(initialData.page)} از {formatNumber(initialData.total_pages)}
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>

            {showMapPanel && (
              <aside
                className={cn(
                  "overflow-hidden rounded-2xl border border-line bg-white shadow-card",
                  mobileView === "map" ? "block" : "hidden",
                  showMap ? "lg:sticky lg:top-[96px] lg:block" : "lg:hidden",
                )}
                aria-label="نقشه آگهی‌ها"
              >
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-ink">
                    <MapPin className="h-4 w-4 text-brand" />
                    موقعیت تقریبی روی نقشه
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                    {formatNumber(mapItems.length)} مورد
                  </span>
                </div>
                <div className="h-[62vh] min-h-[420px] lg:h-[calc(100vh-190px)] lg:min-h-[520px]">
                  <ListingMap
                    items={mapItems}
                    selectedId={selectedId}
                    onSelect={handleMapSelect}
                    center={mapCenter}
                    height="100%"
                  />
                </div>
                <p className="border-t border-slate-100 bg-slate-50 px-4 py-2.5 text-[11px] leading-5 text-slate-500">
                  موقعیت نمایش‌داده‌شده تقریبی است تا حریم خصوصی مالکان حفظ شود.
                </p>
              </aside>
            )}
          </div>
        </div>
      </div>

      <FilterDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        filters={filters}
        cities={locations}
        onApply={(next) => navigate(next, 1)}
      />

      {saveOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <button
            type="button"
            aria-label="بستن"
            className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
            onClick={() => setSaveOpen(false)}
          />
          <form
            onSubmit={submitSavedSearch}
            className="relative z-10 w-full max-w-md rounded-3xl bg-white p-6 shadow-float"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                  <Bookmark className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-black text-ink">ذخیره این جستجو</h2>
                  <p className="mt-0.5 text-xs text-slate-500">بعداً با یک کلیک همین نتایج را ببینید</p>
                </div>
              </div>
              <button type="button" onClick={() => setSaveOpen(false)} className="btn-ghost !px-2" aria-label="بستن">
                <X className="h-5 w-5" />
              </button>
            </div>
            <label className="label-base mt-5" htmlFor="saved-search-title">
              عنوان جستجو
            </label>
            <input
              id="saved-search-title"
              value={saveTitle}
              onChange={(event) => setSaveTitle(event.target.value)}
              className="input-base"
              maxLength={140}
              placeholder="مثلاً خرید آپارتمان در مشهد"
              autoFocus
            />
            <div className="mt-5 rounded-xl bg-slate-50 px-3.5 py-3 text-xs leading-6 text-slate-500">
              فیلترهای فعلی (شهر، نوع معامله، منطقه، قیمت، متراژ و امکانات) همراه با این جستجو ذخیره می‌شوند.
            </div>
            <div className="mt-5 flex gap-2.5">
              <button type="submit" disabled={saving} className="btn-primary flex-1">
                {saving ? <Spinner className="h-4 w-4" /> : <BookmarkPlus className="h-4 w-4" />}
                ذخیره جستجو
              </button>
              <button type="button" onClick={() => setSaveOpen(false)} className="btn-secondary">
                انصراف
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function extractMessages(error: unknown): string {
  return extractErrorMessages(error)[0] || "خطایی رخ داد.";
}
