import Link from "next/link";
import { ArrowLeft, BadgeCheck, Building2, Clock, MapPin, Phone } from "lucide-react";

import { AgencyLogo } from "@/components/agencies/agency-card";
import { Badge } from "@/components/ui";
import { formatNumber } from "@/lib/format";
import type { BranchPublic } from "@/lib/types";

export function BranchCard({ branch }: { branch: BranchPublic }) {
  const visibleServices = branch.services.slice(0, 3);
  const remainingServices = branch.services.length - visibleServices.length;

  return (
    <article className="flex h-full flex-col rounded-2xl border border-line bg-white p-5 shadow-[0_14px_36px_-28px_rgba(16,28,44,0.45)] transition duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-card">
      <div className="flex items-start gap-4">
        <AgencyLogo agency={branch} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-black leading-7 text-ink">
              <Link
                href={`/branches/${encodeURIComponent(branch.slug)}`}
                className="transition hover:text-brand"
              >
                {branch.name}
              </Link>
            </h3>
            <Badge className="bg-brand-soft text-brand ring-1 ring-rose-200/80">
              <BadgeCheck className="h-3.5 w-3.5" />
              شعبه رسمی
            </Badge>
          </div>
          <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-6 text-slate-500">
            <MapPin className="mt-1 h-3.5 w-3.5 shrink-0 text-brand" />
            <span className="line-clamp-2">{branch.address || branch.city_name}</span>
          </p>
        </div>
      </div>

      <p className="mt-3 line-clamp-2 min-h-[2.9rem] text-xs leading-6 text-slate-600">
        {branch.bio || "شعبه رسمی ایران ملک برای خرید، فروش، رهن و اجاره ملک در سراسر ایران."}
      </p>

      {branch.working_hours && (
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-500">
          <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          {branch.working_hours}
        </p>
      )}

      {branch.services.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {visibleServices.map((service) => (
            <span
              key={service}
              className="rounded-lg bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-600"
            >
              {service}
            </span>
          ))}
          {remainingServices > 0 && (
            <span className="rounded-lg bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-500">
              +{formatNumber(remainingServices)}
            </span>
          )}
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-center">
        <div>
          <p className="text-lg font-black text-ink">
            {formatNumber(branch.active_listings_count)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">آگهی مستقیم فعال</p>
        </div>
        <div className="border-r border-slate-200">
          <p className="flex items-center justify-center gap-1 text-xs font-bold leading-7 text-emerald-700">
            <Building2 className="h-3.5 w-3.5" />
            مراجعه حضوری
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">دفتر رسمی ایران ملک</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
        <a
          href={`tel:${branch.phone}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-brand"
          dir="ltr"
        >
          <Phone className="h-3.5 w-3.5" />
          {branch.phone}
        </a>
        <Link
          href={`/branches/${encodeURIComponent(branch.slug)}`}
          className="inline-flex items-center gap-1 text-xs font-bold text-brand hover:underline"
        >
          مشاهده شعبه و آگهی‌ها
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
