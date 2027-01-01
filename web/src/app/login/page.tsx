import { Suspense } from "react";
import type { Metadata } from "next";

import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = {
  title: "ورود یا ثبت‌نام",
  description: "ورود امن به ایران ملک با شماره موبایل و کد تأیید یک‌بارمصرف.",
  robots: { index: false, follow: true },
};

export default function LoginPage() {
  return (
    <div className="hero-pattern min-h-[calc(100vh-74px)] py-8 lg:py-14">
      <div className="container-page">
        <div className="mx-auto max-w-5xl">
          <Suspense
            fallback={
              <div className="overflow-hidden rounded-[2rem] border border-line bg-white p-8 shadow-float">
                <Skeleton className="h-10 w-36" />
                <Skeleton className="mt-8 h-8 w-2/3" />
                <Skeleton className="mt-3 h-8 w-1/2" />
                <Skeleton className="mt-8 h-14 w-full" />
                <Skeleton className="mt-4 h-14 w-full" />
              </div>
            }
          >
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
