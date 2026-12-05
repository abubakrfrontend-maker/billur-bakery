// GET /api/media?id=...  ->  the picture uploaded in the admin panel (kept in Firestore as base64).
// Cached "forever" by the CDN and the browser: a changed picture gets a new id.
import { getDoc } from "./_lib/google.js";
import { safe, str } from "./_lib/http.js";

export default safe("media", async (req, res) => {
  const id = str(req.query?.id, 40);
  const doc = /^[\w-]{6,40}$/.test(id) ? await getDoc("media/" + id) : null;
  if (!doc?.data) return res.status(404).end();
  res.setHeader("Content-Type", /^image\/(webp|jpeg|png)$/.test(doc.type) ? doc.type : "image/webp");
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  res.status(200).send(Buffer.from(doc.data, "base64"));
});
