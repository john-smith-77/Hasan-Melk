import Link from "next/link";

import { cn } from "@/lib/utils";

export function Logo({
  variant = "dark",
  compact = false,
  className,
}: {
  variant?: "dark" | "light";
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      href="/"
      aria-label="ایران ملک - صفحه اصلی"
      className={cn("inline-flex shrink-0 items-center gap-2.5", className)}
    >
      <span className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-2xl bg-brand text-white shadow-[0_8px_20px_-8px_rgba(225,29,46,0.8)]">
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" aria-hidden="true">
          <path
            d="M3.5 10.6 12 3.5l8.5 7.1"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M5.8 9.4v9.4a1.4 1.4 0 0 0 1.4 1.4h9.6a1.4 1.4 0 0 0 1.4-1.4V9.4"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M10 20.2v-4.6h4v4.6" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" />
          <circle cx="8.8" cy="12.4" r="0.95" fill="currentColor" />
          <circle cx="15.2" cy="12.4" r="0.95" fill="currentColor" />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={cn(
              "text-xl font-black tracking-tight",
              variant === "light" ? "text-white" : "text-ink",
            )}
          >
            ایران <span className="text-brand">ملک</span>
          </span>
          <span
            className={cn(
              "mt-1 text-[10px] font-medium",
              variant === "light" ? "text-white/60" : "text-slate-500",
            )}
          >
            همراه هوشمند خانه در سراسر ایران
          </span>
        </span>
      )}
    </Link>
  );
}
