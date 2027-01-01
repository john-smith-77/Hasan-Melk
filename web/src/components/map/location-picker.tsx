"use client";

import dynamic from "next/dynamic";

import type { LocationPickerCanvasProps } from "@/components/map/location-picker-canvas";

const LocationPickerCanvas = dynamic(() => import("@/components/map/location-picker-canvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[300px] w-full items-center justify-center rounded-2xl border border-slate-200 bg-slate-100 text-sm text-slate-500">
      در حال بارگذاری نقشه…
    </div>
  ),
});

export function LocationPicker(props: LocationPickerCanvasProps) {
  return <LocationPickerCanvas {...props} />;
}
