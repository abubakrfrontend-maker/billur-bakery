// Tiny hash router. Routes look like "#/product/kruassan". Telegram puts its own launch data
// in the hash ("#tgWebAppData=..."), so anything that does not start with "#/" means home.
import { useSyncExternalStore } from "react";

export interface Route { name: string; arg: string; path: string }

function parse(): Route {
  const h = location.hash.startsWith("#/") ? location.hash.slice(2) : "";
  const [name = "", arg = ""] = h.split("?")[0].split("/");
  return { name: name || "home", arg: decodeURIComponent(arg), path: "/" + h };
}

let current = parse();
let depth = 0; // how many in-app pages are above the entry page (for the back button)
const scroll = new Map<string, number>();
const listeners = new Set<() => void>();
let restoring = false;

window.addEventListener("popstate", () => { restoring = true; });
window.addEventListener("hashchange", () => {
  scroll.set(current.path, window.scrollY);
  current = parse();
  depth = Number(history.state?.depth ?? 0);
  const y = restoring ? (scroll.get(current.path) ?? 0) : 0;
  restoring = false;
  listeners.forEach((l) => l());
  requestAnimationFrame(() => window.scrollTo(0, y));
});

export const useRoute = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => current);

export function go(path: string, opts: { replace?: boolean } = {}) {
  if ("/" + (location.hash.startsWith("#/") ? location.hash.slice(2) : "") === path) return;
  if (opts.replace) {
    history.replaceState({ depth }, "", "#" + path);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else {
    history.pushState({ depth: depth + 1 }, "", "#" + path);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  }
}
export function back(fallback = "/") {
  if (depth > 0) history.back();
  else go(fallback, { replace: true });
}
export const canGoBack = () => depth > 0;
