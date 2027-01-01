import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import type { ReactNode } from "react";

export function PageHero({
  eyebrow,
  title,
  description,
  breadcrumb,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  breadcrumb?: { label: string; href?: string }[];
  children?: ReactNode;
}) {
  return (
    <section className="hero-pattern relative overflow-hidden border-b border-slate-200/70">
      <div className="pointer-events-none absolute -left-20 top-0 h-56 w-56 rounded-full bg-brand/10 blur-3xl" />
      <div className="container-page relative py-8 lg:py-12">
        {breadcrumb && breadcrumb.length > 0 && (
          <nav className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-slate-500" aria-label="مسیر صفحه">
            <Link href="/" className="transition hover:text-brand">
              خانه
            </Link>
            {breadcrumb.map((item, index) => (
              <span key={`${item.label}-${index}`} className="inline-flex items-center gap-1.5">
                <ChevronLeft className="h-3.5 w-3.5" />
                {item.href ? (
                  <Link href={item.href} className="transition hover:text-brand">
                    {item.label}
                  </Link>
                ) : (
                  <span className="font-medium text-slate-700">{item.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1 className="mt-4 text-balance text-[1.7rem] font-black leading-[1.5] tracking-tight text-ink sm:text-[2.1rem]">
          {title}
        </h1>
        {description && (
          <p className="mt-3 max-w-2xl text-sm leading-8 text-slate-600 sm:text-[15px]">{description}</p>
        )}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </section>
  );
}
