"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bookmark,
  Building2,
  Heart,
  Inbox,
  LayoutDashboard,
  ListChecks,
  PlusCircle,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { Spinner } from "@/components/ui";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/dashboard", label: "خلاصه فعالیت", icon: LayoutDashboard },
  { href: "/dashboard/listings", label: "آگهی‌های من", icon: ListChecks },
  { href: "/dashboard/listings/new", label: "ثبت آگهی جدید", icon: PlusCircle },
  { href: "/dashboard/leads", label: "درخواست‌ها", icon: Inbox },
  { href: "/dashboard/favorites", label: "علاقه‌مندی‌ها", icon: Heart },
  { href: "/dashboard/saved-searches", label: "جستجوهای ذخیره‌شده", icon: Bookmark },
  { href: "/dashboard/agency", label: "آژانس من", icon: Building2 },
  { href: "/dashboard/profile", label: "اطلاعات حساب", icon: UserRound },
];

function isNavActive(pathname: string, href: string): boolean {
  if (href === "/dashboard") return pathname === "/dashboard";
  if (href === "/dashboard/listings") {
    return pathname === "/dashboard/listings" || /^\/dashboard\/listings\/[^/]+\/edit/.test(pathname);
  }
  if (href === "/dashboard/listings/new") return pathname === "/dashboard/listings/new";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      const next = pathname && pathname !== "/login" ? pathname : "/dashboard";
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    }
  }, [loading, user, pathname, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 bg-[#faf9f6] px-4 text-center">
        <Spinner className="h-7 w-7 text-brand" />
        <p className="text-sm font-semibold text-slate-600">
          {loading ? "در حال بررسی حساب کاربری…" : "برای مشاهده پنل کاربری وارد حساب خود می‌شوید…"}
        </p>
      </div>
    );
  }

  const displayName = user.full_name?.trim() || "کاربر ایران ملک";

  return (
    <div className="min-h-[70vh] bg-[#faf9f6]">
      <div className="border-b border-slate-200/70 bg-white">
        <div className="container-page flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ink text-lg font-black text-white">
              {displayName.charAt(0)}
            </span>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">پنل کاربری ایران ملک</p>
              <h1 className="mt-0.5 text-lg font-black text-ink sm:text-xl">{displayName} عزیز، خوش آمدید</h1>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/dashboard/listings/new" className="btn-primary !py-2.5">
              <PlusCircle className="h-4 w-4" />
              ثبت آگهی جدید
            </Link>
            {user.is_staff && (
              <Link href="/admin" className="btn-dark !py-2.5">
                <ShieldCheck className="h-4 w-4" />
                پنل مدیریت
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="container-page grid items-start gap-6 py-6 lg:grid-cols-[248px_minmax(0,1fr)] lg:py-8">
        <aside className="hidden lg:sticky lg:top-[94px] lg:block">
          <nav className="rounded-2xl border border-line bg-white p-2.5 shadow-[0_14px_36px_-30px_rgba(16,28,44,0.4)]" aria-label="ناوبری پنل کاربری">
            <ul className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const active = isNavActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition",
                        active ? "bg-brand-soft text-brand" : "text-slate-600 hover:bg-slate-50 hover:text-ink",
                      )}
                    >
                      <Icon className={cn("h-[18px] w-[18px]", active ? "text-brand" : "text-slate-400")} />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
            {user.is_staff && (
              <div className="mt-2 border-t border-slate-100 pt-2">
                <Link
                  href="/admin"
                  className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-ink"
                >
                  <ShieldCheck className="h-[18px] w-[18px] text-slate-400" />
                  پنل مدیریت
                </Link>
              </div>
            )}
          </nav>
        </aside>

        <div className="min-w-0">
          <div className="scrollbar-hide -mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:hidden">
            {NAV_ITEMS.map((item) => {
              const active = isNavActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition",
                    active
                      ? "border-brand bg-brand text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
