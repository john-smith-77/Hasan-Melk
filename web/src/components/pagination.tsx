import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { buildQuery, cn } from "@/lib/utils";

function pageNumbers(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set<number>([1, total, current, current - 1, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((p) => pages.add(p));
  if (current >= total - 2) [total - 1, total - 2, total - 3].forEach((p) => pages.add(p));
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const result: (number | "…")[] = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) result.push("…");
    result.push(page);
  });
  return result;
}

export function PaginationLinks({
  page,
  totalPages,
  basePath,
  params,
  className,
}: {
  page: number;
  totalPages: number;
  basePath: string;
  params?: Record<string, string | number | null | undefined>;
  className?: string;
}) {
  if (totalPages <= 1) return null;
  const hrefFor = (p: number) => {
    const query = buildQuery({ ...(params || {}), page: p > 1 ? p : null });
    return query ? `${basePath}?${query}` : basePath;
  };
  return (
    <nav className={cn("flex flex-wrap items-center justify-center gap-1.5", className)} aria-label="صفحه‌بندی">
      <Link
        href={hrefFor(Math.max(1, page - 1))}
        aria-disabled={page <= 1}
        className={cn("btn-secondary !px-3 !py-2", page <= 1 && "pointer-events-none opacity-40")}
      >
        <ChevronRight className="h-4 w-4" />
        قبلی
      </Link>
      {pageNumbers(page, totalPages).map((item, index) =>
        item === "…" ? (
          <span key={`dots-${index}`} className="px-1.5 text-slate-400">
            …
          </span>
        ) : (
          <Link
            key={item}
            href={hrefFor(item)}
            aria-current={item === page ? "page" : undefined}
            className={cn(
              "inline-flex h-10 min-w-10 items-center justify-center rounded-xl px-3 text-sm font-bold transition",
              item === page
                ? "bg-brand text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
            )}
          >
            {item.toLocaleString("fa-IR")}
          </Link>
        ),
      )}
      <Link
        href={hrefFor(Math.min(totalPages, page + 1))}
        aria-disabled={page >= totalPages}
        className={cn("btn-secondary !px-3 !py-2", page >= totalPages && "pointer-events-none opacity-40")}
      >
        بعدی
        <ChevronLeft className="h-4 w-4" />
      </Link>
    </nav>
  );
}

export function PaginationBar({
  page,
  totalPages,
  onChange,
  className,
}: {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  className?: string;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav className={cn("flex flex-wrap items-center justify-center gap-1.5", className)} aria-label="صفحه‌بندی">
      <button
        type="button"
        onClick={() => onChange(Math.max(1, page - 1))}
        disabled={page <= 1}
        className="btn-secondary !px-3 !py-2"
      >
        <ChevronRight className="h-4 w-4" />
        قبلی
      </button>
      {pageNumbers(page, totalPages).map((item, index) =>
        item === "…" ? (
          <span key={`dots-${index}`} className="px-1.5 text-slate-400">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            onClick={() => onChange(item)}
            aria-current={item === page ? "page" : undefined}
            className={cn(
              "inline-flex h-10 min-w-10 items-center justify-center rounded-xl px-3 text-sm font-bold transition",
              item === page
                ? "bg-brand text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
            )}
          >
            {item.toLocaleString("fa-IR")}
          </button>
        ),
      )}
      <button
        type="button"
        onClick={() => onChange(Math.min(totalPages, page + 1))}
        disabled={page >= totalPages}
        className="btn-secondary !px-3 !py-2"
      >
        بعدی
        <ChevronLeft className="h-4 w-4" />
      </button>
    </nav>
  );
}
