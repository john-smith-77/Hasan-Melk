"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  ShieldCheck,
  User as UserIcon,
  X,
} from "lucide-react";

import { useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; exact: boolean };

const SEARCH_NAV_ITEM: NavItem = { href: "/search", label: "جستجوی ملک", exact: false };

const PRIMARY_NAV_ITEMS: NavItem[] = [
  { href: "/investment", label: "سرمایه‌گذاری", exact: false },
  { href: "/statistics", label: "آمار بازار", exact: false },
  { href: "/blog", label: "بلاگ", exact: false },
  { href: "/consultation", label: "مشاوره", exact: false },
];

const MORE_NAV_ITEMS: NavItem[] = [
  { href: "/branches", label: "شعب حضوری", exact: false },
  { href: "/agencies", label: "آژانس‌های املاک", exact: false },
  { href: "/about", label: "درباره ما", exact: false },
];

const MOBILE_NAV_ITEMS: NavItem[] = [SEARCH_NAV_ITEM, ...PRIMARY_NAV_ITEMS, ...MORE_NAV_ITEMS];

function isActive(pathname: string, href: string, exact: boolean) {
  if (exact) return pathname === href;
  if (href === "/search") return pathname === "/search" || pathname.startsWith("/listing/");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function SiteHeader() {
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
    setMoreMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreMenuOpen) return;
    const onClick = (event: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(event.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMoreMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [moreMenuOpen]);

  useEffect(() => {
    if (!userMenuOpen) return;
    const onClick = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setUserMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [userMenuOpen]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const displayName = user?.full_name?.trim() || (user ? "کاربر ایران ملک" : "");
  const avatarLetter = displayName ? displayName.charAt(0) : "ت";
  const moreActive = MORE_NAV_ITEMS.some((item) => isActive(pathname, item.href, item.exact));
  const searchActive = isActive(pathname, SEARCH_NAV_ITEM.href, SEARCH_NAV_ITEM.exact);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/92 backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-3 lg:h-[74px]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn-ghost -mr-2 px-2 lg:hidden"
            aria-label="باز کردن منو"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((value) => !value)}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <Logo />
        </div>

        <nav className="hidden items-center gap-0.5 lg:flex xl:gap-1" aria-label="ناوبری اصلی">
          {PRIMARY_NAV_ITEMS.map((item) => {
            const active = isActive(pathname, item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative inline-flex items-center whitespace-nowrap rounded-lg px-2 py-2 text-[13px] font-semibold transition lg:px-2.5 xl:px-3.5 xl:text-sm",
                  active ? "text-brand" : "text-slate-600 hover:bg-slate-50 hover:text-ink",
                )}
              >
                {item.label}
                {active && (
                  <span className="absolute inset-x-2.5 -bottom-[21px] h-0.5 rounded-full bg-brand xl:inset-x-3.5 lg:-bottom-[25px]" />
                )}
              </Link>
            );
          })}

          <div className="relative" ref={moreMenuRef}>
            <button
              type="button"
              onClick={() => {
                setMoreMenuOpen((value) => !value);
                setUserMenuOpen(false);
              }}
              aria-expanded={moreMenuOpen}
              aria-haspopup="menu"
              className={cn(
                "relative inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-2 text-[13px] font-semibold transition lg:px-2.5 xl:px-3.5 xl:text-sm",
                moreActive || moreMenuOpen
                  ? "text-brand"
                  : "text-slate-600 hover:bg-slate-50 hover:text-ink",
              )}
            >
              بیشتر
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 shrink-0 transition",
                  moreMenuOpen ? "rotate-180 text-brand" : "text-slate-400",
                )}
              />
              {moreActive && (
                <span className="absolute inset-x-2.5 -bottom-[21px] h-0.5 rounded-full bg-brand xl:inset-x-3.5 lg:-bottom-[25px]" />
              )}
            </button>

            {moreMenuOpen && (
              <div
                role="menu"
                aria-label="بیشتر"
                className="absolute left-0 top-[calc(100%+10px)] z-50 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white p-1.5 shadow-float"
              >
                {MORE_NAV_ITEMS.map((item) => {
                  const active = isActive(pathname, item.href, item.exact);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      role="menuitem"
                      onClick={() => setMoreMenuOpen(false)}
                      className={cn(
                        "flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition",
                        active
                          ? "bg-brand-soft text-brand"
                          : "text-slate-700 hover:bg-slate-50 hover:text-ink",
                      )}
                    >
                      {item.label}
                      {active && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/search"
            className="hidden h-10 w-10 items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 hover:text-ink sm:inline-flex lg:hidden"
            aria-label="جستجوی ملک"
          >
            <Search className="h-[18px] w-[18px]" />
          </Link>

          <Link
            href={SEARCH_NAV_ITEM.href}
            aria-current={searchActive ? "page" : undefined}
            className={cn(
              "hidden items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2.5 text-sm font-bold transition lg:inline-flex",
              searchActive
                ? "border-brand bg-brand text-white shadow-[0_10px_24px_-14px_rgba(225,29,72,0.8)]"
                : "border-brand/25 bg-brand-soft text-brand hover:border-brand/45 hover:bg-brand/10",
            )}
          >
            <Search className="h-4 w-4" />
            جستجوی ملک
          </Link>

          <Link
            href="/dashboard/listings/new"
            className="btn-primary hidden whitespace-nowrap !px-4 !py-2.5 lg:inline-flex"
          >
            <Plus className="h-4 w-4" />
            ثبت آگهی
          </Link>

          {loading ? (
            <div className="skeleton h-9 w-20 rounded-xl sm:h-10 sm:w-28" />
          ) : user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen((value) => !value);
                  setMoreMenuOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 pr-1.5 pl-2.5 text-sm font-semibold text-ink transition hover:border-slate-300 hover:bg-slate-50"
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-sm font-bold text-white">
                  {avatarLetter}
                </span>
                <span className="hidden max-w-[110px] truncate sm:block">{displayName}</span>
                <ChevronDown className={cn("h-4 w-4 text-slate-400 transition", userMenuOpen && "rotate-180")} />
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  className="absolute left-0 top-[calc(100%+10px)] z-50 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2 shadow-float"
                >
                  <div className="border-b border-slate-100 px-3 py-2.5">
                    <p className="truncate text-sm font-bold text-ink">{displayName}</p>
                    <p className="mt-0.5 text-xs text-slate-500" dir="ltr">
                      {user.phone}
                    </p>
                  </div>
                  <div className="py-1.5">
                    <MenuLink href="/dashboard" icon={<LayoutDashboard className="h-4 w-4" />}>
                      پنل کاربری
                    </MenuLink>
                    <MenuLink href="/dashboard/listings/new" icon={<Plus className="h-4 w-4" />}>
                      ثبت آگهی جدید
                    </MenuLink>
                    <MenuLink href="/dashboard/favorites" icon={<Heart className="h-4 w-4" />}>
                      علاقه‌مندی‌ها
                    </MenuLink>
                    {user.is_staff && (
                      <MenuLink href="/admin" icon={<ShieldCheck className="h-4 w-4" />}>
                        پنل مدیریت
                      </MenuLink>
                    )}
                  </div>
                  <div className="border-t border-slate-100 pt-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        void logout();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-right text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                      role="menuitem"
                    >
                      <LogOut className="h-4 w-4" />
                      خروج از حساب
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              href={`/login?next=${encodeURIComponent(pathname === "/login" ? "/dashboard" : pathname)}`}
              className="btn-secondary whitespace-nowrap !px-3 !py-2 !text-xs sm:!px-4 sm:!py-2.5 sm:!text-sm"
            >
              <UserIcon className="h-4 w-4" />
              <span className="sm:hidden">ورود</span>
              <span className="hidden sm:inline">ورود | ثبت‌نام</span>
            </Link>
          )}
        </div>
      </div>

      {/* Mobile navigation */}
      {mobileOpen && (
        <div className="fixed inset-0 top-16 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink/35 backdrop-blur-[2px]"
            aria-label="بستن منو"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-x-0 top-0 max-h-[calc(100vh-4rem)] overflow-y-auto rounded-b-3xl border-b border-slate-200 bg-white px-4 pb-6 pt-3 shadow-float">
            <nav className="flex flex-col gap-1" aria-label="ناوبری موبایل">
              {MOBILE_NAV_ITEMS.map((item) => {
                const active = isActive(pathname, item.href, item.exact);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition",
                      active ? "bg-brand-soft text-brand" : "text-slate-700 hover:bg-slate-50",
                    )}
                  >
                    {item.label}
                    <span className="text-xs text-slate-400">‹</span>
                  </Link>
                );
              })}
            </nav>
            <Link
              href="/dashboard/listings/new"
              onClick={() => setMobileOpen(false)}
              className="btn-primary mt-4 w-full"
            >
              <Plus className="h-4 w-4" />
              ثبت آگهی
            </Link>
            {!user && (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="btn-secondary mt-2.5 w-full"
              >
                <UserIcon className="h-4 w-4" />
                ورود | ثبت‌نام
              </Link>
            )}
            {user && (
              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="btn-secondary">
                  <LayoutDashboard className="h-4 w-4" />
                  پنل کاربری
                </Link>
                <button type="button" className="btn-secondary text-rose-600" onClick={() => void logout()}>
                  <LogOut className="h-4 w-4" />
                  خروج
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function MenuLink({
  href,
  icon,
  children,
}: {
  href: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      role="menuitem"
      className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-ink"
    >
      <span className="text-slate-400">{icon}</span>
      {children}
    </Link>
  );
}
