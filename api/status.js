// POST /api/status  { id, status, idToken }    staff (admin panel): move an order forward or cancel it
// POST /api/status  { id, status: "cancelled", initData }   the customer cancels an order that is still "new"
import { getDoc, setDoc, verifyIdToken } from "./_lib/google.js";
import { sendMessage, staffChats, verifyInitData } from "./_lib/telegram.js";
import { STEPS, isStaff } from "./_lib/shop.js";
import { customerStatusText, staffCancelText } from "./_lib/texts.js";
import { dispatchToCouriers } from "./_lib/courier.js";
import { askRating } from "./_lib/rating.js";
import { fail, requirePost, safe, str } from "./_lib/http.js";

export default safe("status", async (req, res) => {
  if (!requirePost(req, res)) return;
  const { idToken, initData } = req.body || {};
  const id = str(req.body?.id, 40), status = str(req.body?.status, 12);
  if (!/^[a-f0-9]{8,40}$/.test(id) || ![...STEPS, "cancelled"].includes(status)) return fail(res, 400, "input");

  let staff = false, tgUid = "";
  if (idToken) {
    try { staff = await isStaff((await verifyIdToken(idToken)).sub); } catch { return fail(res, 401, "auth"); }
    if (!staff) return fail(res, 403, "staff");
  } else {
    try { tgUid = String(verifyInitData(initData, process.env.BOT_TOKEN).id); } catch { return fail(res, 401, "telegram"); }
  }

  const order = await getDoc("orders/" + id);
  if (!order) return fail(res, 404, "order");
  if (!staff && order.uid !== tgUid) return fail(res, 403, "forbidden");
  if (order.status === status) return res.status(200).json({ order }); // a double tap: nothing to change
  if (!staff && !(status === "cancelled" && order.status === "new")) return fail(res, 403, "forbidden");
  if (order.status === "done" || order.status === "cancelled") return fail(res, 409, "closed");

  const next = { status, history: [...(order.history || []), { st: status, at: Date.now() }] };
  await setDoc("orders/" + id, next, true);
  const updated = { ...order, ...next };

  if (staff) {
    if (status === "cooking" && order.mode === "delivery") {
      const base = (process.env.MINI_APP_URL || `https://${req.headers["x-forwarded-host"] || req.headers.host}/`).replace(/\/?$/, "/");
      await dispatchToCouriers(updated, base);
    }
    if (/^\d+$/.test(order.uid)) {
      const lang = (await getDoc("customers/" + order.uid))?.lang || "uz";
      await sendMessage(order.uid, customerStatusText(lang, updated));
      if (status === "done") await askRating(updated, lang);
    }
  } else {
    await Promise.all(staffChats().map((chat) => sendMessage(chat, staffCancelText(updated))));
  }
  res.status(200).json({ order: updated });
});
