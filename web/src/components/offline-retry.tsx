"use client";

import { RefreshCw } from "lucide-react";

export function OfflineRetry() {
  return (
    <button type="button" onClick={() => window.location.reload()} className="btn-primary">
      <RefreshCw className="h-4 w-4" />
      تلاش دوباره
    </button>
  );
}
