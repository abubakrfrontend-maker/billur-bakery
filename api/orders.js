// POST /api/orders  { initData, order: { lines:[{id,opt,qty}], mode, place, time, name, phone, comment, pay, promo } }
//   ->  { order }      or  { error: "closed" | "empty" | "min" | "address" | "contact" | ... }
// Prices, discount and delivery are computed here from the catalogue; the client only says what it wants.
import crypto from "node:crypto";
import { getDoc, nextCounter, setDoc } from "./_lib/google.js";
import { sendMessage, staffChats, verifyInitData } from "./_lib/telegram.js";
import { OrderError, priceOrder } from "./_lib/shop.js";
import { customerOrderText, staffOrderText } from "./_lib/texts.js";
import { fail, requirePost, safe, str } from "./_lib/http.js";

export default safe("orders", async (req, res) => {
  if (!requirePost(req, res)) return;
  if (!process.env.BOT_TOKEN) return fail(res, 500, "setup");
  let user;
  try { user = verifyInitData(req.body?.initData, process.env.BOT_TOKEN); } catch { return fail(res, 401, "telegram"); }
  const uid = String(user.id);
  const input = req.body?.order || {};

  const name = str(input.name, 60), phone = str(input.phone, 24);
  if (name.length < 2 || phone.replace(/\D/g, "").length < 9) return fail(res, 400, "contact");

  let priced;
  try { priced = await priceOrder(uid, input); } catch (e) {
    if (e instanceof OrderError) return res.status(400).json({ error: e.code, ...e.data });
    throw e;
  }

  const at = Date.now();
  const order = {
    id: crypto.randomBytes(10).toString("hex"),
    no: 1000 + (await nextCounter("counters/orders")),
    at, uid, ...priced.order,
    time: /^\d{2}:\d{2}$/.test(input.time) ? input.time : "asap",
    name, phone, comment: str(input.comment, 300), pay: input.pay === "card" ? "card" : "cash",
    status: "new", history: [{ st: "new", at }],
  };
  await setDoc("orders/" + order.id, order);

  const customer = await getDoc("customers/" + uid);
  await setDoc("customers/" + uid, { uid, name, phone, lastSeen: at, firstSeen: customer?.firstSeen || at, lang: customer?.lang || "uz" }, true);

  // Messages must never fail the order: it is already saved.
  const kb = /^https:\/\//.test(process.env.ADMIN_PANEL_URL || "")
    ? { reply_markup: { inline_keyboard: [[{ text: "Admin panelni ochish", url: process.env.ADMIN_PANEL_URL }]] } } : {};
  await Promise.all([
    ...staffChats().map((chat) => sendMessage(chat, staffOrderText(order, priced.placeText), kb)),
    sendMessage(uid, customerOrderText(customer?.lang || "uz", order)),
  ]);
  res.status(200).json({ order });
});
