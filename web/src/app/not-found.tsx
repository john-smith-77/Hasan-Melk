import Link from "next/link";
import { ArrowRight, Compass, Home, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="hero-pattern flex min-h-[70vh] items-center py-16">
      <div className="container-page">
        <div className="mx-auto max-w-lg text-center">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-[1.75rem] bg-white text-brand shadow-card ring-1 ring-slate-200/70">
            <Compass className="h-9 w-9" />
          </span>
          <p className="mt-6 text-6xl font-black tracking-tight text-ink">۴۰۴</p>
          <h1 className="mt-4 text-2xl font-black text-ink">این صفحه پیدا نشد</h1>
          <p className="mt-3 text-sm leading-8 text-slate-600">
            ممکن است آگهی مورد نظر حذف، بایگانی یا منقضی شده باشد یا نشانی صفحه اشتباه وارد شده باشد. می‌توانید از
            بین آگهی‌های فعال سراسر ایران جستجو کنید.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/" className="btn-primary">
              <Home className="h-4 w-4" />
              صفحه اصلی
            </Link>
            <Link href="/search" className="btn-secondary">
              <Search className="h-4 w-4" />
              جستجوی آگهی‌ها
              <ArrowRight className="h-4 w-4 rotate-180" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
