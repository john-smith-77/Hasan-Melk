import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type QueryValue = string | number | boolean | null | undefined;

/** Build a query string from a params object, dropping empty values. */
export function buildQuery(params: Record<string, QueryValue | QueryValue[]>): string {
  const search = new URLSearchParams();
  for (const [key, raw] of Object.entries(params)) {
    if (raw === null || raw === undefined || raw === "" || raw === false) continue;
    if (Array.isArray(raw)) {
      for (const item of raw) {
        if (item !== null && item !== undefined && item !== "") search.append(key, String(item));
      }
    } else {
      search.set(key, String(raw));
    }
  }
  return search.toString();
}

/** Only allow internal, single-slash paths for post-login redirects. */
export function safeNextPath(next: string | null | undefined, fallback = "/dashboard"): string {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return fallback;
  return next;
}

export function readNumber(value: string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
