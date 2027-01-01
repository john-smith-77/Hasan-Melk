"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Flag,
  Headset,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  Newspaper,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { Spinner } from "@/components/ui";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { href: "/admin", label: "خلاصه و وضعیت", icon: LayoutDashboard, exact: true },
  { href: "/admin/listings", label: "بررسی آگهی‌ها", icon: ListChecks, exact: false },
  { href: "/admin/agencies", label: "تأیید آژانس‌ها", icon: Building2, exact: false },
  { href: "/admin/reports", label: "گزارش‌های تخلف", icon: Flag, exact: false },
  { href: "/admin/consultations", label: "درخواست‌های مشاوره", icon: Headset, exact: false },
  { href: "/admin/support", label: "تیکت‌های پشتیبانی", icon: LifeBuoy, exact: false },
  { href: "/admin/blog", label: "مدیریت بلاگ", icon: Newspaper, exact: false },
];

function isActive(pathname: string, href: string, exact: boolean): boolean {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !user) {
      router.replace(`/login?next=${encodeURIComponent(pathname || "/admin")}`);
    }
  }, [loading, user, pathname, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 bg-[#faf9f6] px-4 text-center">
        <Spinner className="h-7 w-7 text-brand" />
        <p className="text-sm font-semibold text-slate-600">
          {loading ? "در حال بررسی دسترسی…" : "برای ورود به پنل مدیریت ابتدا وارد حساب شوید…"}
        </p>
      </div>
    );
  }

  if (!user.is_staff) {
    return (
      <div className="hero-pattern flex min-h-[70vh] items-center py-16">
        <div className="container-page">
          <div className="mx-auto max-w-md rounded-3xl border border-rose-100 bg-white p-8 text-center shadow-card">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <ShieldAlert className="h-8 w-8" />
            </span>
            <h1 className="mt-5 text-xl font-black text-ink">دسترسی محدود</h1>
            <p className="mt-3 text-sm leading-8 text-slate-600">
              این بخش مخصوص مدیران ایران ملک است و حساب کاربری شما دسترسی مدیریتی ندارد. اگر فکر می‌کنید اشتباهی رخ
              داده، با پشتیبانی تماس بگیرید.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Link href="/dashboard" className="btn-primary">
                پنل کاربری
              </Link>
              <Link href="/" className="btn-secondary">
                صفحه اصلی
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] bg-[#faf9f6]">
      <div className="border-b border-slate-200/70 bg-ink text-white">
        <div className="container-page flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/10 text-white ring-1 ring-white/15">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <div>
              <p className="text-[11px] font-semibold text-white/50">ایران ملک</p>
              <h1 className="mt-0.5 text-lg font-black sm:text-xl">پنل مدیریت و بررسی محتوا</h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-semibold text-white/70 sm:inline-flex">
              {user.full_name?.trim() || user.phone}
            </span>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/10"
            >
              <ArrowRight className="h-3.5 w-3.5" />
              پنل کاربری
            </Link>
          </div>
        </div>
      </div>

      <div className="container-page py-6 lg:py-8">
        <nav
          className="scrollbar-hide mb-5 flex gap-1.5 overflow-x-auto rounded-2xl border border-line bg-white p-2 shadow-[0_12px_34px_-28px_rgba(16,28,44,0.45)]"
          aria-label="ناوبری پنل مدیریت"
        >
          {ADMIN_NAV.map((item) => {
            const active = isActive(pathname, item.href, item.exact);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold transition",
                  active ? "bg-brand text-white shadow-sm" : "text-slate-600 hover:bg-slate-50 hover:text-ink",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        {children}
      </div>
    </div>
  );
}
