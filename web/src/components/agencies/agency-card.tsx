import Link from "next/link";
import { ArrowLeft, BadgeCheck, Building2, MapPin, Phone } from "lucide-react";

import { Badge } from "@/components/ui";
import { formatNumber, truncate } from "@/lib/format";
import type { AgencyPublic } from "@/lib/types";

export function AgencyLogo({
  agency,
  size = "md",
}: {
  agency: Pick<AgencyPublic, "name" | "logo_url">;
  size?: "sm" | "md" | "lg";
}) {
  const sizeClass =
    size === "lg" ? "h-20 w-20 rounded-3xl text-3xl" : size === "sm" ? "h-11 w-11 rounded-xl text-base" : "h-14 w-14 rounded-2xl text-xl";
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-ink to-slate-700 font-black text-white ${sizeClass}`}
    >
      {agency.logo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={agency.logo_url} alt={agency.name} className="h-full w-full object-cover" loading="lazy" />
      ) : (
        agency.name.charAt(0) || <Building2 className="h-6 w-6" />
      )}
    </span>
  );
}

export function AgencyCard({ agency }: { agency: AgencyPublic }) {
  return (
    <article className="flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-28px_rgba(16,28,44,0.45)] transition duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-card">
      <div className="flex items-start gap-4">
        <AgencyLogo agency={agency} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-base font-black text-ink">
              <Link href={`/agencies/${encodeURIComponent(agency.slug)}`} className="transition hover:text-brand">
                {agency.name}
              </Link>
            </h3>
            {agency.is_verified && (
              <Badge className="bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80">
                <BadgeCheck className="h-3.5 w-3.5" />
                دارای پروانه
              </Badge>
            )}
          </div>
          <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-500">
            <MapPin className="h-3.5 w-3.5 text-brand" />
            {agency.city_name}
          </p>
          <p className="mt-2.5 line-clamp-2 min-h-[2.9rem] text-xs leading-6 text-slate-600">
            {agency.bio ? truncate(agency.bio, 110) : "مشاور املاک فعال در ایران ملک"}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-center">
        <div>
          <p className="text-lg font-black text-ink">{formatNumber(agency.active_listings_count)}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">آگهی فعال</p>
        </div>
        <div className="border-r border-slate-200">
          <p className="text-xs font-bold leading-7 text-emerald-700">
            {agency.is_verified ? "پروانه تأییدشده" : "در حال بررسی"}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">وضعیت اعتبار</p>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <a href={`tel:${agency.phone}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-brand" dir="ltr">
          <Phone className="h-3.5 w-3.5" />
          {agency.phone}
        </a>
        <Link
          href={`/agencies/${encodeURIComponent(agency.slug)}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
        >
          مشاهده آگهی‌ها
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
