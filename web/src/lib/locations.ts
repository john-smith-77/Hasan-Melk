import type { City } from "@/lib/types";

export interface ProvinceGroup {
  province: string;
  cities: City[];
}

/** Group active cities by province for select inputs (alphabetical inside each group). */
export function groupCitiesByProvince(cities: City[]): ProvinceGroup[] {
  const map = new Map<string, City[]>();
  const sorted = [...cities].sort((a, b) => a.name.localeCompare(b.name, "fa"));
  for (const city of sorted) {
    const province = city.province || "سایر شهرها";
    const list = map.get(province) || [];
    list.push(city);
    map.set(province, list);
  }
  return Array.from(map.entries())
    .map(([province, list]) => ({ province, cities: list }))
    .sort((a, b) => a.province.localeCompare(b.province, "fa"));
}

/** Convert a city's stored coordinates into a Leaflet center tuple. */
export function cityCenter(
  city?: Pick<City, "latitude" | "longitude"> | null,
): [number, number] | null {
  if (!city?.latitude || !city?.longitude) return null;
  const lat = Number(city.latitude);
  const lng = Number(city.longitude);
  return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null;
}

/** Default city slug when a city must be preselected: Tehran when available, otherwise none. */
export function defaultCitySlug(cities: City[]): string {
  return cities.find((city) => city.slug === "tehran")?.slug || "";
}
