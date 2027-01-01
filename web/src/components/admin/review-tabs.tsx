"use client";

import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface ReviewTabItem<T extends string> {
  value: T;
  label: string;
  count?: number;
  tone?: "default" | "amber" | "rose" | "emerald" | "sky";
}

export function ReviewTabs<T extends string>({
  tabs,
  value,
  onChange,
  ariaLabel,
}: {
  tabs: ReviewTabItem<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      className="rounded-2xl border border-line bg-white p-2.5 shadow-[0_12px_34px_-28px_rgba(16,28,44,0.45)]"
      role="tablist"
      aria-label={ariaLabel}
    >
      <div className="scrollbar-hide flex gap-1.5 overflow-x-auto rounded-xl bg-slate-50 p-1">
        {tabs.map((tab) => {
          const active = tab.value === value;
          const hasCount = typeof tab.count === "number";
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange(tab.value)}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-bold transition",
                active ? "bg-white text-brand shadow-sm ring-1 ring-slate-200/70" : "text-slate-500 hover:text-ink",
              )}
            >
              {tab.label}
              {hasCount && (
                <span
                  className={cn(
                    "inline-flex min-w-6 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none",
                    active
                      ? tab.count && tab.tone === "amber"
                        ? "bg-amber-100 text-amber-800"
                        : tab.count && tab.tone === "rose"
                          ? "bg-rose-100 text-rose-700"
                          : tab.count && tab.tone === "emerald"
                            ? "bg-emerald-100 text-emerald-700"
                            : tab.count && tab.tone === "sky"
                              ? "bg-sky-100 text-sky-700"
                              : "bg-brand-soft text-brand"
                      : "bg-slate-200/70 text-slate-500",
                  )}
                >
                  {formatNumber(tab.count)}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
