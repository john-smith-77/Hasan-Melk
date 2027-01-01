import type { NextRequest } from "next/server";

import { proxyToApi } from "@/lib/proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: NextRequest) {
  return proxyToApi(request, "/media");
}

export function HEAD(request: NextRequest) {
  return proxyToApi(request, "/media");
}
