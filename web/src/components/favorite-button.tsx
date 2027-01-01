"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { apiFetch, extractErrorMessages } from "@/lib/api";
import type { Listing } from "@/lib/types";
import { cn } from "@/lib/utils";

interface FavoriteButtonProps {
  slug: string;
  initialFavorited?: boolean;
  initialCount?: number;
  variant?: "floating" | "inline";
  className?: string;
  onChange?: (favorited: boolean, count: number) => void;
}

export function FavoriteButton({
  slug,
  initialFavorited = false,
  initialCount = 0,
  variant = "floating",
  className,
  onChange,
}: FavoriteButtonProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [favorited, setFavorited] = useState(initialFavorited);
  const [count, setCount] = useState(initialCount);
  const [pending, setPending] = useState(false);
  const [checkedForUser, setCheckedForUser] = useState(false);

  useEffect(() => {
    setFavorited(initialFavorited);
    setCount(initialCount);
  }, [initialFavorited, initialCount, slug]);

  // Server rendering cannot know the visitor's session, so sync once the user is known.
  useEffect(() => {
    let cancelled = false;
    if (loading || !user || initialFavorited || checkedForUser) return;
    setCheckedForUser(true);
    apiFetch<{ count: number; results: Listing[] }>("/favorites/")
      .then((data) => {
        if (cancelled) return;
        const found = data.results.find((item) => item.slug === slug);
        if (found) {
          setFavorited(true);
          setCount(found.favorites_count);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [user, loading, slug, initialFavorited, checkedForUser]);

  useEffect(() => {
    if (!user) {
      setCheckedForUser(false);
      if (!initialFavorited) setFavorited(false);
    }
  }, [user, initialFavorited]);

  const toggle = async (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (pending) return;
    if (!user) {
      toast.info("برای ذخیره آگهی ابتدا وارد حساب کاربری شوید.");
      router.push(`/login?next=${encodeURIComponent(pathname || "/")}`);
      return;
    }
    setPending(true);
    try {
      const result = await apiFetch<{ is_favorited: boolean; favorites_count: number }>(
        `/listings/${encodeURIComponent(slug)}/favorite/`,
        { method: "POST" },
      );
      setFavorited(result.is_favorited);
      setCount(result.favorites_count);
      onChange?.(result.is_favorited, result.favorites_count);
      toast.success(result.is_favorited ? "آگهی به علاقه‌مندی‌ها اضافه شد." : "آگهی از علاقه‌مندی‌ها حذف شد.");
    } catch (error) {
      toast.error(extractErrorMessages(error)[0] || "خطا در ثبت علاقه‌مندی");
    } finally {
      setPending(false);
    }
  };

  if (variant === "inline") {
    return (
      <button
        type="button"
        onClick={toggle}
        disabled={pending}
        className={cn(
          "inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition disabled:opacity-60",
          favorited
            ? "border-rose-200 bg-rose-50 text-rose-600"
            : "border-slate-200 bg-white text-ink hover:border-slate-300 hover:bg-slate-50",
          className,
        )}
        aria-pressed={favorited}
      >
        <Heart className={cn("h-4 w-4", favorited && "fill-rose-500 text-rose-500")} />
        {favorited ? "ذخیره شده" : "ذخیره آگهی"}
        {count > 0 && <span className="text-xs font-normal opacity-70">({count.toLocaleString("fa-IR")})</span>}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={pending}
      aria-label={favorited ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
      aria-pressed={favorited}
      className={cn(
        "relative z-20 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-slate-500 shadow-md ring-1 ring-black/5 backdrop-blur transition hover:scale-105 hover:text-rose-500 disabled:opacity-60",
        favorited && "text-rose-500",
        className,
      )}
    >
      <Heart className={cn("h-[18px] w-[18px]", favorited && "fill-rose-500")} />
    </button>
  );
}
