// POST /api/staff  { idToken, action, ... }   admin panel actions that touch orders (orders are server-written only)
//   assign {id, courierId}   give a delivery order to a courier ("" takes it back); the courier gets a message
//   settle {courierId}       staff received the courier's cash: held/pending → settled
import { getDoc, getDocMeta, queryEqual, setDoc, updateIf, verifyIdToken } from "./_lib/google.js";
import { isStaff } from "./_lib/shop.js";
import { dispatchToCouriers } from "./_lib/courier.js";
import { fail, requirePost, safe, str } from "./_lib/http.js";

export default safe("staff", async (req, res) => {
  if (!requirePost(req, res)) return;
  try {
    if (!(await isStaff((await verifyIdToken(req.body?.idToken)).sub))) return fail(res, 403, "staff");
  } catch { return fail(res, 401, "auth"); }
  const base = (process.env.MINI_APP_URL || `https://${req.headers["x-forwarded-host"] || req.headers.host}/`).replace(/\/?$/, "/");
  const body = req.body || {};

  if (body.action === "assign") {
    const id = str(body.id, 40), courierId = str(body.courierId, 20);
    const courier = courierId ? await getDoc("couriers/" + courierId) : null;
    if (courierId && (!courier || courier.active === false)) return fail(res, 400, "courier");
    for (let i = 0; i < 3; i++) {
      const doc = await getDocMeta("orders/" + id);
      if (!doc) return fail(res, 404, "order");
      const o = doc.data;
      if (o.mode !== "delivery" || o.status === "done" || o.status === "cancelled" || o.status === "new") return fail(res, 409, "closed");
      const patch = courierId
        ? { courierId, courierName: courier.name, courierPhone: courier.phone || "", assignedAt: Date.now() }
        : { courierId: "", courierName: "", courierPhone: "" };
      if (await updateIf("orders/" + id, patch, doc.updateTime)) {
        const order = { ...o, ...patch };
        if (courierId && o.courierId !== courierId) await dispatchToCouriers(order, base);
        return res.status(200).json({ order });
      }
    }
    return fail(res, 409, "busy");
  }

  if (body.action === "settle") {
    const courierId = str(body.courierId, 20);
    const list = (await queryEqual("orders", "courierId", courierId, 500)).filter((o) => o.cashStatus === "held" || o.cashStatus === "pending");
    const now = Date.now();
    await Promise.all(list.map((o) => setDoc("orders/" + o.id, { cashStatus: "settled", cashSettledAt: now }, true)));
    return res.status(200).json({ count: list.length, amount: list.reduce((s, o) => s + o.total, 0) });
  }

  return fail(res, 400, "action");
});
