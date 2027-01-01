import type { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";

import { cn } from "@/lib/utils";

export function Badge({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold leading-none",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function VerifiedBadge({
  level,
  label,
  className,
  compact = false,
}: {
  level?: string | null;
  label?: string | null;
  className?: string;
  compact?: boolean;
}) {
  if (!level || level === "none") return null;
  return (
    <span
      title={label || "آگهی تأییدشده"}
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-emerald-50 font-bold text-emerald-700 ring-1 ring-emerald-200/80",
        compact ? "px-2 py-1 text-[10px]" : "px-2.5 py-1 text-[11px]",
        className,
      )}
    >
      <ShieldCheck className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} />
      {compact ? "تأییدشده" : label || "آگهی تأییدشده"}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  action,
  align = "start",
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: string;
  action?: ReactNode;
  align?: "start" | "center";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "sm:flex-col sm:items-center sm:text-center",
        className,
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2 className="mt-3 text-2xl font-black tracking-tight text-ink sm:text-3xl">{title}</h2>
        {subtitle && <p className="mt-2.5 text-sm leading-7 text-slate-600 sm:text-[15px]">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 px-6 py-14 text-center",
        className,
      )}
    >
      {icon && (
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200">
          {icon}
        </div>
      )}
      <h3 className="text-base font-bold text-ink">{title}</h3>
      {description && <p className="mt-2 max-w-md text-sm leading-7 text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      role="status"
      aria-label="در حال بارگذاری"
      className={cn(
        "inline-block h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent",
        className,
      )}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-xl", className)} />;
}

export function StatTile({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  icon?: ReactNode;
  tone?: "default" | "brand" | "amber" | "emerald" | "sky";
}) {
  const tones: Record<string, string> = {
    default: "bg-slate-100 text-slate-600",
    brand: "bg-brand-soft text-brand",
    amber: "bg-amber-100 text-amber-700",
    emerald: "bg-emerald-100 text-emerald-700",
    sky: "bg-sky-100 text-sky-700",
  };
  return (
    <div className="rounded-2xl border border-line bg-white p-4 shadow-[0_10px_30px_-24px_rgba(16,28,44,0.4)] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
          <p className="mt-2 text-2xl font-black tracking-tight text-ink">{value}</p>
          {hint && <p className="mt-1.5 text-[11px] text-slate-400">{hint}</p>}
        </div>
        {icon && (
          <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", tones[tone])}>
            {icon}
          </span>
        )}
      </div>
    </div>
  );
}
