// The shop database: catalogue, settings, orders and customers.
// Both the mini app and the admin panel read and write it through this module.
//
// Two modes, chosen by src/config/firebase.ts:
//   local  (no config)  everything in localStorage, shared by the tabs of one browser. Design phase.
//   remote (config set) Firestore for reading, the /api endpoints for orders. Catalogue edits are
//                       written by staff directly (allowed by firestore.rules).
import { useSyncExternalStore } from "react";
import { SEED, type Branch, type Category, type Product, type Promo, type Settings, type Slide } from "../data/catalog";
import { firebaseConfig } from "../config/firebase";

export type Mode = "delivery" | "pickup";
export type Status = "new" | "cooking" | "way" | "done" | "cancelled";
export const STEPS: Exclude<Status, "cancelled">[] = ["new", "cooking", "way", "done"];
export interface OrderLine { id: string; opt: string; qty: number; price: number }
export interface Order {
  id: string; no: number; at: number; uid: string; lines: OrderLine[]; mode: Mode; place: string; time: string;
  name: string; phone: string; comment: string; pay: "cash" | "card";
  subtotal: number; discount: number; delivery: number; total: number; promo: string;
  status: Status; history: { st: Status; at: number }[];
  lat?: number; lng?: number;                         // delivery point picked on the map
  recipient?: { name: string; phone: string } | null; // someone else receives the order
  // delivery by a courier (set by the server)
  courierId?: string; courierName?: string; courierPhone?: string; takenAt?: number; arrivedAt?: number; deliveredAt?: number;
  etaAt?: number; courierLoc?: { lat: number; lng: number; at: number }; cashStatus?: "held" | "pending" | "settled";
  problems?: { code: string; at: number }[];
  gift?: { uz: string; ru: string; no: number };       // loyalty card gift that comes with this order
  rating?: number; ratedAt?: number; feedback?: string; // the customer's stars after delivery (bot)
}
export interface Courier {
  id: string; name: string; phone: string; active?: boolean; onShift?: boolean; shiftSince?: number;
  loc?: { lat: number; lng: number; at: number } | null; createdAt?: number;
}
export interface Customer { uid: string; name: string; phone: string; lang: string; firstSeen: number; lastSeen: number }
export interface DB {
  settings: Settings; categories: Category[]; products: Product[]; slides: Slide[]; promos: Promo[]; branches: Branch[];
  orders: Order[]; customers: Customer[]; couriers: Courier[];
}
type ShopKey = "settings" | "categories" | "products" | "slides" | "promos" | "branches";
const SHOP_KEYS: ShopKey[] = ["settings", "categories", "products", "slides", "promos", "branches"];

// Dev only: "?local" (remembered for the tab) runs on sample data without Firebase, for QA screenshots.
if (import.meta.env.DEV && new URLSearchParams(location.search).has("local")) sessionStorage.setItem("billur.local", "1");
export const REMOTE = firebaseConfig !== null && !(import.meta.env.DEV && sessionStorage.getItem("billur.local") === "1");
const KEY = REMOTE ? "billur.cache.v1" : "billur.db.v1"; // remote mode keeps only a copy of the catalogue for a fast start
const fresh = (): DB => ({ ...structuredClone(SEED), orders: [], customers: [], couriers: [] });
const empty = (): DB => ({ settings: structuredClone(SEED.settings), categories: [], products: [], slides: [], promos: [], branches: [], orders: [], customers: [], couriers: [] });

let cached = false;
function load(): DB {
  const base = REMOTE ? empty() : fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw);
      cached = true;
      return { ...base, ...d, settings: { ...base.settings, ...d.settings }, ...(REMOTE ? { orders: [], customers: [], couriers: [] } : {}) };
    }
  } catch { /* corrupted or blocked storage: start from the defaults */ }
  return base;
}
function persist(d: DB): boolean {
  try {
    const data = REMOTE ? Object.fromEntries(SHOP_KEYS.map((k) => [k, d[k]])) : d;
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch { return false; }
}

let db = load();
let ready = !REMOTE || cached; // remote: false until the catalogue has arrived at least once

// What customers see: only active items. These are live bindings, re-assigned on every change.
export let SHOP: Settings = db.settings;
export let CATEGORIES: Category[] = [];
export let PRODUCTS: Product[] = [];
export let SLIDES: Slide[] = [];
export let PROMOS: Promo[] = [];
export let BRANCHES: Branch[] = [];
let byId = new Map<string, Product>();

function derive() {
  SHOP = db.settings;
  CATEGORIES = db.categories.filter((c) => c.active !== false);
  const open = new Set(CATEGORIES.map((c) => c.id));
  PRODUCTS = db.products.filter((p) => p.active !== false && open.has(p.cat));
  SLIDES = db.slides.filter((s) => s.active !== false);
  PROMOS = db.promos.filter((p) => p.active !== false);
  BRANCHES = db.branches;
  byId = new Map(db.products.map((p) => [p.id, p]));
}
derive();

const listeners = new Set<() => void>();
const emit = () => { derive(); listeners.forEach((l) => l()); };
export const onDbChange = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
export const getDb = () => db;
export const useDb = () => useSyncExternalStore(onDbChange, getDb);
export const useDbReady = () => useSyncExternalStore(onDbChange, () => ready);

// Problems that happen after a call has returned (a failed Firestore write, a lost connection).
const errorListeners = new Set<(message: string) => void>();
export const onDbError = (l: (message: string) => void) => { errorListeners.add(l); return () => { errorListeners.delete(l); }; };
const report = (e: unknown) => { console.error("[db]", e); errorListeners.forEach((l) => l(e instanceof Error ? e.message : String(e))); };

const remote = REMOTE ? import("./remote") : null;

/**
 * Saves a change to the catalogue or settings. Returns false when the local storage is full.
 * In remote mode the screen updates at once and the write goes to Firestore; a failure is reported through onDbError.
 */
export function setDb(patch: Partial<DB> | ((d: DB) => Partial<DB>)): boolean {
  const p = typeof patch === "function" ? patch(db) : patch;
  const next = { ...db, ...p };
  if (!REMOTE && !persist(next)) return false;
  db = next;
  if (REMOTE) {
    persist(db);
    void remote!.then((r) => Promise.all(SHOP_KEYS.filter((k) => k in p).map((k) => r.writeShop(k, p[k])))).catch(report);
  }
  emit();
  return true;
}
// Local mode: another tab (the admin panel or the mini app) changed the database.
if (!REMOTE) window.addEventListener("storage", (e) => { if (e.key === KEY) { db = load(); emit(); } });

/** Local: back to the sample data, orders cleared. Remote: (re)writes the sample catalogue, orders are untouched. */
export async function resetDb() {
  if (REMOTE) {
    await (await remote!).seedShop(structuredClone(SEED));
    return;
  }
  db = fresh();
  persist(db);
  emit();
}

// ---- remote wiring ----------------------------------------------------------
function applyOrders(list: unknown[]) {
  db = { ...db, orders: (list as Order[]).slice().sort((a, b) => b.at - a.at) };
  emit();
}
/** Puts one order returned by the API into the list at once (the Firestore listener confirms it a moment later). */
export function mergeOrder(o: Order) {
  db = { ...db, orders: [o, ...db.orders.filter((x) => x.id !== o.id)].sort((a, b) => b.at - a.at) };
  if (!REMOTE) persist(db);
  emit();
}
let started = false;
function startShop() {
  if (started || !REMOTE) return;
  started = true;
  void remote!.then((r) => r.watchShop(
    (key, value) => { db = { ...db, [key]: key === "settings" ? { ...SEED.settings, ...(value as Settings) } : value }; persist(db); emit(); },
    () => { if (!ready) { ready = true; emit(); } },
    report,
  )).catch(report);
}

/** Mini app start. Returns the customer's id (and whether they are a courier) when Telegram confirmed who it is. */
export async function startCustomer(initData: string): Promise<{ uid: string; courier: boolean }> {
  if (!REMOTE) return { uid: "", courier: false };
  startShop();
  if (!initData) return { uid: "", courier: false }; // a plain browser: the catalogue is public, ordering needs Telegram
  const r = await remote!;
  const me = await r.signInTelegram(initData);
  r.watchMyOrders(me.uid, applyOrders, report);
  return me;
}

export type StaffState = "loading" | "in" | "out";
/** Admin panel start: reports the sign-in state and, once in, keeps all orders and customers live. */
export function startStaff(cb: (state: StaffState, email: string) => void) {
  if (!REMOTE) return;
  startShop();
  let watching = false;
  void remote!.then((r) => r.watchStaff((state, email) => {
    if (state === "in" && !watching) {
      watching = true;
      r.watchAllOrders(applyOrders, report);
      r.watchCustomers((rows) => { db = { ...db, customers: rows as Customer[] }; emit(); }, report);
      r.watchCouriers((rows) => { db = { ...db, couriers: rows as Courier[] }; emit(); }, report);
    }
    cb(state, email);
  })).catch(report);
}
export const staffSignIn = async (email: string, password: string) => (await remote!).staffSignIn(email, password);
export const staffToken = async () => (await remote!).idToken();
export const staffSignOut = async () => { await (await remote!).staffSignOut(); location.reload(); };

/** Every order placed since `from` (analytics). Local mode: the orders in this browser. */
export async function ordersSince(from: number): Promise<Order[]> {
  if (!REMOTE) return db.orders.filter((o) => o.at >= from);
  return ((await (await remote!).fetchOrdersSince(from)) as Order[]).sort((a, b) => b.at - a.at);
}

/** Server call (remote mode only). Throws an Error whose message is the server's error code. */
export async function callApi<T>(path: string, body: object): Promise<T> {
  return (await remote!).api<T>(path, body);
}

// ---- catalogue helpers ------------------------------------------------------
export const getProduct = (id: string) => byId.get(id); // includes hidden products, so old orders still show names
export const getCategory = (id: string) => db.categories.find((c) => c.id === id);
export const optionOf = (p: Product, opt: string) => p.opts?.find((o) => o.id === opt) ?? p.opts?.[0];
export const priceOf = (p: Product, opt = "") => (p.opts ? (optionOf(p, opt)?.price ?? p.price) : p.price);
/** "hero-1" -> "/img/hero-1.webp"; uploaded pictures (data URLs) and full paths pass through. */
export const imgUrl = (v: string) => (/^(data:|https?:|\/)/.test(v) ? v : `/img/${v}.webp`);
export const productImg = (id: string, small = false) => getProduct(id)?.img || `/img/p/${id}${small ? "-s" : ""}.webp`;

export const uid = () => Math.random().toString(36).slice(2, 10);

// ---- list editing (admin panel) ---------------------------------------------
type ListKey = "categories" | "products" | "slides" | "promos" | "branches";
/**
 * Adds or replaces an item. A freshly uploaded picture (a data URL in `img`) is stored first:
 * in remote mode it goes to Firestore and `img` becomes its address.
 */
export async function saveItem<K extends ListKey>(key: K, item: DB[K][number]): Promise<boolean> {
  let it = item as { id: string; img?: string };
  if (REMOTE && it.img?.startsWith("data:")) {
    try { it = { ...it, img: await (await remote!).uploadImage(it.img) }; } catch (e) { report(e); return false; }
  }
  const list = db[key] as { id: string }[];
  const next = list.some((x) => x.id === it.id) ? list.map((x) => (x.id === it.id ? it : x)) : [...list, it];
  return setDb({ [key]: next } as Partial<DB>);
}
export const deleteItem = (key: ListKey, id: string) =>
  setDb({ [key]: (db[key] as { id: string }[]).filter((x) => x.id !== id) } as Partial<DB>);
export function moveItem(key: ListKey, id: string, dir: -1 | 1) {
  const list = [...(db[key] as { id: string }[])];
  const i = list.findIndex((x) => x.id === id), j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  setDb({ [key]: list } as Partial<DB>);
}

// ---- orders (local mode; in remote mode the server creates and changes them) ----
export function createOrder(data: Omit<Order, "id" | "no" | "at" | "status" | "history">): Order {
  const at = Date.now();
  const order: Order = { ...data, id: uid(), no: Math.max(1000, ...db.orders.map((o) => o.no)) + 1, at, status: "new", history: [{ st: "new", at }] };
  setDb({ orders: [order, ...db.orders] });
  return order;
}
export function setOrderStatus(id: string, st: Status) {
  setDb({ orders: db.orders.map((o) => (o.id === id && o.status !== st ? { ...o, status: st, history: [...o.history, { st, at: Date.now() }] } : o)) });
}
export const nextStatus = (o: Order): Status | null => {
  const i = STEPS.indexOf(o.status as (typeof STEPS)[number]);
  return i >= 0 && i < STEPS.length - 1 ? STEPS[i + 1] : null;
};

// ---- customers (local mode; in remote mode the server records them) ----------
export function touchCustomer(c: { uid: string; name?: string; phone?: string; lang?: string }) {
  if (REMOTE) return;
  const now = Date.now();
  const old = db.customers.find((x) => x.uid === c.uid);
  const next: Customer = {
    uid: c.uid, name: c.name || old?.name || "", phone: c.phone || old?.phone || "", lang: c.lang || old?.lang || "uz",
    firstSeen: old?.firstSeen ?? now, lastSeen: now,
  };
  // Skip the write when nothing but a recent timestamp would change (this runs on every app start).
  if (old && old.name === next.name && old.phone === next.phone && old.lang === next.lang && now - old.lastSeen < 60000) return;
  setDb({ customers: old ? db.customers.map((x) => (x.uid === c.uid ? next : x)) : [...db.customers, next] });
}

// ---- couriers (admin panel, remote mode) -------------------------------------
export const saveCourier = async (id: string, data: Partial<Courier>) => (await remote!).saveCourier(id, data);
export const deleteCourier = async (id: string) => (await remote!).deleteCourierDoc(id);
/** Admin actions on orders that only the server may write. */
export const staffAction = async <T,>(action: string, extra: object) => callApi<T>("staff", { idToken: await staffToken(), action, ...extra });
