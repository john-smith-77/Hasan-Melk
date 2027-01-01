"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, RefreshCw, SlidersHorizontal } from "lucide-react";

import { Spinner } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import type { MarketStatistics, StatisticsOptions } from "@/lib/types";
import { buildQuery, cn } from "@/lib/utils";

interface StatisticsFiltersProps {
  filters: MarketStatistics["filters"];
  options: StatisticsOptions;
}

function makeUrl(values: {
  deal_type: string;
  property_type: string;
  province: string;
  city: string;
}) {
  const query = buildQuery({
    deal_type: values.deal_type || null,
    property_type: values.property_type || null,
    province: values.province || null,
    city: values.city || null,
  });
  return query ? `/statistics?${query}` : "/statistics";
}

export function StatisticsFilters({ filters, options }: StatisticsFiltersProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [dealType, setDealType] = useState(filters.deal_type || "");
  const [propertyType, setPropertyType] = useState(filters.property_type || "");
  const [province, setProvince] = useState(filters.province || "");
  const [city, setCity] = useState(filters.city || "");

  useEffect(() => {
    setDealType(filters.deal_type || "");
    setPropertyType(filters.property_type || "");
    setProvince(filters.province || "");
    setCity(filters.city || "");
  }, [filters.deal_type, filters.property_type, filters.province, filters.city]);

  const navigate = (next: {
    deal_type: string;
    property_type: string;
    province: string;
    city: string;
  }) => {
    startTransition(() => {
      router.push(makeUrl(next), { scroll: false });
    });
  };

  const current = { deal_type: dealType, property_type: propertyType, province, city };
  const cityOptions = province
    ? options.cities.filter((item) => item.province === province)
    : options.cities;
  const hasActiveFilter = Boolean(dealType || propertyType || province || city);

  return (
    <div className="rounded-2xl border border-line bg-white p-4 shadow-[0_14px_36px_-28px_rgba(16,28,44,0.4)] sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="inline-flex items-center gap-2 text-sm font-black text-ink">
          <SlidersHorizontal className="h-4 w-4 text-brand" />
          فیلتر آمار
        </h2>
        <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
          {isPending ? (
            <>
              <Spinner className="h-3.5 w-3.5 text-brand" />
              در حال به‌روزرسانی آمار…
            </>
          ) : (
            <>با تغییر هر گزینه، آمار همه بخش‌ها به‌روز می‌شود.</>
          )}
        </span>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold text-slate-600">نوع معامله</span>
          <select
            value={dealType}
            onChange={(event) => {
              const value = event.target.value;
              setDealType(value);
              navigate({ ...current, deal_type: value });
            }}
            className="input-base !py-2.5 !text-xs"
          >
            <option value="">همه معامله‌ها</option>
            {options.deal_types.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label} ({formatNumber(item.count)})
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-bold text-slate-600">نوع ملک</span>
          <select
            value={propertyType}
            onChange={(event) => {
              const value = event.target.value;
              setPropertyType(value);
              navigate({ ...current, property_type: value });
            }}
            className="input-base !py-2.5 !text-xs"
          >
            <option value="">همه انواع ملک</option>
            {options.property_types.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label} ({formatNumber(item.count)})
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-bold text-slate-600">استان</span>
          <select
            value={province}
            onChange={(event) => {
              const value = event.target.value;
              const nextCity = value && city ? city : "";
              const selectedCity = value
                ? options.cities.find((item) => item.slug === nextCity)
                : null;
              const cityMatchesProvince = !value || (selectedCity && selectedCity.province === value);
              const resolvedCity = cityMatchesProvince ? nextCity : "";
              setProvince(value);
              setCity(resolvedCity);
              navigate({ ...current, province: value, city: resolvedCity });
            }}
            className="input-base !py-2.5 !text-xs"
          >
            <option value="">همه استان‌ها</option>
            {options.provinces.map((item) => (
              <option key={item.name} value={item.name}>
                {item.name} ({formatNumber(item.listing_count)})
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-xs font-bold text-slate-600">شهر</span>
          <select
            value={city}
            onChange={(event) => {
              const value = event.target.value;
              const selected = options.cities.find((item) => item.slug === value);
              const nextProvince = selected?.province || province;
              setCity(value);
              if (selected) setProvince(selected.province);
              navigate({ ...current, city: value, province: nextProvince });
            }}
            className="input-base !py-2.5 !text-xs"
          >
            <option value="">همه شهرها</option>
            {cityOptions.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.name} ({formatNumber(item.listing_count)})
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
          <MapPin className="h-3.5 w-3.5 text-brand" />
          {hasActiveFilter
            ? "آمار زیر بر اساس فیلترهای انتخاب‌شده محاسبه شده است."
            : "آمار زیر برای همه آگهی‌های فعال ایران ملک محاسبه شده است."}
        </span>
        {hasActiveFilter && (
          <Link
            href="/statistics"
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50",
              isPending && "pointer-events-none opacity-60",
            )}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            حذف همه فیلترها
          </Link>
        )}
      </div>
    </div>
  );
}
