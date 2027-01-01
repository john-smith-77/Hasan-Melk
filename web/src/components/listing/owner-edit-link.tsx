"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Settings2 } from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { apiFetch } from "@/lib/api";
import type { ListingDetail } from "@/lib/types";

/** Owners/managers of a listing see a shortcut to its management page once their session is known. */
export function OwnerEditLink({ slug }: { slug: string }) {
  const { user, loading } = useAuth();
  const [canManage, setCanManage] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (loading || !user) {
      setCanManage(false);
      return;
    }
    apiFetch<ListingDetail>(`/listings/${encodeURIComponent(slug)}/`)
      .then((data) => {
        if (!cancelled) setCanManage(Boolean(data.can_manage));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [slug, user, loading]);

  if (!canManage) return null;

  return (
    <Link
      href={`/dashboard/listings/${encodeURIComponent(slug)}/edit`}
      className="inline-flex items-center gap-2 rounded-xl border border-ink/15 bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
    >
      <Settings2 className="h-4 w-4" />
      مدیریت آگهی
    </Link>
  );
}
