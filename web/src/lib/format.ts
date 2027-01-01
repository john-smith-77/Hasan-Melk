const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

export function toPersianDigits(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return "";
  return String(value).replace(/\d/g, (digit) => FA_DIGITS[Number(digit)]);
}

export function toEnglishDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
}

export function parseNumberInput(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const normalized = toEnglishDigits(String(value)).replace(/[,٬\s]/g, "");
  if (!normalized) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "—";
  return toPersianDigits(new Intl.NumberFormat("en-US").format(Math.round(value)));
}

/** Compact Toman formatting: ۲۲٫۴ میلیارد تومان / ۵۵۰ میلیون تومان */
export function formatToman(value: number | null | undefined, options: { withUnit?: boolean } = {}): string {
  if (value === null || value === undefined) return "—";
  const withUnit = options.withUnit !== false;
  const unit = withUnit ? " تومان" : "";
  if (value >= 1_000_000_000_000) {
    return `${formatDecimal(value / 1_000_000_000_000)} همت${unit}`;
  }
  if (value >= 1_000_000_000) {
    return `${formatDecimal(value / 1_000_000_000)} میلیارد${unit}`;
  }
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    return `${formatDecimal(millions, millions >= 100 ? 0 : 1)} میلیون${unit}`;
  }
  return `${formatNumber(value)}${unit}`;
}

export function formatTomanFull(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `${formatNumber(value)} تومان`;
}

function formatDecimal(value: number, maxFractionDigits = 2): string {
  const rounded = Number(value.toFixed(maxFractionDigits));
  const formatted = new Intl.NumberFormat("en-US", { maximumFractionDigits: maxFractionDigits }).format(rounded);
  return toPersianDigits(formatted.replace(".", "٫"));
}

export function formatArea(area: number | null | undefined): string {
  return area ? `${formatNumber(area)} متر` : "—";
}

export function formatDateFa(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", { year: "numeric", month: "long", day: "numeric" }).format(date);
  } catch {
    return "—";
  }
}

export function formatDateTimeFa(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return "—";
  }
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  if (Number.isNaN(diffMs)) return "—";
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "لحظه‌ای پیش";
  if (minutes < 60) return `${toPersianDigits(minutes)} دقیقه پیش`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${toPersianDigits(hours)} ساعت پیش`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${toPersianDigits(days)} روز پیش`;
  return formatDateFa(iso);
}

export function formatMillionLabel(million: number | null | undefined): string {
  if (million === null || million === undefined || Number.isNaN(million)) return "";
  return formatToman(million * 1_000_000);
}

export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return "—";
  return `${phone.slice(0, 4)}***${phone.slice(-2)}`;
}

export function initials(name: string | null | undefined): string {
  const cleaned = (name || "").trim();
  if (!cleaned) return "ت";
  const parts = cleaned.split(/\s+/);
  return parts
    .slice(0, 2)
    .map((part) => part[0])
    .join("");
}

export function truncate(text: string, length: number): string {
  if (text.length <= length) return text;
  return `${text.slice(0, length).trimEnd()}…`;
}
