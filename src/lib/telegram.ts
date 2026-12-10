// Thin wrapper over Telegram.WebApp. Every call is optional, so the app also runs in a normal browser.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useSyncExternalStore } from "react";
const tg: any = (window as any).Telegram?.WebApp;
/** Signed by Telegram; the server checks it to know who is ordering. Empty in a plain browser. */
export const initData: string = tg?.initData || "";
export const inTelegram = Boolean(initData);

export function initTelegram() {
  if (!tg) return;
  try {
    tg.ready();
    tg.expand();
    tg.setHeaderColor?.("#FAF6F1");
    tg.setBackgroundColor?.("#FAF6F1");
    tg.disableVerticalSwipes?.();
  } catch { /* older clients */ }
  goFullscreen();
}

/**
 * On phones the app takes the whole screen (Bot API 8.0+). Telegram then draws its close and menu
 * buttons over the page, so --safe-t pushes the page below them and the status bar.
 */
function goFullscreen() {
  const mobile = tg.platform === "android" || tg.platform === "ios";
  if (!mobile || !tg.isVersionAtLeast?.("8.0")) return;
  const setInset = () => setInsets(Boolean(tg.isFullscreen), tg.safeAreaInset?.top || 0, tg.contentSafeAreaInset?.top || 0);
  for (const ev of ["fullscreenChanged", "safeAreaChanged", "contentSafeAreaChanged"]) tg.onEvent?.(ev, setInset);
  try { if (!tg.isFullscreen) tg.requestFullscreen?.(); } catch { /* not allowed here */ }
  setInset();
}

/**
 * Full-screen layout: --tg-sa is the status bar, --tg-csa the strip that holds Telegram's close and
 * menu buttons (our TopBar shows the logo or page title between them), --safe-t both together.
 */
let fullscreen = false;
const fsListeners = new Set<() => void>();
function setInsets(on: boolean, sa: number, csa: number) {
  const root = document.documentElement.style;
  root.setProperty("--tg-sa", `${on ? sa : 0}px`);
  root.setProperty("--tg-csa", `${on ? csa : 0}px`);
  root.setProperty("--safe-t", `${on ? sa + csa : 0}px`);
  document.documentElement.classList.toggle("tg-fs", on);
  if (on !== fullscreen) { fullscreen = on; fsListeners.forEach((f) => f()); }
}
/** True while the mini app runs full screen inside Telegram. */
export const useFullscreen = () => useSyncExternalStore((l) => { fsListeners.add(l); return () => fsListeners.delete(l); }, () => fullscreen);
// Local preview of the full-screen layout in a normal browser: add ?fs to the address.
if (import.meta.env.DEV && !tg?.initData && new URLSearchParams(location.search).has("fs")) setInsets(true, 40, 46);
export const tgUser = (): { id?: number; first_name?: string; last_name?: string; language_code?: string } | undefined => tg?.initDataUnsafe?.user;
export const haptic = (kind: "light" | "medium" | "success" | "error" = "light") => {
  try {
    if (kind === "success" || kind === "error") tg?.HapticFeedback?.notificationOccurred?.(kind);
    else tg?.HapticFeedback?.impactOccurred?.(kind);
  } catch { /* not supported */ }
};
export function setBackButton(visible: boolean, onClick: () => void) {
  const b = tg?.BackButton;
  if (!b || !inTelegram) return () => {};
  if (visible) { b.onClick(onClick); b.show(); } else b.hide();
  return () => { try { b.offClick(onClick); } catch { /* ignore */ } };
}

/**
 * The user's position through Telegram's LocationManager (Bot API 8.0+). Returns null when it is not
 * available here, so the caller can fall back to the browser. Telegram asks the user for permission itself.
 */
export async function tgLocation(): Promise<{ lat: number; lng: number } | null> {
  const lm = tg?.LocationManager;
  if (!inTelegram || !lm || !tg.isVersionAtLeast?.("8.0")) return null;
  try {
    if (!lm.isInited) await new Promise<void>((resolve) => lm.init(() => resolve()));
    if (!lm.isLocationAvailable) return null;
    const data = await new Promise<{ latitude: number; longitude: number } | null>((resolve) => lm.getLocation(resolve));
    if (!data) throw new Error("denied");
    return { lat: data.latitude, lng: data.longitude };
  } catch (e) {
    if (e instanceof Error && e.message === "denied") throw e;
    return null;
  }
}
