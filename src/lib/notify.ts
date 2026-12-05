// Tells the bot about a new order or a status change, so it can message the staff and the customer.
// Design phase: the bot runs on this computer and listens on VITE_BOT_API (see bot/.env.example).
// Backend phase: this becomes a call to the server API, which checks who is asking.
import type { Order } from "./db";
import { getDb, getProduct, optionOf } from "./db";

const API = import.meta.env.VITE_BOT_API as string | undefined;

export function notifyBot(kind: "order" | "status", o: Order) {
  if (!API) return;
  const lines = o.lines.map((l) => {
    const p = getProduct(l.id);
    const opt = p?.opts ? optionOf(p, l.opt)?.name : undefined;
    return { name: p?.name ?? { uz: l.id, ru: l.id }, opt, qty: l.qty, price: l.price };
  });
  // For pickup the order stores the branch id: send the readable name and address instead.
  const b = o.mode === "pickup" ? getDb().branches.find((x) => x.id === o.place) : undefined;
  const place = b ? `${b.name.uz}, ${b.addr.uz}` : o.place;
  fetch(`${API}/${kind}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...o, lines, place }),
  }).catch(() => { /* the bot is not running: the order itself is saved anyway */ });
}
