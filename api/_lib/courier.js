// Courier rules on the server (adapted from the MUSA shop's api/_lib/courier-staff.ts and actions/courier.ts).
//
// A courier is a document couriers/{telegramId} created by staff in the admin panel. The courier opens the
// same mini app; /api/auth tells it "this person is a courier" and it shows the courier screens.
// Order flow for delivery: new → cooking (staff accepted: couriers are notified) → way (a courier took it)
// → done (the courier delivered). Cash orders then wait in the courier's hands until staff confirm the handover.
import { getDoc, queryEqual } from "./google.js";
import { sendMessage, staffChats } from "./telegram.js";
import { money } from "./texts.js";

const esc = (s) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
const TASHKENT = 5 * 3600 * 1000, DAY = 86400000;
export const tashkentMidnight = (now = Date.now()) => { const local = now + TASHKENT; return local - (local % DAY) - TASHKENT; };
/** A shift switched on yesterday is over: it closes itself at midnight Tashkent time. */
export const shiftActive = (c, now = Date.now()) => c?.onShift === true && Number(c.shiftSince) >= tashkentMidnight(now);

/** The active courier record for a Telegram user, or null. */
export async function courierFor(uid) {
  const c = await getDoc("couriers/" + uid);
  return c && c.active !== false ? { ...c, id: String(uid) } : null;
}

export function distanceKm(a, b) {
  const rad = Math.PI / 180, dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}
/** Minutes to the door: city roads are ~1.4× the straight line, 25 km/h, +5 min to park and climb; 10–180. */
export function etaMinutes(from, to, stopsBefore = 0) {
  if (!from || !to || !Number.isFinite(from.lat) || !Number.isFinite(to.lat)) return null;
  return Math.min(180, Math.max(10, Math.round((distanceKm(from, to) * 1.4 * 60) / 25 + 5 + stopsBefore * 6)));
}
/** A location the app sent, if it looks real. */
export function pointOf(body) {
  const lat = Number(body?.lat), lng = Number(body?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return null;
  return { lat, lng };
}
export const LOCATION_FRESH_MS = 10 * 60000;

/** Short order summary for courier messages. */
export function orderSummary(o) {
  const lines = o.lines.map((l) => `• ${l.qty} × ${esc(l.name?.uz || l.id)}${l.optName ? ` (${esc(l.optName.uz)})` : ""}`).join("\n");
  const who = o.recipient ? `🎁 ${esc(o.recipient.name)}, ${esc(o.recipient.phone)}` : `👤 ${esc(o.name)}, ${esc(o.phone)}`;
  return `${lines}\n\n🚚 ${esc(o.place)}\n${who}\n💳 ${o.pay === "cash" ? `naqd: <b>${money(o.total)} soʻm</b>` : "karta (terminal)"}`;
}

const appButton = (base, text = "🛵 Ilovada ochish") => ({ reply_markup: { inline_keyboard: [[{ text, web_app: { url: base } }]] } });

/**
 * A delivery order became ready (staff accepted it): tell the couriers.
 * An assigned order goes to that courier only; otherwise to every courier on shift.
 * Never throws: a message that did not go out must not undo the status change.
 */
export async function dispatchToCouriers(o, base) {
  try {
    if (o.mode !== "delivery") return 0;
    let targets;
    if (o.courierId) targets = [o.courierId];
    else {
      const all = await queryEqual("couriers", "active", true, 200);
      targets = all.filter((c) => shiftActive(c)).map((c) => c._id);
    }
    const text = (o.courierId ? `🛵 <b>Sizga buyurtma №${o.no} biriktirildi</b>` : `🛵 <b>Yangi buyurtma №${o.no}</b> — yetkazishga tayyor`) + "\n\n" + orderSummary(o);
    const sent = await Promise.all(targets.map((id) => sendMessage(id, text, appButton(base))));
    return sent.filter(Boolean).length;
  } catch (e) {
    console.error("[courier] dispatch failed", e);
    return 0;
  }
}

export const PROBLEMS = {
  no_answer: "📵 Mijoz javob bermayapti",
  no_address: "🗺 Manzil topilmadi",
  refused: "✋ Mijoz buyurtmani rad etdi",
};
export async function notifyStaffProblem(o, courier, code, note) {
  const text = `⚠️ <b>Buyurtma №${o.no}</b>: ${PROBLEMS[code]}\n🛵 ${esc(courier.name)}${courier.phone ? ", " + esc(courier.phone) : ""}\n🚚 ${esc(o.place)}` + (note ? `\n💬 ${esc(note)}` : "");
  await Promise.all(staffChats().map((chat) => sendMessage(chat, text)));
}
