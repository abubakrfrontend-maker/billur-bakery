// POST /api/auth  { initData }  ->  { token, uid }
// Checks Telegram's signature and returns a Firebase custom token, so Firestore rules can trust
// request.auth.uid (the customer's Telegram id). Also records the customer for the admin panel.
import { customToken, getDoc, setDoc } from "./_lib/google.js";
import { courierFor } from "./_lib/courier.js";
import { verifyInitData } from "./_lib/telegram.js";
import { fail, requirePost, safe } from "./_lib/http.js";

export default safe("auth", async (req, res) => {
  if (!requirePost(req, res)) return;
  if (!process.env.BOT_TOKEN) return fail(res, 500, "setup");
  let user;
  try { user = verifyInitData(req.body?.initData, process.env.BOT_TOKEN); } catch { return fail(res, 401, "telegram"); }

  const uid = String(user.id);
  const now = Date.now();
  const old = await getDoc("customers/" + uid);
  await setDoc("customers/" + uid, {
    uid,
    name: old?.name || [user.first_name, user.last_name].filter(Boolean).join(" "),
    phone: old?.phone || "",
    lang: old?.lang || (user.language_code === "ru" ? "ru" : "uz"),
    username: user.username || "",
    firstSeen: old?.firstSeen || now,
    lastSeen: now,
  });
  const courier = Boolean(await courierFor(uid));
  res.status(200).json({ token: customToken(uid), uid, courier });
});
