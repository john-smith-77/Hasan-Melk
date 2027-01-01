"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Headset } from "lucide-react";

export function ConsultationFloatingButton() {
  const pathname = usePathname();

  if (pathname === "/consultation" || pathname.startsWith("/consultation/")) {
    return null;
  }

  return (
    <Link
      href="/consultation"
      aria-label="مشاوره تخصصی ایران ملک"
      title="مشاوره تخصصی ملک"
      className="group fixed bottom-5 right-4 z-40 inline-flex items-center gap-2 rounded-full bg-gradient-to-bl from-emerald-500 via-teal-500 to-sky-600 p-3.5 text-white shadow-[0_18px_40px_-12px_rgba(13,148,136,0.78)] ring-4 ring-white/80 transition duration-300 hover:-translate-y-1 hover:shadow-[0_22px_46px_-12px_rgba(13,148,136,0.92)] sm:bottom-6 sm:right-6"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -inset-1 -z-10 rounded-full bg-teal-500/25 blur-md transition group-hover:bg-teal-500/40"
      />
      <span className="relative flex h-7 w-7 items-center justify-center">
        <Headset className="h-6 w-6 transition duration-300 group-hover:-rotate-6 group-hover:scale-110" />
        <span className="absolute -right-1 -top-1 flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-200 opacity-80" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-300 ring-2 ring-white/70" />
        </span>
      </span>
      <span className="max-w-0 overflow-hidden whitespace-nowrap text-xs font-black opacity-0 transition-all duration-300 group-hover:max-w-40 group-hover:pl-1 group-hover:opacity-100">
        مشاوره تخصصی
      </span>
    </Link>
  );
}
