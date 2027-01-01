import type { NextRequest } from "next/server";

import { proxyToApi } from "@/lib/proxy";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET(request: NextRequest) {
  return proxyToApi(request, "/api");
}

export function HEAD(request: NextRequest) {
  return proxyToApi(request, "/api");
}

export function POST(request: NextRequest) {
  return proxyToApi(request, "/api");
}

export function PUT(request: NextRequest) {
  return proxyToApi(request, "/api");
}

export function PATCH(request: NextRequest) {
  return proxyToApi(request, "/api");
}

export function DELETE(request: NextRequest) {
  return proxyToApi(request, "/api");
}

export function OPTIONS(request: NextRequest) {
  return proxyToApi(request, "/api");
}
