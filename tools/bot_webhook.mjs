// Connects the bot to Vercel (webhook) or back to a computer (polling).
//   node tools/bot_webhook.mjs set https://billur-bakery.vercel.app   webhook + chat menu button that opens the Mini App
//   node tools/bot_webhook.mjs info                                   current webhook state
//   node tools/bot_webhook.mjs delete                                 before running bot/bot.py on a computer or server
// Reads BOT_TOKEN from bot/.env. Vercel must have the same BOT_TOKEN (the secret header is derived from it).
import { readFileSync } from "node:fs";
process.env.BOT_TOKEN = readFileSync("bot/.env", "utf8").match(/^BOT_TOKEN=(.+)$/m)[1].trim();
const { webhookSecret } = await import("../api/_lib/telegram.js");
const api = async (method, body = {}) => {
  const r = await fetch(`https://api.telegram.org/bot${process.env.BOT_TOKEN}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return r.json();
};
const [cmd, site] = process.argv.slice(2);
if (cmd === "set") {
  const base = String(site || "").replace(/\/$/, "");
  if (!/^https:\/\//.test(base)) { console.error("Sayt manzili https:// bilan boshlanishi kerak"); process.exit(1); }
  const w = await api("setWebhook", { url: base + "/api/bot", secret_token: webhookSecret(), allowed_updates: ["message", "callback_query"], max_connections: 20 });
  console.log("setWebhook:", w.ok ? "OK" : w.description);
  const m = await api("setChatMenuButton", { menu_button: { type: "web_app", text: "Menyu", web_app: { url: base + "/" } } });
  console.log("setChatMenuButton:", m.ok ? "OK" : m.description);
} else if (cmd === "delete") {
  const w = await api("deleteWebhook", { drop_pending_updates: false });
  console.log("deleteWebhook:", w.ok ? "OK" : w.description);
} else {
  const i = (await api("getWebhookInfo")).result;
  console.log(JSON.stringify({ url: i.url, pending: i.pending_update_count, last_error: i.last_error_message || null, last_error_at: i.last_error_date ? new Date(i.last_error_date * 1000).toISOString() : null }, null, 1));
}
