// Order rules on the server. The mini app shows the same numbers (src/lib/store.ts → totals),
// but only what is computed here is saved: prices and discounts never come from the client.
import { getDoc, queryEqual } from "./google.js";

export const STEPS = ["new", "cooking", "way", "done"];
const items = async (key) => (await getDoc("shop/" + key))?.items || [];

/** Tashkent time (UTC+5): 0 = Sunday ... 6 = Saturday. */
const tashkentDay = () => new Date(Date.now() + 5 * 3600 * 1000).getUTCDay();

export class OrderError extends Error {
  constructor(code, data) { super(code); this.code = code; this.data = data; }
}

/**
 * Builds the order from what the customer chose: [{ id, opt, qty }], mode, promo code.
 * Throws OrderError with a code the mini app translates: closed, empty, min, promo.
 */
export async function priceOrder(uid, input) {
  const [settings, products, promos, branches] = await Promise.all([getDoc("shop/settings"), items("products"), items("promos"), items("branches")]);
  if (!settings) throw new OrderError("setup");
  if (settings.open === false) throw new OrderError("closed");

  const lines = [];
  for (const l of Array.isArray(input.lines) ? input.lines.slice(0, 60) : []) {
    const p = products.find((x) => x.id === l.id);
    const qty = Math.floor(Number(l.qty));
    if (!p || p.active === false || !(qty >= 1 && qty <= 99)) continue;
    const opt = p.opts?.length ? p.opts.find((o) => o.id === l.opt) || p.opts[0] : null;
    lines.push({ id: p.id, opt: opt ? opt.id : "", qty, price: opt ? opt.price : p.price, name: p.name, optName: opt ? opt.name : null });
  }
  if (!lines.length) throw new OrderError("empty");

  const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0);
  if (subtotal < (settings.minOrder || 0)) throw new OrderError("min", { min: settings.minOrder });

  const mode = input.mode === "pickup" ? "pickup" : "delivery";
  let promo = null;
  const code = String(input.promo || "").trim().toUpperCase();
  if (code) {
    const p = promos.find((x) => x.code === code && x.active !== false);
    const day = tashkentDay();
    const usedBefore = p?.firstOrderOnly ? (await queryEqual("orders", "uid", uid, 30)).some((o) => o.status !== "cancelled") : false;
    const ok = p && subtotal >= (p.minTotal || 0) && (!p.weekendOnly || day === 0 || day === 6) && !usedBefore;
    if (ok) promo = p; // an invalid code is dropped silently: the mini app has already told the customer why
  }
  const discount = promo?.kind === "percent" ? Math.round((subtotal * promo.value) / 100 / 100) * 100 : 0;
  const free = mode === "pickup" || subtotal >= (settings.freeDeliveryFrom ?? Infinity) || promo?.kind === "delivery";
  const delivery = free ? 0 : settings.deliveryFee || 0;

  const branch = mode === "pickup" ? branches.find((b) => b.id === input.place) || branches[0] : null;
  if (mode === "pickup" && !branch) throw new OrderError("setup");
  const place = mode === "pickup" ? branch.id : String(input.place || "").trim().slice(0, 300);
  if (!place) throw new OrderError("address");

  return {
    order: { lines, mode, place, subtotal, discount, delivery, total: subtotal - discount + delivery, promo: promo ? promo.code : "" },
    placeText: branch ? `${branch.name.uz}, ${branch.addr.uz}` : place,
  };
}

/** Is this Firebase user one of the staff (a document in the "staff" collection)? */
export const isStaff = async (firebaseUid) => Boolean(await getDoc("staff/" + firebaseUid));
