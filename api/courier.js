// POST /api/courier  { initData, action, ... }   the courier screens of the mini app
// (adapted from the MUSA shop's api/courier.ts and api/_lib/actions/courier.ts).
//
// Who: Telegram's signed initData → couriers/{telegramId}, checked on every call, so a courier
// switched off in the admin panel is refused at once.
//   overview          lists (available / active / done today / recent), stats, cash, shift
//   shift {on}        start or end the shift (only couriers on shift get "new order" messages)
//   take {id,lat,lng} claim a ready order (one winner if two couriers press at once)
//   arrived {id}      "at the door": the customer gets a message
//   deliver {id}      delivered; cash stays "held" by the courier until the handover is confirmed
//   problem {id,code} no answer / address not found / refused: staff are told, "no answer" also messages the customer
//   location {lat,lng} while on shift: kept for the admin map and copied to active orders for the customer's map
//   cash              "I handed the cash in": held → pending, staff confirm it in the admin panel
import { getDoc, getDocMeta, queryEqual, setDoc, updateIf } from "./_lib/google.js";
import { sendMessage, staffChats, verifyInitData } from "./_lib/telegram.js";
import { PROBLEMS, courierFor, etaMinutes, notifyStaffProblem, pointOf, shiftActive, tashkentMidnight, LOCATION_FRESH_MS } from "./_lib/courier.js";
import { courierArrivedText, courierCallMeText, courierWayText, customerStatusText, money } from "./_lib/texts.js";
import { fail, requirePost, safe, str } from "./_lib/http.js";
import { askRating } from "./_lib/rating.js";

const DAY = 86400000;
const langOf = async (uid) => ((await getDoc("customers/" + uid))?.lang === "ru" ? "ru" : "uz");
const tellCustomer = async (o, text) => { if (/^\d+$/.test(String(o.uid))) await sendMessage(o.uid, text(await langOf(o.uid))); };

/** What the courier app needs of an order (no internal fields). */
const present = (o, me) => ({
  id: o.id, no: o.no, at: o.at, status: o.status, mode: o.mode, place: o.place, lat: o.lat ?? null, lng: o.lng ?? null,
  name: o.name, phone: o.phone, recipient: o.recipient ?? null, comment: o.comment || "", time: o.time, pay: o.pay,
  total: o.total, lines: o.lines.map((l) => ({ id: l.id, qty: l.qty, price: l.price, name: l.name, optName: l.optName ?? null })),
  assignedToMe: o.courierId === me, takenAt: o.takenAt ?? null, arrivedAt: o.arrivedAt ?? null, deliveredAt: o.deliveredAt ?? null,
  cashStatus: o.cashStatus ?? null, problems: (o.problems || []).map((p) => p.code),
});

/** Re-reads, checks and writes with a precondition; retries a couple of times if the order changed meanwhile. */
async function change(id, decide) {
  for (let i = 0; i < 3; i++) {
    const doc = await getDocMeta("orders/" + id);
    if (!doc) return { outcome: "not_found" };
    const r = decide(doc.data);
    if (!r.patch) return { outcome: r.outcome, order: doc.data };
    if (await updateIf("orders/" + id, r.patch, doc.updateTime)) return { outcome: r.outcome, order: { ...doc.data, ...r.patch } };
  }
  return { outcome: "busy" };
}

export default safe("courier", async (req, res) => {
  if (!requirePost(req, res)) return;
  let uid;
  try { uid = String(verifyInitData(req.body?.initData, process.env.BOT_TOKEN).id); } catch { return fail(res, 401, "telegram"); }
  const me = await courierFor(uid);
  if (!me) return fail(res, 403, "not_courier");
  const body = req.body || {};
  const id = str(body.id, 40);
  const now = Date.now();
  const by = { courierId: uid, courierName: me.name };

  switch (body.action) {
    case "overview": {
      const [ready, mine] = await Promise.all([queryEqual("orders", "status", "cooking", 200), queryEqual("orders", "courierId", uid, 300)]);
      const available = ready.filter((o) => o.mode === "delivery" && (!o.courierId || o.courierId === uid)).sort((a, b) => a.at - b.at);
      const active = mine.filter((o) => o.status === "way").sort((a, b) => a.takenAt - b.takenAt);
      const delivered = mine.filter((o) => o.status === "done").sort((a, b) => (b.deliveredAt || 0) - (a.deliveredAt || 0));
      const t0 = tashkentMidnight(now);
      const bucket = (since) => delivered.filter((o) => (o.deliveredAt || 0) >= since)
        .reduce((s, o) => ({ count: s.count + 1, cash: s.cash + (o.pay === "cash" ? o.total : 0), card: s.card + (o.pay === "cash" ? 0 : o.total) }), { count: 0, cash: 0, card: 0 });
      const sum = (st) => mine.filter((o) => o.cashStatus === st).reduce((s, o) => ({ count: s.count + 1, amount: s.amount + o.total }), { count: 0, amount: 0 });
      return res.status(200).json({
        profile: { id: uid, name: me.name, phone: me.phone || "", onShift: shiftActive(me), locationAt: me.loc?.at ?? null },
        available: available.map((o) => present(o, uid)), active: active.map((o) => present(o, uid)),
        done: delivered.filter((o) => (o.deliveredAt || 0) >= t0).map((o) => present(o, uid)),
        recent: delivered.slice(0, 30).map((o) => present(o, uid)),
        stats: { today: bucket(t0), week: bucket(t0 - 6 * DAY), month: bucket(t0 - 29 * DAY), total: delivered.length },
        cash: { held: sum("held"), pending: sum("pending") },
        serverTime: now,
      });
    }

    case "shift": {
      const on = body.on === true;
      await setDoc("couriers/" + uid, on ? { onShift: true, shiftSince: now } : { onShift: false, shiftEndedAt: now }, true);
      return res.status(200).json({ onShift: on });
    }

    case "location": {
      const p = pointOf(body);
      if (!p) return fail(res, 400, "location");
      const loc = { ...p, at: now };
      await setDoc("couriers/" + uid, { loc }, true);
      // The customer's order page shows the courier on a map while the order is on its way.
      const mine = (await queryEqual("orders", "courierId", uid, 100)).filter((o) => o.status === "way");
      await Promise.all(mine.map((o) => setDoc("orders/" + o.id, { courierLoc: loc }, true)));
      return res.status(200).json({ ok: true });
    }

    case "take": {
      const from = pointOf(body) ?? (me.loc && now - me.loc.at < LOCATION_FRESH_MS ? me.loc : null);
      const others = from ? (await queryEqual("orders", "courierId", uid, 100)).filter((o) => o.status === "way" && o.id !== id).length : 0;
      let eta = null;
      const r = await change(id, (o) => {
        if (o.courierId && o.courierId !== uid) return { outcome: "taken" };
        if (o.courierId === uid && (o.status === "way" || o.status === "done")) return { outcome: "already" };
        if (o.status !== "cooking" || o.mode !== "delivery") return { outcome: "closed" };
        eta = etaMinutes(from, o.lat !== undefined ? { lat: o.lat, lng: o.lng } : null, others);
        return { outcome: "claimed", patch: {
          ...by, courierPhone: me.phone || "", status: "way", takenAt: now,
          history: [...(o.history || []), { st: "way", at: now }],
          ...(eta ? { etaAt: now + eta * 60000 } : {}), ...(from ? { courierLoc: { ...from, at: now } } : {}),
        } };
      });
      if (r.outcome === "claimed") await tellCustomer(r.order, (lang) => courierWayText(lang, r.order, eta));
      return res.status(200).json({ outcome: r.outcome, eta });
    }

    case "arrived": {
      const r = await change(id, (o) => {
        if (o.courierId !== uid) return { outcome: "not_yours" };
        if (o.status !== "way") return { outcome: "closed" };
        if (o.arrivedAt) return { outcome: "already" };
        return { outcome: "done", patch: { arrivedAt: now } };
      });
      if (r.outcome === "done") await tellCustomer(r.order, (lang) => courierArrivedText(lang, r.order));
      return res.status(200).json({ outcome: r.outcome });
    }

    case "deliver": {
      const r = await change(id, (o) => {
        if (o.courierId !== uid) return { outcome: "not_yours" };
        if (o.status === "done") return { outcome: "already" };
        if (o.status !== "way" && o.status !== "cooking") return { outcome: "closed" };
        return { outcome: "done", patch: {
          status: "done", deliveredAt: now, history: [...(o.history || []), { st: "done", at: now }],
          // Cash is now in the courier's hands until staff confirm the handover.
          ...(o.pay === "cash" ? { cashStatus: "held" } : {}),
        } };
      });
      if (r.outcome === "done") {
        await tellCustomer(r.order, (lang) => customerStatusText(lang, r.order));
        if (/^\d+$/.test(String(r.order.uid))) await askRating(r.order, await langOf(r.order.uid));
      }
      return res.status(200).json({ outcome: r.outcome });
    }

    case "problem": {
      const code = String(body.code || "");
      if (!(code in PROBLEMS)) return fail(res, 400, "problem");
      const doc = await getDoc("orders/" + id);
      if (!doc) return fail(res, 404, "order");
      const mine = doc.courierId === uid, open = !doc.courierId && doc.status === "cooking";
      if (!mine && !open) return fail(res, 403, "not_yours");
      await setDoc("orders/" + id, { problems: [...(doc.problems || []), { code, at: now, by: uid }] }, true);
      const note = str(body.note, 300);
      await notifyStaffProblem(doc, me, code, note);
      let customerNotified = false;
      if (code === "no_answer" && /^\d+$/.test(String(doc.uid))) customerNotified = await sendMessage(doc.uid, courierCallMeText(await langOf(doc.uid), doc));
      return res.status(200).json({ ok: true, customerNotified });
    }

    case "cash": {
      const held = (await queryEqual("orders", "courierId", uid, 300)).filter((o) => o.cashStatus === "held");
      if (!held.length) return res.status(200).json({ count: 0, amount: 0 });
      await Promise.all(held.map((o) => setDoc("orders/" + o.id, { cashStatus: "pending", cashHandedAt: now }, true)));
      const amount = held.reduce((s, o) => s + o.total, 0);
      await Promise.all(staffChats().map((chat) => sendMessage(chat, `💵 <b>${me.name}</b> kassaga pul topshirdi: <b>${money(amount)} soʻm</b> (${held.length} ta buyurtma).\nAdmin panel → Kuryerlar boʻlimida tasdiqlang.`)));
      return res.status(200).json({ count: held.length, amount });
    }

    default:
      return fail(res, 400, "action");
  }
});
