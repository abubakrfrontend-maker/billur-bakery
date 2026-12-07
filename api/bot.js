// POST /api/bot: Telegram webhook. The whole customer bot runs here, so no computer has to stay on.
// Telegram calls this address for every message; it is only accepted with the secret header
// (set together with the webhook by tools/bot_webhook.mjs).
//
// What it does: /start with language choice, the menu (opens the mini app), "my orders",
// contacts, phone number, /id, /panel for staff, and the star rating after delivery (_lib/rating.js). Order and status messages are sent by
// /api/orders and /api/status, not here.
import { getDoc, queryEqual, setDoc } from "./_lib/google.js";
import { tgApi, webhookSecret } from "./_lib/telegram.js";
import { money, statusText } from "./_lib/texts.js";
import { safe } from "./_lib/http.js";
import { onRate, takeFeedback } from "./_lib/rating.js";

const esc = (s) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));

const T = {
  uz: {
    welcome: "Assalomu alaykum, <b>{name}</b>!\n\n<b>{shop}</b> botiga xush kelibsiz. Bu yerda issiq non, shirin pishiriqlar va tortlarga buyurtma berasiz.\n\nMenyuni ochish uchun pastdagi tugmani bosing 👇",
    menu: "🥐 Menyu", orders: "📦 Buyurtmalarim", contact: "📞 Aloqa", lang: "🌐 Til", phone: "📱 Telefon raqamni yuborish",
    open: "🥐 Menyuni ochish", openText: "Menyuni ochish uchun tugmani bosing 👇",
    phoneSaved: "Rahmat, raqamingiz saqlandi: <b>{phone}</b>", langSet: "Til oʻzgartirildi: oʻzbekcha",
    contactText: "<b>{shop}</b>\n\n📞 {phone}\n🕒 Ish vaqti: {hours}",
    noOrders: "Sizda hali buyurtma yoʻq. Menyudan birinchi buyurtmangizni bering.", myOrders: "<b>Soʻnggi buyurtmalaringiz</b>",
    order: "Buyurtma", total: "Jami", sum: "soʻm", yourId: "Sizning Telegram ID raqamingiz: <code>{id}</code>",
    notStaff: "Bu buyruq faqat xodimlar uchun.", panel: "Admin panelni ochish", unknown: "Menyuni ochish yoki buyurtmalaringizni koʻrish uchun pastdagi tugmalardan foydalaning.",
  },
  ru: {
    welcome: "Здравствуйте, <b>{name}</b>!\n\nДобро пожаловать в бот <b>{shop}</b>. Здесь можно заказать свежий хлеб, выпечку и торты.\n\nНажмите кнопку ниже, чтобы открыть меню 👇",
    menu: "🥐 Меню", orders: "📦 Мои заказы", contact: "📞 Контакты", lang: "🌐 Язык", phone: "📱 Отправить номер телефона",
    open: "🥐 Открыть меню", openText: "Нажмите кнопку, чтобы открыть меню 👇",
    phoneSaved: "Спасибо, номер сохранён: <b>{phone}</b>", langSet: "Язык изменён: русский",
    contactText: "<b>{shop}</b>\n\n📞 {phone}\n🕒 Время работы: {hours}",
    noOrders: "У вас пока нет заказов. Сделайте первый заказ в меню.", myOrders: "<b>Ваши последние заказы</b>",
    order: "Заказ", total: "Итого", sum: "сум", yourId: "Ваш Telegram ID: <code>{id}</code>",
    notStaff: "Эта команда только для сотрудников.", panel: "Открыть админ-панель", unknown: "Чтобы открыть меню или посмотреть заказы, используйте кнопки ниже.",
  },
};
const tr = (lang, key, vars = {}) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, v), (T[lang] || T.uz)[key]);
const both = (key) => [T.uz[key], T.ru[key]];

export default safe("bot", async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  if (req.headers["x-telegram-bot-api-secret-token"] !== webhookSecret()) return res.status(401).end();
  const update = req.body || {};
  try {
    await handle(update, req);
  } catch (e) {
    console.error("[bot] update", update.update_id, e);
  }
  // Always 200: otherwise Telegram keeps re-sending the same update.
  res.status(200).json({ ok: true });
});

async function handle(u, req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const base = (process.env.MINI_APP_URL || `https://${host}/`).replace(/\/?$/, "/");
  const staff = String(process.env.ADMIN_IDS || "").split(",").map((x) => x.trim());

  // ---- language buttons ----
  if (u.callback_query) {
    const q = u.callback_query;
    if (String(q.data).startsWith("rate:")) {
      const lang = (await getDoc("customers/" + q.from.id))?.lang === "ru" ? "ru" : "uz";
      return onRate(q, lang);
    }
    const lang = q.data === "lang:ru" ? "ru" : q.data === "lang:uz" ? "uz" : null;
    if (!lang || !q.message) return tgApi("answerCallbackQuery", { callback_query_id: q.id });
    const uid = String(q.from.id);
    const before = await getDoc("customers/" + uid);
    await setDoc("customers/" + uid, { uid, lang, langSet: true, lastSeen: Date.now(), firstSeen: before?.firstSeen || Date.now(), name: before?.name || q.from.first_name || "" }, true);
    await tgApi("answerCallbackQuery", { callback_query_id: q.id, text: tr(lang, "langSet") });
    await tgApi("deleteMessage", { chat_id: q.message.chat.id, message_id: q.message.message_id });
    if (!before?.langSet) return welcome(q.message.chat.id, lang, q.from.first_name, base);
    return tgApi("sendMessage", { chat_id: q.message.chat.id, text: tr(lang, "langSet"), reply_markup: keyboard(lang) });
  }

  const m = u.message;
  if (!m || m.chat?.type !== "private" || !m.from) return; // groups and channels: not this bot's job
  const uid = String(m.from.id);
  const chat = m.chat.id;
  const me = await getDoc("customers/" + uid);
  const lang = me?.lang === "ru" ? "ru" : "uz";
  const text = (m.text || "").trim();
  const cmd = text.startsWith("/") ? text.split(/[\s@]/)[0].toLowerCase() : "";

  // ---- phone number (only the user's own contact card) ----
  if (m.contact) {
    if (String(m.contact.user_id) !== uid) return;
    const phone = m.contact.phone_number.startsWith("+") ? m.contact.phone_number : "+" + m.contact.phone_number;
    await setDoc("customers/" + uid, { uid, phone, lastSeen: Date.now(), firstSeen: me?.firstSeen || Date.now(), lang }, true);
    return tgApi("sendMessage", { chat_id: chat, text: tr(lang, "phoneSaved", { phone: esc(phone) }), parse_mode: "HTML", reply_markup: keyboard(lang) });
  }

  if (cmd === "/start") {
    await setDoc("customers/" + uid, {
      uid, name: me?.name || [m.from.first_name, m.from.last_name].filter(Boolean).join(" "), username: m.from.username || "",
      lang: me?.lang || (m.from.language_code === "ru" ? "ru" : "uz"), firstSeen: me?.firstSeen || Date.now(), lastSeen: Date.now(),
    }, true);
    if (!me?.langSet) return chooseLanguage(chat);
    await welcome(chat, lang, m.from.first_name, base);
    // A courier: the same Menu button opens the courier screens.
    if (await getDoc("couriers/" + uid).then((c) => c && c.active !== false)) {
      await tgApi("sendMessage", { chat_id: chat, parse_mode: "HTML", reply_markup: { inline_keyboard: [[{ text: "🛵 Kuryer ilovasi", web_app: { url: base } }]] },
        text: lang === "ru" ? "🛵 <b>Вы курьер.</b> Меню открывает экран курьера: включите смену, и новые заказы будут приходить сюда." : "🛵 <b>Siz kuryersiz.</b> Menyu kuryer ekranini ochadi: smenani yoqing, yangi buyurtmalar shu yerga keladi." });
    }
    return;
  }
  if (cmd === "/til" || cmd === "/lang" || both("lang").includes(text)) return chooseLanguage(chat);
  if (cmd === "/id") return tgApi("sendMessage", { chat_id: chat, text: tr(lang, "yourId", { id: uid }), parse_mode: "HTML" });
  if (cmd === "/panel") {
    if (!staff.includes(uid)) return tgApi("sendMessage", { chat_id: chat, text: tr(lang, "notStaff") });
    return tgApi("sendMessage", { chat_id: chat, text: "Admin panel", reply_markup: { inline_keyboard: [[{ text: tr(lang, "panel"), url: base + "admin" }]] } });
  }
  if (cmd === "/menyu" || cmd === "/menu" || both("menu").includes(text)) {
    return tgApi("sendMessage", { chat_id: chat, text: tr(lang, "openText"), reply_markup: openApp(lang, base) });
  }
  if (cmd === "/aloqa" || cmd === "/contact" || both("contact").includes(text)) {
    const st = (await getDoc("shop/settings")) || {};
    return tgApi("sendMessage", { chat_id: chat, parse_mode: "HTML",
      text: tr(lang, "contactText", { shop: esc(st.name || "Billur Bakery"), phone: esc(st.phone || ""), hours: esc(st.workHours || "") }) });
  }
  if (cmd === "/buyurtmalar" || cmd === "/orders" || both("orders").includes(text)) {
    const list = (await queryEqual("orders", "uid", uid, 100)).sort((a, b) => b.at - a.at).slice(0, 5);
    if (!list.length) return tgApi("sendMessage", { chat_id: chat, text: tr(lang, "noOrders"), reply_markup: openApp(lang, base) });
    const blocks = list.map((o) => [
      `<b>${tr(lang, "order")} №${o.no}</b>`,
      ...o.lines.map((l) => `• ${l.qty} × ${esc(l.name?.[lang] || l.name?.uz || l.id)}${l.optName ? ` (${esc(l.optName[lang] || l.optName.uz)})` : ""}`),
      `${tr(lang, "total")}: ${money(o.total)} ${tr(lang, "sum")}`,
      statusText(lang, o),
    ].join("\n"));
    return tgApi("sendMessage", { chat_id: chat, parse_mode: "HTML", text: tr(lang, "myOrders") + "\n\n" + blocks.join("\n\n"), reply_markup: openApp(lang, base) });
  }
  // Text after a low rating: the customer says what went wrong.
  if (!cmd && await takeFeedback(me, uid, chat, text, lang)) return;
  // Anything else: show the keyboard again (a new user may have deleted it).
  return tgApi("sendMessage", { chat_id: chat, text: tr(lang, "unknown"), reply_markup: keyboard(lang) });
}

// The menu button is a plain button that answers with an inline Mini App button: a Mini App opened
// from an inline button (or the chat menu button) gets Telegram's signed user data, which ordering needs.
const keyboard = (lang) => ({
  resize_keyboard: true,
  keyboard: [
    [{ text: tr(lang, "menu") }],
    [{ text: tr(lang, "orders") }, { text: tr(lang, "contact") }],
    [{ text: tr(lang, "phone"), request_contact: true }, { text: tr(lang, "lang") }],
  ],
});
const openApp = (lang, base) => ({ inline_keyboard: [[{ text: tr(lang, "open"), web_app: { url: base } }]] });

const chooseLanguage = (chat) => tgApi("sendMessage", {
  chat_id: chat, text: "Tilni tanlang · Выберите язык",
  reply_markup: { inline_keyboard: [[{ text: "🇺🇿 Oʻzbekcha", callback_data: "lang:uz" }, { text: "🇷🇺 Русский", callback_data: "lang:ru" }]] },
});

async function welcome(chat, lang, name, base) {
  const st = (await getDoc("shop/settings")) || {};
  await tgApi("sendMessage", { chat_id: chat, parse_mode: "HTML", reply_markup: keyboard(lang),
    text: tr(lang, "welcome", { name: esc(name || ""), shop: esc(st.name || "Billur Bakery") }) });
  return tgApi("sendMessage", { chat_id: chat, text: tr(lang, "openText"), reply_markup: openApp(lang, base) });
}
