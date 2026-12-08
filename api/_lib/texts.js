// Order messages sent through the bot (same wording as bot/texts.py).
const esc = (s) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
export const money = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

const T = {
  uz: { order: "Buyurtma", total: "Jami", sum: "soʻm", received: "Buyurtmangiz qabul qilindi!", willTell: "Holati oʻzgarsa, shu yerga xabar beramiz.", status: "Holati",
    st_new: "🆕 Qabul qilindi", st_cooking: "👩‍🍳 Tayyorlanmoqda", st_way: "🚚 Yoʻlda", st_ready: "🛍 Olib ketishga tayyor", st_done: "✅ Yetkazildi", st_given: "✅ Topshirildi", st_cancelled: "❌ Bekor qilindi" },
  ru: { order: "Заказ", total: "Итого", sum: "сум", received: "Ваш заказ принят!", willTell: "Сообщим сюда, когда статус изменится.", status: "Статус",
    st_new: "🆕 Принят", st_cooking: "👩‍🍳 Готовится", st_way: "🚚 В пути", st_ready: "🛍 Готов к выдаче", st_done: "✅ Доставлен", st_given: "✅ Выдан", st_cancelled: "❌ Отменён" },
};
const t = (lang) => T[lang] || T.uz;

export function statusText(lang, o) {
  const pickup = o.mode === "pickup";
  const key = o.status === "way" && pickup ? "st_ready" : o.status === "done" && pickup ? "st_given" : "st_" + o.status;
  return t(lang)[key];
}
const lines = (lang, o) => o.lines.map((l) => `• ${l.qty} × ${esc(l.name?.[lang] || l.name?.uz || l.id)}${l.optName ? ` (${esc(l.optName[lang] || l.optName.uz)})` : ""} — ${money(l.price * l.qty)}`).join("\n");

export const customerOrderText = (lang, o) =>
  `<b>${t(lang).received}</b>\n\n<b>${t(lang).order} №${o.no}</b>\n${lines(lang, o)}\n<b>${t(lang).total}: ${money(o.total)} ${t(lang).sum}</b>` +
  (o.gift ? `\n\n🎁 ${lang === "ru" ? "Подарок по карте лояльности" : "Sodiqlik kartasi sovgʻasi"}: <b>${esc(o.gift[lang] || o.gift.uz)}</b>` : "") + `\n\n${t(lang).willTell}`;
export const customerStatusText = (lang, o) => `<b>${t(lang).order} №${o.no}</b>\n${t(lang).status}: ${statusText(lang, o)}`;

/** New order for the staff chat (always Uzbek). `placeText` is the address or the branch name. */
export function staffOrderText(o, placeText) {
  const delivery = o.mode === "delivery";
  const rows = [
    `🆕 <b>Yangi buyurtma №${o.no}</b>`, "", lines("uz", o), "",
    `<b>Jami: ${money(o.total)} soʻm</b>` + (o.discount ? ` (chegirma ${money(o.discount)}, ${esc(o.promo)})` : o.promo ? ` (${esc(o.promo)})` : ""),
    `💳 Toʻlov: ${o.pay === "cash" ? "naqd" : "karta (terminal)"}`, "",
    `👤 ${esc(o.name)}, ${esc(o.phone)}`,
    `${delivery ? "🚚" : "🛍"} ${esc(placeText)}`,
    `🕒 ${o.time === "asap" ? "imkon qadar tez" : "bugun, " + esc(o.time)}`,
  ];
  if (o.recipient) rows.push(`🎁 Qabul qiladi: <b>${esc(o.recipient.name)}</b>, ${esc(o.recipient.phone)}`);
  if (o.comment) rows.push(`💬 ${esc(o.comment)}`);
  if (o.gift) rows.push("", `🎁 <b>Sodiqlik sovgʻasi:</b> ${esc(o.gift.uz)} qoʻshing (mijozning ${o.gift.no}-buyurtmasi)`);
  return rows.join("\n");
}
export const staffCancelText = (o) => `❌ <b>Buyurtma №${o.no} bekor qilindi</b> (mijoz tomonidan)\n👤 ${esc(o.name)}, ${esc(o.phone)}`;

// ---- courier events, to the customer ----
const C = {
  uz: { way: (o, eta) => `🛵 <b>Buyurtma №${o.no} yoʻlda!</b>\nKuryer: ${esc(o.courierName)}${o.courierPhone ? `, ${esc(o.courierPhone)}` : ""}${eta ? `\nTaxminan <b>${eta} daqiqada</b> yetib boradi.` : ""}`,
    arrived: (o) => `📍 <b>Kuryer eshik oldida!</b>\nBuyurtma №${o.no} ni kutib oling.`,
    callMe: (o) => `📞 <b>Kuryer sizga qoʻngʻiroq qilyapti</b>\nBuyurtma №${o.no} boʻyicha, iltimos, telefonga javob bering.` },
  ru: { way: (o, eta) => `🛵 <b>Заказ №${o.no} в пути!</b>\nКурьер: ${esc(o.courierName)}${o.courierPhone ? `, ${esc(o.courierPhone)}` : ""}${eta ? `\nПриедет примерно через <b>${eta} мин</b>.` : ""}`,
    arrived: (o) => `📍 <b>Курьер у двери!</b>\nВстречайте заказ №${o.no}.`,
    callMe: (o) => `📞 <b>Курьер звонит вам</b>\nПо заказу №${o.no} — пожалуйста, ответьте на звонок.` },
};
export const courierWayText = (lang, o, eta) => (C[lang] || C.uz).way(o, eta);
export const courierArrivedText = (lang, o) => (C[lang] || C.uz).arrived(o);
export const courierCallMeText = (lang, o) => (C[lang] || C.uz).callMe(o);
