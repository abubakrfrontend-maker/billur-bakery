// GET /api/report: the day's summary for the owner, sent by the bot to the staff chat.
// Vercel Cron calls it every evening (vercel.json, 17:00 UTC = 22:00 Tashkent; on the Hobby plan
// Vercel may run it any time within that hour).
//
// It is sent at most once per Tashkent day (reports/<date> remembers it), so a repeated or foreign
// call changes nothing. If CRON_SECRET is set in Vercel, only calls carrying it are accepted.
// ?preview=1 with the secret returns the text without sending (for testing).
import { getDoc, queryRange, setDoc } from "./_lib/google.js";
import { sendMessage, staffChats } from "./_lib/telegram.js";
import { tashkentMidnight } from "./_lib/courier.js";
import { money } from "./_lib/texts.js";
import { fail, safe } from "./_lib/http.js";

const DAY = 86400000;
const esc = (s) => String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
const pct = (a, b) => (b ? Math.round(((a - b) / b) * 100) : null);
const trend = (a, b) => { const p = pct(a, b); return p === null ? "" : p === 0 ? " (kechagidek)" : ` (${p > 0 ? "▲ +" : "▼ "}${p}% kechaga nisbatan)`; };

export function buildReport(today, yesterday, newCustomers, dateLabel) {
  const ok = today.filter((o) => o.status !== "cancelled");
  const cancelled = today.length - ok.length;
  const sum = ok.reduce((n, o) => n + o.total, 0);
  const ySum = yesterday.filter((o) => o.status !== "cancelled").reduce((n, o) => n + o.total, 0);
  const yCount = yesterday.filter((o) => o.status !== "cancelled").length;
  const avg = ok.length ? sum / ok.length : 0;
  const delivery = ok.filter((o) => o.mode === "delivery").length;
  const cash = ok.filter((o) => o.pay === "cash").reduce((n, o) => n + o.total, 0);
  const open = ok.filter((o) => o.status !== "done").length;

  const sold = new Map();
  ok.forEach((o) => o.lines.forEach((l) => {
    const x = sold.get(l.id) || { name: l.name?.uz || l.id, qty: 0 };
    x.qty += l.qty; sold.set(l.id, x);
  }));
  const top = [...sold.values()].sort((a, b) => b.qty - a.qty).slice(0, 3);

  const rated = ok.filter((o) => o.rating);
  const rating = rated.length ? (rated.reduce((n, o) => n + o.rating, 0) / rated.length).toFixed(1) : null;
  const low = rated.filter((o) => o.rating <= 3).length;

  const couriers = new Map();
  ok.filter((o) => o.courierName && o.status === "done").forEach((o) => couriers.set(o.courierName, (couriers.get(o.courierName) || 0) + 1));

  const rows = [
    `📊 <b>Kunlik hisobot · ${dateLabel}</b>`, "",
    `💰 Tushum: <b>${money(sum)} soʻm</b>${trend(sum, ySum)}`,
    `🧾 Buyurtmalar: <b>${ok.length} ta</b>${trend(ok.length, yCount)}${cancelled ? `, bekor qilingan: ${cancelled}` : ""}`,
    `🛒 Oʻrtacha chek: ${money(avg)} soʻm`,
    `🚚 Yetkazish: ${delivery} · 🛍 Olib ketish: ${ok.length - delivery}`,
    `💵 Naqd: ${money(cash)} · 💳 Karta: ${money(sum - cash)}`,
    `👤 Yangi mijozlar: ${newCustomers}`,
  ];
  if (rating) rows.push(`⭐ Oʻrtacha baho: <b>${rating}</b> (${rated.length} ta baho${low ? `, ${low} tasi past` : ""})`);
  if (top.length) rows.push("", "🏆 <b>Eng koʻp sotilgan</b>", ...top.map((x, i) => `${i + 1}. ${esc(x.name)} — ${x.qty} dona`));
  if (couriers.size) rows.push("", "🛵 <b>Kuryerlar</b>", ...[...couriers].sort((a, b) => b[1] - a[1]).map(([n, c]) => `• ${esc(n)} — ${c} ta`));
  if (open) rows.push("", `⏳ Yakunlanmagan buyurtmalar: <b>${open} ta</b>`);
  if (!today.length) rows.splice(2, rows.length, "Bugun buyurtma boʻlmadi.");
  return rows.join("\n");
}

export default safe("report", async (req, res) => {
  const secret = process.env.CRON_SECRET;
  const authorized = Boolean(secret) && req.headers.authorization === `Bearer ${secret}`;
  if (secret && !authorized) return fail(res, 401, "auth");

  const t0 = tashkentMidnight();
  const local = new Date(t0 + 5 * 3600 * 1000);
  const key = local.toISOString().slice(0, 10);
  const label = `${String(local.getUTCDate()).padStart(2, "0")}.${String(local.getUTCMonth() + 1).padStart(2, "0")}.${local.getUTCFullYear()}`;

  const [today, yesterday, customers] = await Promise.all([
    queryRange("orders", "at", t0, t0 + DAY),
    queryRange("orders", "at", t0 - DAY, t0),
    queryRange("customers", "firstSeen", t0, t0 + DAY),
  ]);
  const text = buildReport(today, yesterday, customers.length, label);
  if (authorized && req.query?.preview) return res.status(200).json({ text });

  if ((await getDoc("reports/" + key))?.sentAt) return res.status(200).json({ sent: false, reason: "already" });
  await setDoc("reports/" + key, { sentAt: Date.now(), orders: today.length });
  await Promise.all(staffChats().map((chat) => sendMessage(chat, text)));
  res.status(200).json({ sent: true });
});
