// Is the person who opened the mini app a courier, and which side are they looking at?
// The server says "courier" at sign-in (/api/auth); the courier can switch to the shop and back.
import { useSyncExternalStore } from "react";

let state = { courier: false, view: (sessionStorage.getItem("billur.view") as "courier" | "shop" | null) ?? "courier" };
const subs = new Set<() => void>();
const set = (patch: Partial<typeof state>) => { state = { ...state, ...patch }; subs.forEach((f) => f()); };
export const setCourier = (courier: boolean) => set({ courier });
export const showView = (view: "courier" | "shop") => { sessionStorage.setItem("billur.view", view); set({ view }); window.scrollTo(0, 0); };
export const useMode = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state);
