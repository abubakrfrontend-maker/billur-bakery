// Rating after an order is finished: the bot asks for 1-5 stars right after "delivered" / "handed over".
// A low rating (1-3) asks what went wrong; the next text the customer sends is saved as the comment and
// both go to the staff chat. Everything is stored on the order: rating, ratedAt, feedback.
import { getDoc, setDoc } from "./google.js";
import { sendMessage, staffChats, tgApi } from "./telegram.js";

const esc = (s) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
const stars = (n) => "⭐".repeat(n);
const FEEDBACK_WINDOW = 2 * 3600 * 1000; // a comment is taken for two hours after a low rating

const T = {
  uz: {
    ask: (o) => `🙏 <b>Buyurtma №${o.no}</b> sizga yoqdimi?\nBaho bering, bu bizga yaxshilanishga yordam beradi.`,
    thanks: (o, n) => `Rahmat! Buyurtma №${o.no} uchun bahoingiz: ${stars(n)}`,
    why: "Afsus! Nima yoqmadi? Shu yerga bir-ikki gap yozib qoldiring, albatta koʻrib chiqamiz.",
    got: "Rahmat, fikringiz yetkazildi. Kamchilikni tuzatamiz 🙏",
    already: "Bu buyurtmaga baho berilgan",
  },
  ru: {
    ask: (o) => `🙏 Как вам <b>заказ №${o.no}</b>?\nПоставьте оценку, это помогает нам становиться лучше.`,
    thanks: (o, n) => `Спасибо! Ваша оценка заказа №${o.no}: ${stars(n)}`,
    why: "Жаль! Что не понравилось? Напишите пару слов сюда, мы обязательно разберёмся.",
    got: "Спасибо, ваш отзыв передан. Исправим 🙏",
    already: "Этот заказ уже оценён",
  },
};
const t = (lang) => T[lang] || T.uz;

/** Sends the five star buttons. Never throws: the order is already finished. */
export async function askRating(o, lang = "uz") {
  if (!/^\d+$/.test(String(o.uid)) || o.rating) return;
  const row = [1, 2, 3, 4, 5].map((n) => ({ text: n + " ⭐", callback_data: `rate:${o.id}:${n}` }));
  await sendMessage(o.uid, t(lang).ask(o), { reply_markup: { inline_keyboard: [row] } });
}

/** A star button was pressed (callback data "rate:<orderId>:<1-5>"). */
export async function onRate(q, lang) {
  const [, id, raw] = String(q.data).split(":");
  const n = Number(raw);
  const uid = String(q.from.id);
  if (!/^[a-f0-9]{8,40}$/.test(id) || !(n >= 1 && n <= 5)) return tgApi("answerCallbackQuery", { callback_query_id: q.id });
  const o = await getDoc("orders/" + id);
  if (!o || String(o.uid) !== uid || o.status !== "done") return tgApi("answerCallbackQuery", { callback_query_id: q.id });
  if (o.rating) return tgApi("answerCallbackQuery", { callback_query_id: q.id, text: t(lang).already });

  const now = Date.now();
  await setDoc("orders/" + id, { rating: n, ratedAt: now }, true);
  await tgApi("answerCallbackQuery", { callback_query_id: q.id, text: stars(n) });
  if (q.message) await tgApi("editMessageText", { chat_id: q.message.chat.id, message_id: q.message.message_id, text: t(lang).thanks(o, n), parse_mode: "HTML" });

  if (n <= 3) {
    await setDoc("customers/" + uid, { awaitFeedback: id, awaitFeedbackUntil: now + FEEDBACK_WINDOW }, true);
    await sendMessage(uid, t(lang).why);
    await Promise.all(staffChats().map((chat) => sendMessage(chat,
      `⚠️ <b>Past baho: ${stars(n)}</b>\nBuyurtma №${o.no} · ${esc(o.name)}, ${esc(o.phone)}${o.courierName ? `\nKuryer: ${esc(o.courierName)}` : ""}\nMijozdan izoh kutilmoqda.`)));
  }
}

/**
 * The customer wrote text after a low rating: save it as the order's feedback and tell the staff.
 * Returns true when the text was taken (the bot then answers nothing else).
 */
export async function takeFeedback(me, uid, chat, text, lang) {
  if (!me?.awaitFeedback || !(me.awaitFeedbackUntil > Date.now()) || !text || text.startsWith("/")) return false;
  const id = me.awaitFeedback;
  await setDoc("customers/" + uid, { awaitFeedback: "", awaitFeedbackUntil: 0 }, true);
  const o = await getDoc("orders/" + id);
  if (!o || String(o.uid) !== uid) return false;
  const feedback = text.slice(0, 500);
  await setDoc("orders/" + id, { feedback }, true);
  await sendMessage(chat, t(lang).got);
  await Promise.all(staffChats().map((c) => sendMessage(c,
    `💬 <b>Mijoz izohi</b> · buyurtma №${o.no} (${stars(o.rating || 0)})\n${esc(o.name)}, ${esc(o.phone)}\n\n«${esc(feedback)}»`)));
  return true;
}
