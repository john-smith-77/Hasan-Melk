import type { ReactNode } from "react";

import { formatNumber } from "@/lib/format";
import type { StatisticsPriceBand, StatisticsTrendPoint } from "@/lib/types";
import { cn } from "@/lib/utils";

export function formatMonthFa(month: string): string {
  const date = new Date(`${month}-01T00:00:00`);
  if (Number.isNaN(date.getTime())) return month;
  try {
    return new Intl.DateTimeFormat("fa-IR", { month: "short", year: "2-digit" }).format(date);
  } catch {
    return month;
  }
}

export function formatPricePerSqm(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `${formatNumber(value)} تومان / متر`;
}

export function TrendChart({ points }: { points: StatisticsTrendPoint[] }) {
  const max = Math.max(1, ...points.map((item) => item.count));
  const hasData = points.some((item) => item.count > 0);

  return (
    <div>
      <div className="flex items-center justify-end gap-3 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-brand" />
          خرید و فروش
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" />
          رهن و اجاره
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-violet-500" />
          رهن کامل
        </span>
      </div>
      <div className="mt-4 flex h-56 items-end gap-1.5 rounded-2xl border border-slate-100 bg-slate-50/60 px-2 pb-2 pt-8 sm:gap-2 sm:px-4">
        {points.map((point) => {
          const totalHeight = (point.count / max) * 100;
          return (
            <div
              key={point.month}
              className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"
              title={`${formatMonthFa(point.month)}: ${formatNumber(point.count)} آگهی`}
            >
              <div className="relative flex w-full flex-1 items-end justify-center">
                <span
                  className={cn(
                    "absolute -top-5 whitespace-nowrap rounded-md bg-ink px-1.5 py-0.5 text-[9px] font-bold text-white opacity-0 shadow-sm transition group-hover:opacity-100",
                    point.count === 0 && "hidden",
                  )}
                >
                  {formatNumber(point.count)}
                </span>
                <div
                  className="flex w-full max-w-10 flex-col-reverse overflow-hidden rounded-t-lg bg-slate-200/70 transition group-hover:ring-2 group-hover:ring-brand/20"
                  style={{ height: `${Math.max(totalHeight, point.count > 0 ? 4 : 0)}%` }}
                  aria-label={`${formatMonthFa(point.month)}: ${formatNumber(point.count)} آگهی`}
                >
                  {point.sale > 0 && (
                    <span className="bg-brand" style={{ flexGrow: point.sale }} />
                  )}
                  {point.rent > 0 && (
                    <span className="bg-sky-500" style={{ flexGrow: point.rent }} />
                  )}
                  {point.full_mortgage > 0 && (
                    <span className="bg-violet-500" style={{ flexGrow: point.full_mortgage }} />
                  )}
                </div>
              </div>
              <span className="w-full truncate text-center text-[9px] font-medium text-slate-500 sm:text-[10px]">
                {formatMonthFa(point.month)}
              </span>
            </div>
          );
        })}
      </div>
      {!hasData && (
        <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-center text-xs text-slate-500">
          در ۱۲ ماه گذشته آگهی منتشرشده‌ای با این فیلترها ثبت نشده است.
        </p>
      )}
    </div>
  );
}

const BAR_TONES: Record<string, string> = {
  brand: "bg-brand",
  sky: "bg-sky-500",
  violet: "bg-violet-500",
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  rose: "bg-rose-500",
  slate: "bg-slate-500",
  teal: "bg-teal-500",
};

export function BarRow({
  label,
  count,
  share,
  tone = "brand",
  meta,
  leading,
}: {
  label: ReactNode;
  count: number;
  share: number;
  tone?: keyof typeof BAR_TONES;
  meta?: ReactNode;
  leading?: ReactNode;
}) {
  const width = Math.max(0, Math.min(100, share));
  return (
    <div>
      <div className="flex items-center justify-between gap-3 text-xs">
        <span className="flex min-w-0 items-center gap-2 font-bold text-ink">
          {leading}
          <span className="truncate">{label}</span>
        </span>
        <span className="shrink-0 font-black text-ink">
          {formatNumber(count)}
          <span className="mr-1 text-[10px] font-medium text-slate-400">
            ({formatNumber(share)}٪)
          </span>
        </span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className={cn("h-full rounded-full transition-all", BAR_TONES[tone] || BAR_TONES.brand)}
          style={{ width: `${width}%` }}
        />
      </div>
      {meta && <p className="mt-1.5 text-[11px] leading-5 text-slate-500">{meta}</p>}
    </div>
  );
}

export function PriceBandList({
  bands,
  total,
  tone = "brand",
  emptyText,
}: {
  bands: StatisticsPriceBand[];
  total: number;
  tone?: keyof typeof BAR_TONES;
  emptyText: string;
}) {
  if (total === 0) {
    return (
      <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-8 text-center text-xs text-slate-500">
        {emptyText}
      </p>
    );
  }
  return (
    <div className="space-y-4">
      {bands.map((band) => (
        <BarRow
          key={band.key}
          label={band.label}
          count={band.count}
          share={band.share}
          tone={tone}
        />
      ))}
    </div>
  );
}
