"use client";

import { useEffect } from "react";
import L from "leaflet";
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";

import "leaflet/dist/leaflet.css";

import { DEFAULT_MAP_CENTER } from "@/lib/constants";

const TILE_URL =
  process.env.NEXT_PUBLIC_MAP_TILE_URL || "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION =
  process.env.NEXT_PUBLIC_MAP_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>';

export interface LocationPickerCanvasProps {
  latitude: number | null;
  longitude: number | null;
  center?: [number, number] | null;
  onChange: (lat: number, lng: number) => void;
  height?: number;
}

const pickerIcon = L.divIcon({
  className: "picker-pin-wrapper",
  html: `<div class="picker-pin"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></div>`,
  iconSize: [40, 40],
  iconAnchor: [20, 40],
});

function ClickHandler({ onChange }: { onChange: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(event) {
      const roundedLat = Number(event.latlng.lat.toFixed(4));
      const roundedLng = Number(event.latlng.lng.toFixed(4));
      onChange(roundedLat, roundedLng);
    },
  });
  return null;
}

function Recenter({
  latitude,
  longitude,
  center,
}: {
  latitude: number | null;
  longitude: number | null;
  center?: [number, number] | null;
}) {
  const map = useMap();
  useEffect(() => {
    if (latitude !== null && longitude !== null) {
      map.panTo([latitude, longitude], { animate: true, duration: 0.35 });
      return;
    }
    if (center) {
      map.panTo(center, { animate: true, duration: 0.35 });
    }
  }, [latitude, longitude, center, map]);
  return null;
}

export default function LocationPickerCanvas({
  latitude,
  longitude,
  center: centerProp,
  onChange,
  height = 300,
}: LocationPickerCanvasProps) {
  const hasPoint = latitude !== null && longitude !== null;
  const focusCenter: [number, number] = hasPoint
    ? [latitude, longitude]
    : centerProp || DEFAULT_MAP_CENTER;
  const zoom = hasPoint ? 14 : centerProp ? 11 : 5;

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200" style={{ height }}>
      <MapContainer center={focusCenter} zoom={zoom} className="h-full w-full" scrollWheelZoom>
        <TileLayer url={TILE_URL} attribution={TILE_ATTRIBUTION} />
        <ClickHandler onChange={onChange} />
        <Recenter latitude={latitude} longitude={longitude} center={centerProp} />
        {hasPoint && (
          <>
            <Circle
              center={[latitude, longitude]}
              radius={260}
              pathOptions={{ color: "#e11d2e", fillColor: "#e11d2e", fillOpacity: 0.1, weight: 1.5 }}
            />
            <Marker position={[latitude, longitude]} icon={pickerIcon} />
          </>
        )}
      </MapContainer>
    </div>
  );
}
