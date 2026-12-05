// The customer's own state on this device: language, cart, favourites, addresses, profile.
// Orders and the catalogue live in the shared database (lib/db.ts).
import { useSyncExternalStore } from "react";
import type { Promo } from "../data/catalog";
import {
  PROMOS, REMOTE, SHOP, callApi, createOrder, getDb, getProduct, mergeOrder, onDbChange, priceOf, setOrderStatus, touchCustomer, uid as newId,
  type Mode, type Order, type Status,
} from "./db";
import { initData, tgUser } from "./telegram";
import { notifyBot } from "./notify";

export { STEPS } from "./db";
export type { Mode, Order, OrderLine, Status } from "./db";
export type Lang = "uz" | "ru";
export interface CartItem { id: string; opt: string; qty: number }
export interface Address {
  id: string; title: string; street: string; flat: string; note: string;
  entrance?: string; floor?: string; lat?: number; lng?: number; // older saved addresses have none of these
}
interface Saved {
  lang: Lang; cart: CartItem[]; favs: string[]; addresses: Address[];
  profile: { name: string; phone: string }; promo: string;
  seen: Record<string, Status>; // last status of each order that the user has looked at
  uid: string;                  // Telegram user id inside Telegram, a random guest id in a plain browser
}
/** What components get: the saved state plus this customer's orders from the database. */
export interface State extends Saved { orders: Order[] }

const KEY = "billur.v1";
const initial: Saved = { lang: "uz", cart: [], favs: [], addresses: [], profile: { name: "", phone: "" }, promo: "", seen: {}, uid: "" };

function load(): Saved {
  let s = initial;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      delete d.orders; // orders moved to the shared database
      s = { ...initial, ...d };
    }
  } catch { /* corrupted or blocked storage: start clean */ }
  const tg = tgUser()?.id;
  return { ...s, uid: tg ? String(tg) : s.uid || "g-" + newId() };
}

let saved = load();
let view: State = { ...saved, orders: [] };
const listeners = new Set<() => void>();
function refresh() {
  view = { ...saved, orders: getDb().orders.filter((o) => o.uid === saved.uid) };
  listeners.forEach((l) => l());
}
refresh();
onDbChange(refresh); // catalogue or order changes re-render the app too

export const getState = () => view;
export function setState(patch: Partial<Saved> | ((s: State) => Partial<Saved>)) {
  saved = { ...saved, ...(typeof patch === "function" ? patch(view) : patch) };
  try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* private mode */ }
  refresh();
}
const subscribe = (l: () => void) => { listeners.add(l); return () => listeners.delete(l); };
export const useStore = () => useSyncExternalStore(subscribe, getState);

/** Records this customer in the database (the admin panel's customer list). */
export const registerCustomer = () =>
  touchCustomer({ uid: saved.uid, name: saved.profile.name || tgUser()?.first_name, phone: saved.profile.phone, lang: saved.lang });

// ---- cart -----------------------------------------------------------------
const same = (a: CartItem, id: string, opt: string) => a.id === id && a.opt === opt;
export const qtyOf = (s: State, id: string, opt = "") => s.cart.find((c) => same(c, id, opt))?.qty ?? 0;
export const qtyOfProduct = (s: State, id: string) => s.cart.filter((c) => c.id === id).reduce((n, c) => n + c.qty, 0);
export const cartCount = (s: State) => cartLines(s).reduce((n, c) => n + c.qty, 0);

export function setQty(id: string, opt: string, qty: number) {
  const q = Math.max(0, Math.min(99, qty));
  setState((s) => {
    const has = s.cart.some((c) => same(c, id, opt));
    if (!q) return { cart: s.cart.filter((c) => !same(c, id, opt)) };
    if (!has) return { cart: [...s.cart, { id, opt, qty: q }] };
    return { cart: s.cart.map((c) => (same(c, id, opt) ? { ...c, qty: q } : c)) };
  });
}
export const addToCart = (id: string, opt = "", n = 1) => setQty(id, opt, qtyOf(view, id, opt) + n);
export const clearCart = () => setState({ cart: [], promo: "" });

export interface Line extends CartItem { price: number; sum: number }
/** Cart lines that can still be bought: a product the admin has hidden or removed drops out. */
export function cartLines(s: State): Line[] {
  return s.cart.flatMap((c) => {
    const p = getProduct(c.id);
    if (!p || p.active === false) return [];
    const price = priceOf(p, c.opt);
    return [{ ...c, price, sum: price * c.qty }];
  });
}

// ---- promo codes ----------------------------------------------------------
export type PromoError = "unknown" | "min" | "weekend" | "first";
export function checkPromo(s: State, code: string, subtotal: number): { promo?: Promo; error?: PromoError } {
  const promo = PROMOS.find((p) => p.code === code.trim().toUpperCase());
  if (!promo) return { error: "unknown" };
  if (subtotal < promo.minTotal) return { promo, error: "min" };
  const day = new Date().getDay();
  if (promo.weekendOnly && day !== 0 && day !== 6) return { promo, error: "weekend" };
  if (promo.firstOrderOnly && s.orders.some((o) => o.status !== "cancelled")) return { promo, error: "first" };
  return { promo };
}

export interface Totals { subtotal: number; discount: number; delivery: number; total: number; promo?: Promo; freeLeft: number }
export function totals(s: State, mode: Mode): Totals {
  const subtotal = cartLines(s).reduce((n, l) => n + l.sum, 0);
  const res = s.promo ? checkPromo(s, s.promo, subtotal) : {};
  const promo = res.error ? undefined : res.promo;
  const discount = promo?.kind === "percent" ? Math.round((subtotal * promo.value) / 100 / 100) * 100 : 0;
  const free = mode === "pickup" || subtotal >= SHOP.freeDeliveryFrom || promo?.kind === "delivery";
  const delivery = subtotal && !free ? SHOP.deliveryFee : 0;
  return { subtotal, discount, delivery, total: subtotal - discount + delivery, promo,
    freeLeft: free ? 0 : Math.max(0, SHOP.freeDeliveryFrom - subtotal) };
}

// ---- favourites, profile, addresses ---------------------------------------
export const toggleFav = (id: string) =>
  setState((s) => ({ favs: s.favs.includes(id) ? s.favs.filter((f) => f !== id) : [...s.favs, id] }));
export const setLang = (lang: Lang) => { setState({ lang }); registerCustomer(); };
/** Adds or replaces an address and returns its id. */
export function saveAddress(a: Omit<Address, "id"> & { id?: string }): string {
  const id = a.id ?? newId();
  setState((s) => ({ addresses: a.id ? s.addresses.map((x) => (x.id === a.id ? { ...a, id } : x)) : [...s.addresses, { ...a, id }] }));
  return id;
}
export const deleteAddress = (id: string) => setState((s) => ({ addresses: s.addresses.filter((a) => a.id !== id) }));
export const setProfile = (profile: Saved["profile"]) => { setState({ profile }); registerCustomer(); };

// ---- orders ---------------------------------------------------------------
/** With a backend, ordering needs Telegram: the server only trusts Telegram's signed data. */
export const canOrder = !REMOTE || Boolean(initData);

/**
 * Places the order. Remote mode: the server prices it again from the catalogue, saves it and notifies
 * the staff; it throws an Error whose message is a code ("closed", "min", "telegram", ...).
 */
export async function submitOrder(data: Pick<Order, "mode" | "place" | "time" | "name" | "phone" | "comment" | "pay" | "lat" | "lng" | "recipient">): Promise<Order> {
  const s = view;
  const t = totals(s, data.mode);
  let order: Order;
  if (REMOTE) {
    const lines = cartLines(s).map(({ id, opt, qty }) => ({ id, opt, qty }));
    order = (await callApi<{ order: Order }>("orders", { initData, order: { ...data, lines, promo: t.promo?.code ?? "" } })).order;
    mergeOrder(order);
  } else {
    order = createOrder({
      ...data, uid: s.uid,
      lines: cartLines(s).map(({ id, opt, qty, price }) => ({ id, opt, qty, price })),
      subtotal: t.subtotal, discount: t.discount, delivery: t.delivery, total: t.total, promo: t.promo?.code ?? "",
    });
    notifyBot("order", order);
  }
  justPlaced.id = order.id;
  setState({ cart: [], promo: "", profile: { name: data.name, phone: data.phone } });
  registerCustomer();
  return order;
}
export async function cancelOrder(id: string) {
  if (REMOTE) {
    mergeOrder((await callApi<{ order: Order }>("status", { initData, id, status: "cancelled" })).order);
  } else {
    setOrderStatus(id, "cancelled");
    const o = getDb().orders.find((x) => x.id === id);
    if (o) notifyBot("status", o);
  }
  setState((s) => ({ seen: { ...s.seen, [id]: "cancelled" } }));
}
export function reorder(o: Order) {
  o.lines.forEach((l) => { const p = getProduct(l.id); if (p && p.active !== false) addToCart(l.id, l.opt, l.qty); });
}
/** The status is set in the admin panel (and later by the bot). */
export const statusOf = (o: Order): Status => o.status;

// ---- notifications --------------------------------------------------------
// An order is "unread" while its current status differs from the one the user last saw in
// "My orders". A new order starts unread, and every status change makes it unread again:
// that drives the red dot on the Profile tab.
export const justPlaced = { id: "" }; // the order page opened straight from checkout does not count as "seen"
export const unreadOrders = (s: State) => s.orders.filter((o) => s.seen[o.id] !== o.status);
export function markSeen(ids?: string[]) {
  const s = view;
  const list = s.orders.filter((o) => (!ids || ids.includes(o.id)) && s.seen[o.id] !== o.status);
  if (list.length) setState({ seen: { ...s.seen, ...Object.fromEntries(list.map((o) => [o.id, o.status])) } });
}
