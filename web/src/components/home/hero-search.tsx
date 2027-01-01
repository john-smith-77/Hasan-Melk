"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Map as MapIcon, MapPin, Search } from "lucide-react";

import { DEAL_TYPES, PROPERTY_TYPES } from "@/lib/constants";
import { defaultCitySlug, groupCitiesByProvince } from "@/lib/locations";
import type { City, DealType } from "@/lib/types";
import { cn } from "@/lib/utils";

export function HeroSearch({ cities }: { cities: City[] }) {
  const router = useRouter();
  const [citySlug, setCitySlug] = useState(() => defaultCitySlug(cities));
  const [dealType, setDealType] = useState<DealType>("sale");
  const [district, setDistrict] = useState("");
  const [propertyType, setPropertyType] = useState("");

  const cityGroups = useMemo(() => groupCitiesByProvince(cities), [cities]);
  const selectedCity = cities.find((item) => item.slug === citySlug) || null;
  const districts = selectedCity?.districts || [];

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    params.set("deal_type", dealType);
    if (citySlug) params.set("city", citySlug);
    if (district) params.set("district", district);
    if (propertyType) params.set("property_type", propertyType);
    router.push(`/search?${params.toString()}`);
  };

  const popularDistricts = districts.slice(0, 4);

  return (
    <div className="w-full">
      <form
        onSubmit={submit}
        className="rounded-[1.75rem] border border-white/70 bg-white/95 p-3 shadow-float backdrop-blur sm:p-4"
      >
        <div className="flex flex-wrap items-center gap-1 rounded-2xl bg-slate-50 p-1.5" role="tablist" aria-label="نوع معامله">
          {DEAL_TYPES.map((item) => {
            const active = dealType === item.value;
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setDealType(item.value)}
                className={cn(
                  "flex-1 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-bold transition sm:flex-none",
                  active
                    ? "bg-white text-brand shadow-[0_6px_18px_-10px_rgba(16,28,44,0.45)] ring-1 ring-slate-200/70"
                    : "text-slate-500 hover:text-ink",
                )}
              >
                {item.tab}
              </button>
            );
          })}
        </div>

        <div className="mt-3 grid gap-2.5 lg:grid-cols-[1fr_1.1fr_1fr_auto]">
          <label className="group relative flex items-center rounded-2xl border border-slate-200 bg-white pr-11 pl-3 transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
            <MapPin className="pointer-events-none absolute right-4 h-[18px] w-[18px] text-brand" />
            <span className="sr-only">انتخاب شهر</span>
            <select
              value={citySlug}
              onChange={(event) => {
                setCitySlug(event.target.value);
                setDistrict("");
              }}
              className="h-[52px] w-full appearance-none bg-transparent text-sm font-semibold text-ink outline-none"
              aria-label="شهر"
            >
              <option value="">همه شهرهای ایران</option>
              {cityGroups.map((group) => (
                <optgroup key={group.province} label={group.province}>
                  {group.cities.map((item) => (
                    <option key={item.id} value={item.slug}>
                      {item.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>

          <label className="group relative flex items-center rounded-2xl border border-slate-200 bg-white pr-11 pl-3 transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
            <MapIcon className="pointer-events-none absolute right-4 h-[18px] w-[18px] text-brand" />
            <span className="sr-only">انتخاب منطقه</span>
            <select
              value={district}
              onChange={(event) => setDistrict(event.target.value)}
              disabled={!selectedCity}
              className="h-[52px] w-full appearance-none bg-transparent text-sm font-semibold text-ink outline-none disabled:text-slate-400"
              aria-label="منطقه"
            >
              <option value="">{selectedCity ? `همه مناطق ${selectedCity.name}` : "ابتدا شهر را انتخاب کنید"}</option>
              {districts.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <label className="relative flex items-center rounded-2xl border border-slate-200 bg-white pr-11 pl-3 transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/10">
            <Building2 className="pointer-events-none absolute right-4 h-[18px] w-[18px] text-brand" />
            <span className="sr-only">نوع ملک</span>
            <select
              value={propertyType}
              onChange={(event) => setPropertyType(event.target.value)}
              className="h-[52px] w-full appearance-none bg-transparent text-sm font-semibold text-ink outline-none"
              aria-label="نوع ملک"
            >
              <option value="">همه انواع ملک</option>
              {PROPERTY_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </label>

          <button type="submit" className="btn-primary h-[52px] !rounded-2xl !px-7 text-[15px]">
            <Search className="h-[18px] w-[18px]" />
            جستجوی ملک
          </button>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
        <span className="font-medium text-slate-500">جستجوهای پرطرفدار:</span>
        {popularDistricts.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() =>
              router.push(
                `/search?city=${encodeURIComponent(citySlug)}&district=${item.id}&deal_type=${dealType}`,
              )
            }
            className="rounded-full border border-slate-200/80 bg-white/70 px-3 py-1.5 font-medium text-slate-600 backdrop-blur transition hover:border-brand/30 hover:text-brand"
          >
            {item.name}
          </button>
        ))}
        {selectedCity && (
          <button
            type="button"
            onClick={() => router.push(`/search?city=${encodeURIComponent(selectedCity.slug)}`)}
            className="rounded-full border border-slate-200/80 bg-white/70 px-3 py-1.5 font-medium text-slate-600 backdrop-blur transition hover:border-brand/30 hover:text-brand"
          >
            همه آگهی‌های {selectedCity.name}
          </button>
        )}
        <button
          type="button"
          onClick={() => router.push(`/search?deal_type=full_mortgage`)}
          className="rounded-full border border-slate-200/80 bg-white/70 px-3 py-1.5 font-medium text-slate-600 backdrop-blur transition hover:border-brand/30 hover:text-brand"
        >
          رهن کامل
        </button>
      </div>
    </div>
  );
}
