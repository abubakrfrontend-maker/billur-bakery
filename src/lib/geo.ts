// Location helpers for the address picker: the user's position, address search and
// coordinates → address. All services are free and need no key:
//   OpenStreetMap tiles (map), Photon by Komoot (search as you type), Nominatim (coordinates → address).
// Nominatim allows at most one request per second and no autocomplete, so it is only used for the
// pin position, after the map has stopped moving.
import { tgLocation } from "./telegram";
import type { Lang } from "./store";

export interface LatLng { lat: number; lng: number }
export interface Place extends LatLng { title: string; sub: string }

/** Where the map opens when the user's position is unknown (Tashkent centre). */
export const DEFAULT_CENTER: LatLng = { lat: 41.3111, lng: 69.2797 };
/** Rough box around Uzbekistan: search results and saved points must fall inside. */
export const UZ_BOX = { minLat: 37.1, maxLat: 45.6, minLng: 55.9, maxLng: 73.2 };
export const inUz = (p: LatLng) => p.lat >= UZ_BOX.minLat && p.lat <= UZ_BOX.maxLat && p.lng >= UZ_BOX.minLng && p.lng <= UZ_BOX.maxLng;

/** Telegram's own location access first (Bot API 8.0+), then the browser's. Throws when both fail or are denied. */
export async function myLocation(): Promise<LatLng> {
  const tg = await tgLocation();
  if (tg) return tg;
  if (!navigator.geolocation) throw new Error("unsupported");
  return new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(
    (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
    (e) => reject(new Error(e.code === 1 ? "denied" : "unavailable")),
    { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
  ));
}

const uniq = (xs: (string | undefined)[]) => xs.filter((x, i, a): x is string => Boolean(x) && a.indexOf(x) === i);

/** Coordinates → readable address (street and house first, then district and city). */
export async function reverse(p: LatLng, lang: Lang, signal?: AbortSignal): Promise<Place> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&lat=${p.lat}&lon=${p.lng}&accept-language=${lang},${lang === "uz" ? "ru" : "uz"}`;
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error("geocode " + r.status);
  const d = await r.json();
  const a = d.address ?? {};
  const street = a.road || a.pedestrian || a.footway || a.residential || a.neighbourhood || a.quarter || a.suburb || d.name;
  const title = uniq([street, a.house_number]).join(", ") || uniq([d.name, a.suburb]).join(", ");
  const sub = uniq([a.neighbourhood !== street ? a.neighbourhood : undefined, a.suburb !== street ? a.suburb : undefined, a.city_district, a.city || a.town || a.village || a.county]).slice(0, 2).join(", ");
  return { ...p, title, sub };
}

/** Search as you type, biased towards where the map is now. */
export async function search(q: string, near: LatLng, signal?: AbortSignal): Promise<Place[]> {
  const b = UZ_BOX;
  const url = `https://photon.komoot.io/api/?limit=7&q=${encodeURIComponent(q)}&lat=${near.lat}&lon=${near.lng}&bbox=${b.minLng},${b.minLat},${b.maxLng},${b.maxLat}`;
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error("search " + r.status);
  const d = await r.json();
  return (d.features ?? []).map((f: { geometry: { coordinates: [number, number] }; properties: Record<string, string> }) => {
    const p = f.properties;
    const name = p.name || uniq([p.street, p.housenumber]).join(", ");
    const title = p.name && p.street && p.name !== p.street ? name : uniq([p.street || p.name, p.housenumber]).join(", ");
    return { lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0], title: title || name, sub: uniq([p.district, p.city || p.county, p.state]).slice(0, 2).join(", ") };
  }).filter((x: Place, i: number, all: Place[]) => x.title && inUz(x)
    // the same square or street often comes back several times: keep the first of each name
    && all.findIndex((y) => y.title === x.title && (y.sub === x.sub || Math.abs(y.lat - x.lat) + Math.abs(y.lng - x.lng) < 0.01)) === i);
}

/** Links that open the point in map apps (used in the staff message and the admin panel). */
export const mapLinks = (p: LatLng) => ({
  yandex: `https://yandex.uz/maps/?pt=${p.lng},${p.lat}&z=17&l=map`,
  google: `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`,
});
