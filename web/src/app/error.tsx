"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Home, RefreshCw, TriangleAlert } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unexpected application error:", error);
  }, [error]);

  return (
    <div className="hero-pattern flex min-h-[70vh] items-center py-16">
      <div className="container-page">
        <div className="mx-auto max-w-lg text-center">
          <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-[1.75rem] bg-rose-50 text-rose-600 shadow-card ring-1 ring-rose-100">
            <TriangleAlert className="h-9 w-9" />
          </span>
          <h1 className="mt-6 text-2xl font-black text-ink">مشکلی پیش آمد</h1>
          <p className="mt-3 text-sm leading-8 text-slate-600">
            متأسفانه در نمایش این صفحه خطایی رخ داد. لطفاً دوباره تلاش کنید؛ اگر مشکل ادامه داشت، کمی بعد دوباره سر
            بزنید یا به صفحه اصلی برگردید.
          </p>
          {error.digest && (
            <p className="mt-3 text-[11px] text-slate-400" dir="ltr">
              کد خطا: {error.digest}
            </p>
          )}
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={reset} className="btn-primary">
              <RefreshCw className="h-4 w-4" />
              تلاش دوباره
            </button>
            <Link href="/" className="btn-secondary">
              <Home className="h-4 w-4" />
              صفحه اصلی
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
