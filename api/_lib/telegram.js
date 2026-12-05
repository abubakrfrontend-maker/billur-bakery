// Telegram side of the API: checking who opened the mini app, and sending messages as the bot.
import crypto from "node:crypto";

/**
 * Verifies Telegram.WebApp.initData (signed by Telegram with the bot token) and returns the user.
 * Throws when the signature is wrong or the data is older than `maxAge` seconds.
 */
export function verifyInitData(initData, botToken, maxAge = 86400) {
  const params = new URLSearchParams(String(initData || ""));
  const hash = params.get("hash");
  if (!hash) throw new Error("no hash");
  params.delete("hash");
  const check = [...params.entries()].map(([k, v]) => `${k}=${v}`).sort().join("\n");
  const secret = crypto.createHmac("sha256", "WebAppData").update(botToken).digest();
  const calc = crypto.createHmac("sha256", secret).update(check).digest();
  const given = Buffer.from(hash, "hex");
  if (given.length !== calc.length || !crypto.timingSafeEqual(given, calc)) throw new Error("bad signature");
  const age = Math.floor(Date.now() / 1000) - Number(params.get("auth_date") || 0);
  if (!(age >= -300 && age <= maxAge)) throw new Error("expired");
  const user = JSON.parse(params.get("user") || "null");
  if (!user?.id) throw new Error("no user");
  return user; // { id, first_name, last_name?, username?, language_code? }
}

/** Sends a message as the bot. Returns false instead of throwing: a blocked bot must not break an order. */
export async function sendMessage(chatId, text, extra = {}) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${process.env.BOT_TOKEN}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML", disable_web_page_preview: true, ...extra }),
    });
    if (!r.ok) console.warn("[telegram] sendMessage", chatId, r.status, (await r.text()).slice(0, 200));
    return r.ok;
  } catch (e) {
    console.warn("[telegram] sendMessage failed", chatId, String(e));
    return false;
  }
}

/** Chats that get staff notifications: one group (ADMIN_CHAT_ID) or each person in ADMIN_IDS. */
export function staffChats() {
  const ids = (v) => String(v || "").split(",").map((x) => x.trim()).filter((x) => /^-?\d+$/.test(x));
  const group = ids(process.env.ADMIN_CHAT_ID);
  return group.length ? group : ids(process.env.ADMIN_IDS);
}

/** Any Bot API method. Returns the result, or null when Telegram refused (logged). */
export async function tgApi(method, body = {}) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${process.env.BOT_TOKEN}/${method}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const d = await r.json();
    if (!d.ok) console.warn("[telegram]", method, d.description);
    return d.ok ? d.result : null;
  } catch (e) {
    console.warn("[telegram]", method, String(e));
    return null;
  }
}

/** Secret Telegram sends back with every webhook call (derived from the bot token, so no extra setting). */
export const webhookSecret = () => crypto.createHash("sha256").update("billur-webhook:" + process.env.BOT_TOKEN).digest("hex").slice(0, 48);
