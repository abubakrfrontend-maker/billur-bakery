// Read-only inventory of a Firebase project: Firestore, Auth, Storage, rules, functions.
//   node tools/fb_inspect.mjs <service-account.json>
// Prints counts and dates only (no personal data such as e-mails).
import { readFileSync } from "node:fs";
process.env.FIREBASE_SERVICE_ACCOUNT = readFileSync(process.argv[2], "utf8");
const g = await import("../api/_lib/google.js");
const acc = g.serviceAccount();
const P = acc.project_id;

const now = Math.floor(Date.now() / 1000);
const assertion = g.signJwt({ iss: acc.client_email, scope: "https://www.googleapis.com/auth/cloud-platform", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }, acc.private_key);
const tr = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }) });
const T = (await tr.json()).access_token;
if (!T) { console.log("TOKEN FAILED", tr.status); process.exit(1); }
const get = async (url, body) => {
  const r = await fetch(url, { method: body ? "POST" : "GET", headers: { Authorization: "Bearer " + T, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { ok: r.ok, status: r.status, data };
};
const err = (x) => `${x.status} ${x.data?.error?.message || x.data?.error?.status || ""}`.trim();
const day = (s) => (s ? s.slice(0, 10) : "-");

console.log("PROJECT", P);
// Firestore database
const FS = `https://firestore.googleapis.com/v1/projects/${P}/databases/(default)`;
const dbi = await get(FS);
console.log("\n[Firestore]", dbi.ok ? `type=${dbi.data.type} location=${dbi.data.locationId}` : "not available: " + err(dbi));
if (dbi.ok) {
  const cols = await get(`${FS}/documents:listCollectionIds`, { pageSize: 300 });
  const ids = cols.data.collectionIds || [];
  console.log("root collections:", ids.length ? ids.join(", ") : "(none)");
  let total = 0;
  for (const c of ids) {
    const cnt = await get(`${FS}/documents:runAggregationQuery`, { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: c }] }, aggregations: [{ alias: "n", count: {} }] } });
    const n = Number(cnt.data?.[0]?.result?.aggregateFields?.n?.integerValue ?? 0);
    total += n;
    // newest write among up to 300 documents, and sub-collections of the first document
    const list = await get(`${FS}/documents/${c}?pageSize=300&mask.fieldPaths=__name__`);
    const docs = list.data.documents || [];
    const newest = docs.map((d) => d.updateTime).sort().pop();
    let subs = "";
    if (docs[0]) {
      const sc = await get(`https://firestore.googleapis.com/v1/${docs[0].name}:listCollectionIds`, { pageSize: 50 });
      if (sc.data.collectionIds?.length) subs = ` | sub-collections in 1st doc: ${sc.data.collectionIds.join(", ")}`;
    }
    console.log(`  ${c}: ${n} docs, newest write ${day(newest)}${subs}`);
  }
  console.log("total root documents:", total);
}
// Rules
const rel = await get(`https://firebaserules.googleapis.com/v1/projects/${P}/releases`);
console.log("\n[Rules]", rel.ok ? (rel.data.releases || []).map((r) => `${r.name.split("/").pop()} (updated ${day(r.updateTime)})`).join(", ") || "(none)" : "not readable: " + err(rel));
// Auth
const cfg = await get(`https://identitytoolkit.googleapis.com/admin/v2/projects/${P}/config`);
if (cfg.ok) {
  const s = cfg.data.signIn || {};
  console.log("\n[Auth] email/password:", s.email?.enabled ? "ON" : "off", "| anonymous:", s.anonymous?.enabled ? "ON" : "off", "| phone:", s.phoneNumber?.enabled ? "ON" : "off");
} else console.log("\n[Auth config] not readable:", err(cfg));
let users = 0, newestLogin = 0, next = "";
const providers = {};
do {
  const u = await get(`https://identitytoolkit.googleapis.com/v1/projects/${P}/accounts:batchGet?maxResults=1000${next ? "&nextPageToken=" + next : ""}`);
  if (!u.ok) { console.log("users not readable:", err(u)); break; }
  for (const x of u.data.users || []) {
    users++;
    newestLogin = Math.max(newestLogin, Number(x.lastLoginAt || 0));
    for (const p of x.providerUserInfo || [{ providerId: "custom" }]) providers[p.providerId] = (providers[p.providerId] || 0) + 1;
  }
  next = u.data.nextPageToken || "";
} while (next);
console.log("auth users:", users, "| by provider:", JSON.stringify(providers), "| newest sign-in:", newestLogin ? new Date(newestLogin).toISOString().slice(0, 10) : "-");
// Storage
const buckets = [`${P}.firebasestorage.app`, `${P}.appspot.com`];
for (const b of buckets) {
  let n = 0, size = 0, newest = "", tok = "", status = "";
  do {
    const o = await get(`https://storage.googleapis.com/storage/v1/b/${b}/o?maxResults=1000&fields=items(size,updated),nextPageToken${tok ? "&pageToken=" + tok : ""}`);
    if (!o.ok) { status = err(o); break; }
    for (const it of o.data.items || []) { n++; size += Number(it.size); if (it.updated > newest) newest = it.updated; }
    tok = o.data.nextPageToken || "";
  } while (tok);
  console.log(`\n[Storage ${b}]`, status ? "not available: " + status : `${n} files, ${(size / 1048576).toFixed(1)} MB, newest ${day(newest)}`);
}
// Cloud Functions (an old backend that might still be running)
const fn = await get(`https://cloudfunctions.googleapis.com/v2/projects/${P}/locations/-/functions`);
console.log("\n[Functions]", fn.ok ? ((fn.data.functions || []).map((f) => f.name.split("/").pop()).join(", ") || "(none)") : "not readable: " + err(fn));
// Hosting sites
const hs = await get(`https://firebasehosting.googleapis.com/v1beta1/projects/${P}/sites`);
console.log("[Hosting]", hs.ok ? ((hs.data.sites || []).map((s) => s.defaultUrl).join(", ") || "(none)") : "not readable: " + err(hs));
// Registered apps
const apps = await get(`https://firebase.googleapis.com/v1beta1/projects/${P}/webApps`);
console.log("[Web apps]", apps.ok ? (apps.data.apps || []).map((a) => `${a.displayName || "?"} (${a.appId.slice(-8)})`).join(", ") : "not readable: " + err(apps));
