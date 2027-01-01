"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Heart, RefreshCw, Search, TriangleAlert } from "lucide-react";

import { ListingCard } from "@/components/listing-card";
import { EmptyState, Skeleton } from "@/components/ui";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import type { Listing } from "@/lib/types";

export default function DashboardFavoritesPage() {
  const [items, setItems] = useState<Listing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ count: number; results: Listing[] }>("/favorites/");
      setItems(data.results);
    } catch (err) {
      setError(extractErrorMessages(err)[0] || "دریافت علاقه‌مندی‌ها ممکن نشد.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, reloadKey]);

  const handleFavoriteChange = (slug: string, favorited: boolean) => {
    if (!favorited) {
      setItems((prev) => prev.filter((item) => item.slug !== slug));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-ink">آگهی‌های مورد علاقه</h2>
          <p className="mt-1.5 text-sm text-slate-500">
            آگهی‌هایی که با زدن قلب ذخیره کرده‌اید اینجا نمایش داده می‌شوند. آگهی‌های منقضی یا بسته‌شده به‌صورت
            خودکار از این فهرست حذف می‌شوند.
          </p>
        </div>
        {!loading && !error && items.length > 0 && (
          <span className="rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-slate-600 ring-1 ring-slate-200">
            {formatNumber(items.length)} آگهی ذخیره‌شده
          </span>
        )}
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-2xl border border-line bg-white">
              <Skeleton className="aspect-[16/11] w-full rounded-none" />
              <div className="space-y-3 p-4">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-8 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <EmptyState
          icon={<TriangleAlert className="h-6 w-6" />}
          title="دریافت علاقه‌مندی‌ها ممکن نشد"
          description={error}
          action={
            <button type="button" onClick={() => setReloadKey((value) => value + 1)} className="btn-primary">
              <RefreshCw className="h-4 w-4" />
              تلاش دوباره
            </button>
          }
        />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Heart className="h-6 w-6" />}
          title="هنوز آگهی‌ای را ذخیره نکرده‌اید"
          description="در صفحه جستجو یا صفحه هر آگهی، روی آیکون قلب بزنید تا آگهی مورد علاقه‌تان در این بخش ذخیره شود و راحت‌تر پیدا شود."
          action={
            <Link href="/search" className="btn-primary">
              <Search className="h-4 w-4" />
              جستجوی آگهی‌ها
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              onFavoriteChange={handleFavoriteChange}
            />
          ))}
        </div>
      )}
    </div>
  );
}
