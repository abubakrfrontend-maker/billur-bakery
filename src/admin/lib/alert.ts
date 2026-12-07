// New order alerts in the admin panel: a chime, a browser notification and an optional receipt print.
// The choices are kept per device (localStorage): the kitchen tablet and the owner's laptop may differ.
import type { Order } from "../../lib/db";

export interface AlertPrefs { sound: boolean; notify: boolean; autoPrint: boolean; repeat: boolean }
const KEY = "billur.admin.alerts";
const DEFAULTS: AlertPrefs = { sound: true, notify: true, autoPrint: false, repeat: true };

export function loadPrefs(): AlertPrefs {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return { ...DEFAULTS }; }
}
export const savePrefs = (p: AlertPrefs) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode */ } };

// ---- sound ------------------------------------------------------------------
// Browsers start audio only after the page was clicked once: the context is created and resumed then,
// and reused, so later chimes work even when the tab is in the background.
let ctx: AudioContext | null = null;
export function unlockAudio() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx ??= new Ctx();
    if (ctx.state === "suspended") void ctx.resume();
  } catch { /* no audio on this device */ }
}
export const audioReady = () => ctx?.state === "running";

/** Three rising notes, about one second: loud enough for a busy kitchen. */
export function chime() {
  if (!ctx || ctx.state !== "running") return false;
  const t0 = ctx.currentTime + 0.02;
  [[784, 0], [988, 0.16], [1319, 0.32], [1319, 0.62]].forEach(([f, t]) => {
    const o = ctx!.createOscillator(), g = ctx!.createGain();
    o.type = "triangle";
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0 + t);
    g.gain.exponentialRampToValueAtTime(0.5, t0 + t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + t + 0.28);
    o.connect(g).connect(ctx!.destination);
    o.start(t0 + t); o.stop(t0 + t + 0.3);
  });
  return true;
}

// ---- browser notification ----------------------------------------------------
export const notifySupported = () => typeof Notification !== "undefined";
export const notifyPermission = () => (notifySupported() ? Notification.permission : "denied");
export async function askNotify() {
  if (!notifySupported()) return "denied" as NotificationPermission;
  return Notification.permission === "default" ? Notification.requestPermission() : Notification.permission;
}
const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** Shown by the operating system, also when the panel is in a background tab. Click: open the order. */
export function osNotify(o: Order, open: (id: string) => void) {
  if (notifyPermission() !== "granted") return;
  try {
    const n = new Notification(`Yangi buyurtma №${o.no}`, {
      body: `${fmt(o.total)} soʻm · ${o.name} · ${o.mode === "delivery" ? "yetkazish" : "olib ketish"}`,
      icon: "/apple-touch-icon.png", tag: "order-" + o.id, requireInteraction: true,
    });
    n.onclick = () => { window.focus(); open(o.id); n.close(); };
  } catch { /* some mobile browsers allow notifications only from a service worker */ }
}
