// Courier screens ↔ /api/courier, plus the location and new-order sound helpers
// (adapted from the MUSA shop's src/courier/api.ts, use-courier.ts and chime.ts).
import { useCallback, useEffect, useRef, useState } from "react";
import { callApi, type Order } from "../lib/db";
import { initData, tgLocation } from "../lib/telegram";

export interface CourierOrder {
  id: string; no: number; at: number; status: Order["status"]; mode: Order["mode"]; place: string; lat: number | null; lng: number | null;
  name: string; phone: string; recipient: { name: string; phone: string } | null; comment: string; time: string; pay: "cash" | "card";
  total: number; lines: { id: string; qty: number; price: number; name?: { uz: string; ru: string }; optName?: { uz: string; ru: string } | null }[];
  assignedToMe: boolean; takenAt: number | null; arrivedAt: number | null; deliveredAt: number | null; cashStatus: string | null; problems: string[];
}
interface Bucket { count: number; cash: number; card: number }
export interface Overview {
  profile: { id: string; name: string; phone: string; onShift: boolean; locationAt: number | null };
  available: CourierOrder[]; active: CourierOrder[]; done: CourierOrder[]; recent: CourierOrder[];
  stats: { today: Bucket; week: Bucket; month: Bucket; total: number };
  cash: { held: { count: number; amount: number }; pending: { count: number; amount: number } };
  serverTime: number;
}
export type Point = { lat: number; lng: number };

// Checked on each call: main.tsx sets the dev flag after this module has loaded.
const demo = () => import.meta.env.DEV && sessionStorage.getItem("billur.courierDemo") === "1";
export const courierApi = async <T,>(action: string, extra: object = {}): Promise<T> =>
  demo() ? (await import("./demo")).demoCourierApi<T>(action, extra as Record<string, unknown>) : callApi<T>("courier", { initData, action, ...extra });

/** The lists, refreshed every 15 seconds and whenever the app comes back to the screen. */
export function useOverview(onNotCourier: () => void) {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState(false);
  const busy = useRef(false);
  const load = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      setData(await courierApi<Overview>("overview"));
      setError(false);
    } catch (e) {
      if (e instanceof Error && e.message === "not_courier") onNotCourier();
      else setError(true);
    } finally { busy.current = false; }
  }, [onNotCourier]);
  useEffect(() => {
    void load();
    const id = window.setInterval(() => { if (!document.hidden) void load(); }, 15000);
    const onShow = () => { if (!document.hidden) void load(); };
    document.addEventListener("visibilitychange", onShow);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", onShow); };
  }, [load]);
  return { data, error, load };
}

/**
 * The courier's position while the app is open: the browser's live position, or Telegram's location
 * every 30 seconds where the browser one is not available. Sent to the server at most every 25 seconds
 * while `share` is on (on shift, or carrying an order).
 */
export function useCourierLocation(share: boolean) {
  const [point, setPoint] = useState<Point | null>(null);
  const [denied, setDenied] = useState(false);
  const lastSent = useRef(0);
  useEffect(() => {
    let stop = () => {};
    let poll = 0;
    const viaTelegram = () => {
      const tick = () => tgLocation().then((p) => { if (p) { setPoint(p); setDenied(false); } }).catch(() => setDenied(true));
      void tick();
      poll = window.setInterval(tick, 30000);
    };
    if (navigator.geolocation) {
      const id = navigator.geolocation.watchPosition(
        (p) => { setPoint({ lat: p.coords.latitude, lng: p.coords.longitude }); setDenied(false); },
        () => { navigator.geolocation.clearWatch(id); viaTelegram(); },
        { enableHighAccuracy: true, maximumAge: 15000, timeout: 20000 },
      );
      stop = () => navigator.geolocation.clearWatch(id);
    } else viaTelegram();
    return () => { stop(); window.clearInterval(poll); };
  }, []);
  useEffect(() => {
    if (!share || !point || Date.now() - lastSent.current < 25000) return;
    lastSent.current = Date.now();
    courierApi("location", point).catch(() => { lastSent.current = 0; });
  }, [share, point]);
  return { point, denied };
}

export function distanceKm(a: Point, b: Point) {
  const rad = Math.PI / 180, dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}
/** Nearest first, then the next nearest from there (MUSA route.ts, without the 2-opt pass). */
export function byRoute(orders: CourierOrder[], start: Point | null) {
  const located = orders.filter((o) => o.lat !== null), rest = orders.filter((o) => o.lat === null);
  if (!start) return [...located, ...rest];
  const left = [...located], path: CourierOrder[] = [];
  let cur: Point = start;
  while (left.length) {
    let best = 0, bestKm = Infinity;
    left.forEach((o, i) => { const km = distanceKm(cur, { lat: o.lat!, lng: o.lng! }); if (km < bestKm) { bestKm = km; best = i; } });
    const [next] = left.splice(best, 1);
    path.push(next);
    cur = { lat: next.lat!, lng: next.lng! };
  }
  return [...path, ...rest];
}

/** Two short notes: "a new order came in". Browsers allow sound only after the first tap. */
let audio: AudioContext | null = null;
export function unlockChime() { try { audio ??= new AudioContext(); void audio.resume(); } catch { /* no sound */ } }
export function chime() {
  try {
    audio ??= new AudioContext();
    [0, 0.2].forEach((t, i) => {
      const o = audio!.createOscillator(), g = audio!.createGain();
      o.frequency.value = i ? 1046 : 784;
      g.gain.setValueAtTime(0.0001, audio!.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.3, audio!.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, audio!.currentTime + t + 0.18);
      o.connect(g).connect(audio!.destination);
      o.start(audio!.currentTime + t); o.stop(audio!.currentTime + t + 0.2);
    });
  } catch { /* no sound */ }
}
