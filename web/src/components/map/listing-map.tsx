"use client";

import dynamic from "next/dynamic";

import type { MapCanvasProps } from "@/components/map/map-canvas";

const MapCanvas = dynamic(() => import("@/components/map/map-canvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[260px] w-full items-center justify-center bg-slate-100 text-sm text-slate-500">
      در حال بارگذاری نقشه…
    </div>
  ),
});

export function ListingMap(props: MapCanvasProps) {
  return <MapCanvas {...props} />;
}
