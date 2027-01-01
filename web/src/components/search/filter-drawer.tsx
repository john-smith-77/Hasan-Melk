"use client";

import { useEffect, useMemo, useState } from "react";
import { RotateCcw, SlidersHorizontal, X } from "lucide-react";

import { BEDROOM_OPTIONS, DEAL_TYPES, INVESTMENT_TAG_OPTIONS, PROPERTY_TYPES } from "@/lib/constants";
import {
  EMPTY_FILTERS,
  type SearchFilters,
} from "@/lib/search";
import { groupCitiesByProvince } from "@/lib/locations";
import type { City } from "@/lib/types";
import { cn } from "@/lib/utils";

interface FilterDrawerProps {
  open: boolean;
  onClose: () => void;
  filters: SearchFilters;
  cities: City[];
  onApply: (next: SearchFilters) => void;
}

const FEATURE_TOGGLES: { key: keyof SearchFilters; label: string }[] = [
  { key: "has_parking", label: "پارکینگ" },
  { key: "has_elevator", label: "آسانسور" },
  { key: "has_storage", label: "انباری" },
  { key: "has_balcony", label: "بالکن" },
];

const PRICE_LABEL: Record<string, string> = {
  sale: "قیمت فروش",
  rent: "اجاره ماهانه",
  full_mortgage: "مبلغ رهن کامل",
};

export function FilterDrawer({ open, onClose, filters, cities, onApply }: FilterDrawerProps) {
  const [draft, setDraft] = useState<SearchFilters>(filters);

  useEffect(() => {
    if (open) setDraft(filters);
  }, [open, filters]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  const cityGroups = useMemo(() => groupCitiesByProvince(cities), [cities]);
  const selectedCity = useMemo(
    () => cities.find((item) => item.slug === draft.city),
    [cities, draft.city],
  );
  const districts = useMemo(() => selectedCity?.districts || [], [selectedCity]);
  const selectedDistrict = useMemo(
    () => districts.find((item) => String(item.id) === draft.district),
    [districts, draft.district],
  );
  const neighborhoods = selectedDistrict?.neighborhoods || [];

  const update = <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => {
    setDraft((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "city") {
        next.district = "";
        next.neighborhood = "";
      }
      if (key === "district") next.neighborhood = "";
      if (key === "deal_type" && value !== prev.deal_type) {
        next.minPriceM = "";
        next.maxPriceM = "";
        next.minDepositM = "";
        next.maxDepositM = "";
      }
      if (key === "property_type" && value === "land") {
        next.minBedrooms = "";
      }
      if (key === "investment" && !value) {
        next.investment_tag = "";
      }
      return next;
    });
  };

  if (!open) return null;

  const apply = () => {
    onApply({ ...draft, ordering: filters.ordering });
  };

  return (
    <div className="fixed inset-0 z-[70] flex justify-start" role="dialog" aria-modal="true" aria-label="فیلترهای جستجو">
      <button
        type="button"
        aria-label="بستن فیلترها"
        onClick={onClose}
        className="absolute inset-0 bg-ink/45 backdrop-blur-[2px]"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-float">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <SlidersHorizontal className="h-[18px] w-[18px]" />
            </span>
            <div>
              <h2 className="text-base font-black text-ink">فیلترهای جستجو</h2>
              <p className="text-[11px] text-slate-500">نتایج را دقیق‌تر پیدا کنید</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setDraft({ ...EMPTY_FILTERS, ordering: draft.ordering })}
              className="btn-ghost !px-2.5 !text-xs"
              title="پاک کردن همه فیلترها"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              پاک کردن
            </button>
            <button type="button" onClick={onClose} className="btn-ghost !px-2" aria-label="بستن">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
          <section>
            <p className="label-base">نوع معامله</p>
            <div className="grid grid-cols-2 gap-2">
              <FilterChoice
                active={draft.deal_type === ""}
                onClick={() => update("deal_type", "")}
                label="همه"
              />
              {DEAL_TYPES.map((item) => (
                <FilterChoice
                  key={item.value}
                  active={draft.deal_type === item.value}
                  onClick={() => update("deal_type", item.value)}
                  label={item.label}
                />
              ))}
            </div>
          </section>

          <section>
            <label className="label-base" htmlFor="filter-property">
              نوع ملک
            </label>
            <select
              id="filter-property"
              value={draft.property_type}
              onChange={(event) => update("property_type", event.target.value as SearchFilters["property_type"])}
              className="input-base"
            >
              <option value="">همه انواع ملک</option>
              {PROPERTY_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </section>

          <section>
            <label className="label-base" htmlFor="filter-city">
              شهر
            </label>
            <select
              id="filter-city"
              value={draft.city}
              onChange={(event) => update("city", event.target.value)}
              className="input-base"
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
          </section>

          <section className="grid grid-cols-2 gap-3">
            <div>
              <label className="label-base" htmlFor="filter-district">
                منطقه
              </label>
              <select
                id="filter-district"
                value={draft.district}
                onChange={(event) => update("district", event.target.value)}
                disabled={!selectedCity}
                className="input-base"
              >
                <option value="">
                  {selectedCity ? `همه مناطق ${selectedCity.name}` : "ابتدا شهر را انتخاب کنید"}
                </option>
                {districts.map((item) => (
                  <option key={item.id} value={String(item.id)}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-base" htmlFor="filter-neighborhood">
                محله
              </label>
              <select
                id="filter-neighborhood"
                value={draft.neighborhood}
                onChange={(event) => update("neighborhood", event.target.value)}
                disabled={!draft.district}
                className="input-base"
              >
                <option value="">{draft.district ? "همه محله‌ها" : "ابتدا منطقه را انتخاب کنید"}</option>
                {neighborhoods.map((item) => (
                  <option key={item.id} value={String(item.id)}>
                    {item.name}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {draft.deal_type ? (
            <section className="space-y-3 rounded-2xl bg-slate-50 p-4">
              <div>
                <p className="mb-2.5 text-sm font-bold text-ink">
                  {PRICE_LABEL[draft.deal_type] || "محدوده قیمت"}
                  <span className="mr-1.5 text-[11px] font-normal text-slate-500">(میلیون تومان)</span>
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <PriceInput
                    placeholder="از"
                    value={draft.minPriceM}
                    onChange={(value) => update("minPriceM", value)}
                    ariaLabel="حداقل قیمت"
                  />
                  <PriceInput
                    placeholder="تا"
                    value={draft.maxPriceM}
                    onChange={(value) => update("maxPriceM", value)}
                    ariaLabel="حداکثر قیمت"
                  />
                </div>
              </div>
              {draft.deal_type === "rent" && (
                <div>
                  <p className="mb-2.5 text-sm font-bold text-ink">
                    ودیعه (رهن)
                    <span className="mr-1.5 text-[11px] font-normal text-slate-500">(میلیون تومان)</span>
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <PriceInput
                      placeholder="از"
                      value={draft.minDepositM}
                      onChange={(value) => update("minDepositM", value)}
                      ariaLabel="حداقل ودیعه"
                    />
                    <PriceInput
                      placeholder="تا"
                      value={draft.maxDepositM}
                      onChange={(value) => update("maxDepositM", value)}
                      ariaLabel="حداکثر ودیعه"
                    />
                  </div>
                </div>
              )}
              <p className="text-[11px] leading-5 text-slate-500">
                مثال: برای بودجه ۱۲ میلیارد تومانی، عدد ۱۲۰۰۰ را وارد کنید.
              </p>
            </section>
          ) : (
            <p className="rounded-xl bg-amber-50 px-3.5 py-3 text-xs leading-5 text-amber-800">
              برای فیلتر بر اساس قیمت یا ودیعه، ابتدا نوع معامله را انتخاب کنید.
            </p>
          )}

          <section>
            <p className="label-base">متراژ (متر مربع)</p>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                placeholder="حداقل"
                value={draft.minArea}
                onChange={(event) => update("minArea", event.target.value.replace(/[^\d۰-۹]/g, ""))}
                className="input-base text-right"
                aria-label="حداقل متراژ"
              />
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                placeholder="حداکثر"
                value={draft.maxArea}
                onChange={(event) => update("maxArea", event.target.value.replace(/[^\d۰-۹]/g, ""))}
                className="input-base text-right"
                aria-label="حداکثر متراژ"
              />
            </div>
          </section>

          {draft.property_type !== "land" &&
            draft.property_type !== "commercial" &&
            draft.property_type !== "office" && (
              <section>
                <label className="label-base" htmlFor="filter-bedrooms">
                  تعداد خواب
                </label>
                <select
                  id="filter-bedrooms"
                  value={draft.minBedrooms}
                  onChange={(event) => update("minBedrooms", event.target.value)}
                  className="input-base"
                >
                  {BEDROOM_OPTIONS.map((item) => (
                    <option key={item.value} value={item.value}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </section>
            )}

          <section>
            <p className="label-base">امکانات</p>
            <div className="grid grid-cols-2 gap-2">
              {FEATURE_TOGGLES.map((item) => {
                const active = Boolean(draft[item.key]);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => update(item.key, !active as never)}
                    className={cn(
                      "flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-medium transition",
                      active
                        ? "border-brand bg-brand-soft text-brand"
                        : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
                    )}
                    aria-pressed={active}
                  >
                    {item.label}
                    <span
                      className={cn(
                        "flex h-4 w-4 items-center justify-center rounded border text-[10px] font-black",
                        active ? "border-brand bg-brand text-white" : "border-slate-300 bg-white text-transparent",
                      )}
                    >
                      ✓
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <section>
            <p className="label-base">اعتبار آگهی</p>
            <div className="space-y-2">
              <ToggleRow
                checked={draft.verified}
                onChange={(value) => update("verified", value)}
                label="فقط آگهی‌های تأییدشده"
                description="دارای نشان تأیید شماره، پروانه یا مدرک مالکیت"
              />
              <ToggleRow
                checked={draft.featured}
                onChange={(value) => update("featured", value)}
                label="فقط آگهی‌های ویژه"
                description="پیشنهادهای منتخب ایران ملک"
              />
            </div>
          </section>

          <section>
            <p className="label-base">فرصت سرمایه‌گذاری</p>
            <ToggleRow
              checked={draft.investment}
              onChange={(value) => update("investment", value)}
              label="فقط فرصت‌های سرمایه‌گذاری"
              description="آگهی‌های منتخب دارای قیمت مناسب یا پتانسیل رشد قیمت"
            />
            {draft.investment && (
              <div className="mt-2 grid grid-cols-2 gap-2">
                {INVESTMENT_TAG_OPTIONS.filter(
                  (item): item is { value: "price" | "growth"; label: string } => item.value !== "",
                ).map((item) => (
                  <FilterChoice
                    key={item.value}
                    active={draft.investment_tag === item.value}
                    onClick={() =>
                      update("investment_tag", draft.investment_tag === item.value ? "" : item.value)
                    }
                    label={item.label}
                  />
                ))}
              </div>
            )}
          </section>
        </div>

        <div className="border-t border-slate-100 bg-white px-5 py-4">
          <button type="button" onClick={apply} className="btn-primary w-full !py-3 text-[15px]">
            اعمال فیلترها و نمایش نتایج
          </button>
        </div>
      </aside>
    </div>
  );
}

function FilterChoice({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-xl border px-3 py-2.5 text-sm font-semibold transition",
        active
          ? "border-brand bg-brand-soft text-brand"
          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
      )}
    >
      {label}
    </button>
  );
}

function PriceInput({
  value,
  onChange,
  placeholder,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
}) {
  return (
    <div className="relative">
      <input
        type="text"
        inputMode="decimal"
        dir="ltr"
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/[^\d۰-۹.]/g, ""))}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="input-base bg-white pl-12 text-right"
      />
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-medium text-slate-400">
        میلیون
      </span>
    </div>
  );
}

function ToggleRow({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      aria-pressed={checked}
      className={cn(
        "flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-3 text-right transition",
        checked ? "border-brand/40 bg-brand-soft/60" : "border-slate-200 bg-white hover:border-slate-300",
      )}
    >
      <span>
        <span className="block text-sm font-semibold text-ink">{label}</span>
        <span className="mt-0.5 block text-[11px] text-slate-500">{description}</span>
      </span>
      <span
        className={cn(
          "relative h-6 w-11 shrink-0 rounded-full transition",
          checked ? "bg-brand" : "bg-slate-300",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
            checked ? "right-0.5" : "right-[22px]",
          )}
        />
      </span>
    </button>
  );
}
