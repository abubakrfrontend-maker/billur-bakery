// Firestore side of the database (used only when src/config/firebase.ts has a config).
// Loaded with a dynamic import, so the design-phase build does not carry the Firebase SDK.
import { initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged, signInWithCustomToken, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { collection, doc, getDoc, initializeFirestore, limit, onSnapshot, orderBy, query, setDoc, where, writeBatch } from "firebase/firestore";
import { firebaseConfig } from "../config/firebase";

const app = initializeApp(firebaseConfig!);
// Optional fields (old price, badge) are simply absent: Firestore must not reject `undefined`.
const fs = initializeFirestore(app, { ignoreUndefinedProperties: true });
const auth = getAuth(app);

export const SHOP_KEYS = ["settings", "categories", "products", "slides", "promos", "branches"] as const;
export type ShopKey = (typeof SHOP_KEYS)[number];

/** Live catalogue: calls `onData` for every shop document, `onReady` once all six have answered. */
export function watchShop(onData: (key: ShopKey, value: unknown) => void, onReady: () => void, onError: (e: Error) => void) {
  const seen = new Set<ShopKey>();
  SHOP_KEYS.forEach((key) => onSnapshot(doc(fs, "shop", key), (snap) => {
    if (snap.exists()) onData(key, key === "settings" ? snap.data() : (snap.data().items ?? []));
    seen.add(key);
    if (seen.size === SHOP_KEYS.length) onReady();
  }, onError));
}
export const writeShop = (key: ShopKey, value: unknown) =>
  setDoc(doc(fs, "shop", key), key === "settings" ? (value as object) : { items: value });

/** First set-up: writes the whole sample catalogue in one batch. */
export async function seedShop(data: Record<ShopKey, unknown>) {
  const batch = writeBatch(fs);
  SHOP_KEYS.forEach((key) => batch.set(doc(fs, "shop", key), key === "settings" ? (data.settings as object) : { items: data[key] }));
  await batch.commit();
}

// ---- server API ----
export async function api<T>(path: string, body: object): Promise<T> {
  const r = await fetch("/api/" + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || "server"), { data });
  return data as T;
}

// ---- customer (Telegram) ----
/** Proves who we are to the server with Telegram's signed initData and signs in to Firebase. */
export async function signInTelegram(initData: string) {
  const { token, uid, courier } = await api<{ token: string; uid: string; courier?: boolean }>("auth", { initData });
  await signInWithCustomToken(auth, token);
  return { uid, courier: courier === true };
}
export const watchMyOrders = (uid: string, cb: (orders: unknown[]) => void, onError: (e: Error) => void) =>
  onSnapshot(query(collection(fs, "orders"), where("uid", "==", uid), limit(100)), (s) => cb(s.docs.map((d) => d.data())), onError);

// ---- staff (admin panel) ----
export type StaffState = "loading" | "in" | "out";
/** Signed-in state of the admin panel. "in" only when the account also has a /staff record. */
export function watchStaff(cb: (state: StaffState, email: string) => void) {
  return onAuthStateChanged(auth, async (user) => {
    if (!user) return cb("out", "");
    try {
      const ok = (await getDoc(doc(fs, "staff", user.uid))).exists();
      if (!ok) await signOut(auth);
      cb(ok ? "in" : "out", user.email ?? "");
    } catch { cb("out", ""); }
  });
}
export async function staffSignIn(email: string, password: string) {
  const { user } = await signInWithEmailAndPassword(auth, email, password);
  if (!(await getDoc(doc(fs, "staff", user.uid))).exists()) { await signOut(auth); throw new Error("not-staff"); }
}
export const staffSignOut = () => signOut(auth);
export const idToken = async () => (await auth.currentUser?.getIdToken()) ?? "";
export const watchAllOrders = (cb: (orders: unknown[]) => void, onError: (e: Error) => void) =>
  onSnapshot(query(collection(fs, "orders"), orderBy("at", "desc"), limit(500)), (s) => cb(s.docs.map((d) => d.data())), onError);
/** One read of every order since `from` (analytics: the live list keeps only the newest 500). */
export const fetchOrdersSince = async (from: number) => {
  const { getDocs } = await import("firebase/firestore");
  return (await getDocs(query(collection(fs, "orders"), where("at", ">=", from), orderBy("at", "desc")))).docs.map((d) => d.data());
};
export const watchCouriers = (cb: (rows: unknown[]) => void, onError: (e: Error) => void) =>
  onSnapshot(collection(fs, "couriers"), (s) => cb(s.docs.map((d) => ({ ...d.data(), id: d.id }))), onError);
/** Staff edit courier records directly (allowed by firestore.rules); shift and location come from the server. */
export const saveCourier = (id: string, data: object) => setDoc(doc(fs, "couriers", id), data, { merge: true });
export const deleteCourierDoc = async (id: string) => { const { deleteDoc } = await import("firebase/firestore"); await deleteDoc(doc(fs, "couriers", id)); };
export const watchCustomers = (cb: (rows: unknown[]) => void, onError: (e: Error) => void) =>
  onSnapshot(query(collection(fs, "customers"), limit(2000)), (s) => cb(s.docs.map((d) => d.data())), onError);

/** Stores an uploaded picture (a data URL) and returns the address the app shows it from. */
export async function uploadImage(dataUrl: string) {
  const m = /^data:(image\/\w+);base64,(.+)$/.exec(dataUrl);
  if (!m) return dataUrl;
  const id = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
  await setDoc(doc(fs, "media", id), { type: m[1], data: m[2], at: Date.now() });
  return "/api/media?id=" + id;
}
