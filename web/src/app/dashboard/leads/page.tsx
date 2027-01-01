import { Suspense } from "react";
import type { Metadata } from "next";

import { LeadsClient } from "@/components/dashboard/leads-client";
import { Skeleton } from "@/components/ui";

export const metadata: Metadata = {
  title: "درخواست‌های تماس و بازدید",
  robots: { index: false, follow: false },
};

export default function DashboardLeadsPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      }
    >
      <LeadsClient />
    </Suspense>
  );
}
