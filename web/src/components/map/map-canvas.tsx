"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import L from "leaflet";
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";

import "leaflet/dist/leaflet.css";

import { listingPath } from "@/lib/listings";
import { DEFAULT_MAP_CENTER } from "@/lib/constants";
import type { MapListingItem } from "@/lib/map";
import { cn } from "@/lib/utils";

export type { MapListingItem } from "@/lib/map";

export interface MapCanvasProps {
  items: MapListingItem[];
  selectedId?: number | null;
  onSelect?: (id: number) => void;
  height?: string;
  className?: string;
  showApproxCircle?: boolean;
  interactivePopup?: boolean;
  center?: [number, number] | null;
}

const TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>';

function priceMarkerIcon(item: MapListingItem, selected: boolean) {
  return L.divIcon({
    className: "price-marker-wrapper",
    html: `<div class="price-marker${item.isFeatured || selected ? " featured" : ""}" style="${
      selected ? "outline:3px solid rgba(225,29,46,.25);" : ""
    }">${escapeHtml(item.priceLabel)}</div>`,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function FitBounds({ items }: { items: MapListingItem[] }) {
  const map = useMap();

  useEffect(() => {
    if (items.length === 0) return;
    if (items.length === 1) {
      map.setView([items[0].latitude, items[0].longitude], 14, { animate: true });
      return;
    }
    const bounds = L.latLngBounds(items.map((item) => [item.latitude, item.longitude] as [number, number]));
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14, animate: true });
  }, [items, map]);

  return null;
}

function FocusSelected({ items, selectedId }: { items: MapListingItem[]; selectedId?: number | null }) {
  const map = useMap();

  useEffect(() => {
    if (!selectedId) return;
    const selected = items.find((item) => item.id === selectedId);
    if (selected) {
      map.panTo([selected.latitude, selected.longitude], { animate: true, duration: 0.4 });
    }
  }, [selectedId, items, map]);

  return null;
}

export default function MapCanvas({
  items,
  selectedId,
  onSelect,
  height = "100%",
  className,
  showApproxCircle = false,
  interactivePopup = true,
  center: centerProp,
}: MapCanvasProps) {
  const validItems = useMemo(
    () => items.filter((item) => Number.isFinite(item.latitude) && Number.isFinite(item.longitude)),
    [items],
  );
  const center: [number, number] = validItems.length
    ? [validItems[0].latitude, validItems[0].longitude]
    : centerProp || DEFAULT_MAP_CENTER;
  const initialZoom = validItems.length > 1 ? 11 : validItems.length === 1 ? 13 : centerProp ? 11 : 5;

  return (
    <div className={cn("relative overflow-hidden", className)} style={{ height }}>
      <MapContainer
        center={center}
        zoom={initialZoom}
        scrollWheelZoom
        className="h-full w-full"
        zoomControl
      >
        <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
        <FitBounds items={validItems} />
        <FocusSelected items={validItems} selectedId={selectedId} />

        {showApproxCircle &&
          validItems.map((item) => (
            <Circle
              key={`circle-${item.id}`}
              center={[item.latitude, item.longitude]}
              radius={260}
              pathOptions={{ color: "#e11d2e", fillColor: "#e11d2e", fillOpacity: 0.12, weight: 1.5 }}
            />
          ))}

        {validItems.map((item) => {
          const selected = selectedId === item.id;
          return (
            <Marker
              key={item.id}
              position={[item.latitude, item.longitude]}
              icon={priceMarkerIcon(item, selected)}
              zIndexOffset={selected ? 1000 : 0}
              eventHandlers={{
                click: () => onSelect?.(item.id),
              }}
            >
              {interactivePopup && (
                <Popup minWidth={220} maxWidth={260}>
                  <div className="w-[210px] text-right" dir="rtl">
                    {item.coverImage && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.coverImage}
                        alt={item.title}
                        className="mb-2 h-24 w-full rounded-lg object-cover"
                        loading="lazy"
                      />
                    )}
                    <p className="line-clamp-2 text-[13px] font-bold leading-6 text-ink">{item.title}</p>
                    <p className="mt-1 text-xs font-extrabold text-brand">{item.priceLabel}</p>
                    <Link
                      href={listingPath(item.slug)}
                      className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-ink px-3 py-1.5 text-xs font-bold text-white"
                    >
                      مشاهده جزئیات
                    </Link>
                  </div>
                </Popup>
              )}
            </Marker>
          );
        })}
      </MapContainer>

      {validItems.length === 0 && (
        <div className="pointer-events-none absolute inset-0 z-[500] flex items-center justify-center bg-slate-100/80">
          <p className="rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-slate-500 shadow-sm">
            آگهی دارای موقعیت مکانی برای نمایش روی نقشه وجود ندارد.
          </p>
        </div>
      )}
    </div>
  );
}
