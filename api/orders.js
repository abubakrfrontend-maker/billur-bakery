// POST /api/orders  { initData, order: { lines:[{id,opt,qty}], mode, place, time, name, phone, comment, pay, promo } }
//   ->  { order }      or  { error: "closed" | "empty" | "min" | "address" | "contact" | ... }
// Prices, discount and delivery are computed here from the catalogue; the client only says what it wants.
import crypto from "node:crypto";
import { getDoc, nextCounter, queryEqual, setDoc } from "./_lib/google.js";
import { sendMessage, staffChats, verifyInitData } from "./_lib/telegram.js";
import { OrderError, priceOrder } from "./_lib/shop.js";
import { customerOrderText, staffOrderText } from "./_lib/texts.js";
import { fail, requirePost, safe, str } from "./_lib/http.js";
import { inTashkent } from "./_lib/zone.js";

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

  // Optional: the point picked on the map (must be inside Uzbekistan) and a different recipient.
  const lat = Number(input.lat), lng = Number(input.lng);
  const point = priced.order.mode === "delivery" && lat >= 37.1 && lat <= 45.6 && lng >= 55.9 && lng <= 73.2
    ? { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 } : {};
  // Delivery works only inside Tashkent city for now (the mini app already stops this; old app versions may not).
  if (point.lat !== undefined && !inTashkent(point.lat, point.lng)) return fail(res, 400, "zone");
  const rName = str(input.recipient?.name, 60), rPhone = str(input.recipient?.phone, 24);
  const recipient = rName.length >= 2 && rPhone.replace(/\D/g, "").length >= 9 ? { name: rName, phone: rPhone } : null;

  // Loyalty card: every N-th delivered order comes with a gift; the staff message says so.
  const settings = (await getDoc("shop/settings")) || {};
  const every = Number(settings.loyaltyEvery) || 0;
  let gift = null;
  if (every > 1 && settings.loyaltyGift?.uz) {
    const done = (await queryEqual("orders", "uid", uid, 500)).filter((o) => o.status === "done").length;
    if ((done + 1) % every === 0) gift = { uz: settings.loyaltyGift.uz, ru: settings.loyaltyGift.ru || settings.loyaltyGift.uz, no: done + 1 };
  }

  const at = Date.now();
  const order = {
    id: crypto.randomBytes(10).toString("hex"),
    no: 1000 + (await nextCounter("counters/orders")),
    at, uid, ...priced.order,
    time: /^\d{2}:\d{2}$/.test(input.time) ? input.time : "asap",
    name, phone, comment: str(input.comment, 300), pay: input.pay === "card" ? "card" : "cash", ...point, recipient,
    status: "new", history: [{ st: "new", at }], ...(gift ? { gift } : {}),
  };
  await setDoc("orders/" + order.id, order);

  const customer = await getDoc("customers/" + uid);
  await setDoc("customers/" + uid, { uid, name, phone, lastSeen: at, firstSeen: customer?.firstSeen || at, lang: customer?.lang || "uz" }, true);

  // Messages must never fail the order: it is already saved.
  const rows = [];
  if (order.lat !== undefined) rows.push([
    { text: "📍 Yandex xarita", url: `https://yandex.uz/maps/?pt=${order.lng},${order.lat}&z=17&l=map` },
    { text: "📍 Google", url: `https://www.google.com/maps/search/?api=1&query=${order.lat},${order.lng}` },
  ]);
  if (/^https:\/\//.test(process.env.ADMIN_PANEL_URL || "")) rows.push([{ text: "Admin panelni ochish", url: process.env.ADMIN_PANEL_URL }]);
  const kb = rows.length ? { reply_markup: { inline_keyboard: rows } } : {};
  await Promise.all([
    ...staffChats().map((chat) => sendMessage(chat, staffOrderText(order, priced.placeText), kb)),
    sendMessage(uid, customerOrderText(customer?.lang || "uz", order)),
  ]);
  res.status(200).json({ order });
});
