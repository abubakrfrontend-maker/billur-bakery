// Google / Firebase access for the serverless API without any npm package:
// service-account tokens, Firebase custom tokens, Firebase ID token checks and Firestore over REST.
//
// Why no firebase-admin: it is a large dependency (slow cold starts) and cannot be installed on the
// development PC. Everything here is plain HTTPS + node:crypto.
import crypto from "node:crypto";

let cachedAccount;
export function serviceAccount() {
  if (cachedAccount) return cachedAccount;
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT is not set");
  const acc = JSON.parse(raw);
  if (!acc.client_email || !acc.private_key || !acc.project_id) throw new Error("FIREBASE_SERVICE_ACCOUNT is not a service account key");
  cachedAccount = { ...acc, private_key: acc.private_key.replace(/\\n/g, "\n") };
  return cachedAccount;
}

const b64url = (v) => Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString("base64url");
export function signJwt(payload, privateKey, header = {}) {
  const head = b64url({ alg: "RS256", typ: "JWT", ...header });
  const body = b64url(payload);
  const sig = crypto.createSign("RSA-SHA256").update(`${head}.${body}`).sign(privateKey).toString("base64url");
  return `${head}.${body}.${sig}`;
}

// ---- OAuth access token for Firestore (cached until shortly before it expires) ----
let token = { value: "", exp: 0 };
export async function accessToken() {
  const now = Math.floor(Date.now() / 1000);
  if (token.value && token.exp - 60 > now) return token.value;
  const acc = serviceAccount();
  const assertion = signJwt({ iss: acc.client_email, scope: "https://www.googleapis.com/auth/datastore", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }, acc.private_key);
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
  });
  const data = await r.json();
  if (!r.ok) throw new Error("Google token: " + (data.error_description || data.error || r.status));
  token = { value: data.access_token, exp: now + (data.expires_in || 3600) };
  return token.value;
}

/** Firebase custom token: the mini app signs in with it, so Firestore rules see request.auth.uid = Telegram id. */
export function customToken(uid, claims = {}) {
  const acc = serviceAccount();
  const now = Math.floor(Date.now() / 1000);
  return signJwt({
    iss: acc.client_email, sub: acc.client_email,
    aud: "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit",
    iat: now, exp: now + 3600, uid: String(uid), claims,
  }, acc.private_key);
}

// ---- Firebase ID token check (staff signed in with e-mail and password in the admin panel) ----
let certs = { keys: {}, exp: 0 };
async function googleCerts() {
  if (certs.exp > Date.now()) return certs.keys;
  const r = await fetch("https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com");
  if (!r.ok) throw new Error("Google certs: " + r.status);
  const maxAge = Number(/max-age=(\d+)/.exec(r.headers.get("cache-control") || "")?.[1] || 3600);
  certs = { keys: await r.json(), exp: Date.now() + maxAge * 1000 };
  return certs.keys;
}
export function verifyJwt(jwt, pem) {
  const [head, body, sig] = String(jwt).split(".");
  if (!head || !body || !sig) return null;
  const ok = crypto.createVerify("RSA-SHA256").update(`${head}.${body}`).verify(pem, Buffer.from(sig, "base64url"));
  return ok ? JSON.parse(Buffer.from(body, "base64url").toString()) : null;
}
export async function verifyIdToken(idToken) {
  const project = serviceAccount().project_id;
  const [head] = String(idToken).split(".");
  let kid;
  try { kid = JSON.parse(Buffer.from(head, "base64url").toString()).kid; } catch { throw new Error("bad token"); }
  const pem = (await googleCerts())[kid];
  if (!pem) throw new Error("unknown key");
  const p = verifyJwt(idToken, pem);
  const now = Math.floor(Date.now() / 1000);
  if (!p || p.aud !== project || p.iss !== `https://securetoken.google.com/${project}` || !p.sub || p.exp < now) throw new Error("invalid token");
  return p; // p.sub is the Firebase uid
}

// ---- Firestore REST ----
const base = () => `https://firestore.googleapis.com/v1/projects/${serviceAccount().project_id}/databases/(default)/documents`;
const docName = (path) => `projects/${serviceAccount().project_id}/databases/(default)/documents/${path}`;

export function encode(v) {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  if (typeof v === "string") return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.map(encode) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, encode(x)])) } };
}
export function decode(v) {
  if ("nullValue" in v) return null;
  if ("booleanValue" in v) return v.booleanValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return v.doubleValue;
  if ("stringValue" in v) return v.stringValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(decode);
  if ("mapValue" in v) return decodeFields(v.mapValue.fields);
  return null;
}
const decodeFields = (fields = {}) => Object.fromEntries(Object.entries(fields).map(([k, x]) => [k, decode(x)]));
const fieldsOf = (data) => encode(data).mapValue.fields;

async function call(url, init = {}) {
  const r = await fetch(url, { ...init, headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json", ...init.headers } });
  if (r.status === 404) return null;
  const data = await r.json();
  if (!r.ok) throw new Error(`Firestore ${r.status}: ${data.error?.message || "error"}`);
  return data;
}

/** Reads one document; null when it does not exist. */
export async function getDoc(path) {
  const d = await call(`${base()}/${path}`);
  return d ? decodeFields(d.fields) : null;
}
/** Creates or replaces a document. With `merge`, only the given top-level fields change. */
export async function setDoc(path, data, merge = false) {
  const mask = merge ? "?" + Object.keys(data).map((k) => "updateMask.fieldPaths=" + encodeURIComponent(k)).join("&") : "";
  await call(`${base()}/${path}${mask}`, { method: "PATCH", body: JSON.stringify({ fields: fieldsOf(data) }) });
}
/** Atomically adds 1 to a counter field and returns the new value (order numbers). */
export async function nextCounter(path, field = "last") {
  const r = await call(`${base()}:commit`, {
    method: "POST",
    body: JSON.stringify({ writes: [{ transform: { document: docName(path), fieldTransforms: [{ fieldPath: field, increment: { integerValue: "1" } }] } }] }),
  });
  return Number(r.writeResults[0].transformResults[0].integerValue);
}
/** Documents of a collection where `field == value` (up to `limit`). Each result also carries its document id as `_id`. */
export async function queryEqual(collection, field, value, limit = 50) {
  const r = await call(`${base()}:runQuery`, {
    method: "POST",
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: collection }], where: { fieldFilter: { field: { fieldPath: field }, op: "EQUAL", value: encode(value) } }, limit } }),
  });
  return (r || []).filter((x) => x.document).map((x) => ({ ...decodeFields(x.document.fields), _id: x.document.name.split("/").pop() }));
}

/** Documents of a collection where `from <= field < to` (one-field range: needs no extra index). */
export async function queryRange(collection, field, from, to, limit = 1000) {
  const f = (op, v) => ({ fieldFilter: { field: { fieldPath: field }, op, value: encode(v) } });
  const r = await call(`${base()}:runQuery`, {
    method: "POST",
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: collection }],
      where: { compositeFilter: { op: "AND", filters: [f("GREATER_THAN_OR_EQUAL", from), f("LESS_THAN", to)] } }, limit } }),
  });
  return (r || []).filter((x) => x.document).map((x) => ({ ...decodeFields(x.document.fields), _id: x.document.name.split("/").pop() }));
}

/** Reads a document with its update time (for conditional writes); null when it does not exist. */
export async function getDocMeta(path) {
  const d = await call(`${base()}/${path}`);
  return d ? { data: decodeFields(d.fields), updateTime: d.updateTime } : null;
}
/**
 * Updates the given top-level fields only if the document has not changed since `updateTime`.
 * Returns false when someone else changed it first (the caller re-reads and decides).
 * This is how two couriers pressing "take" at the same moment end up with one winner.
 */
export async function updateIf(path, data, updateTime) {
  const r = await fetch(`${base()}:commit`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ writes: [{
      update: { name: docName(path), fields: fieldsOf(data) },
      updateMask: { fieldPaths: Object.keys(data) },
      currentDocument: { updateTime },
    }] }),
  });
  if (r.ok) return true;
  const e = await r.json().catch(() => ({}));
  if (r.status === 400 || r.status === 409 || e.error?.status === "FAILED_PRECONDITION" || e.error?.status === "ABORTED") return false;
  throw new Error(`Firestore ${r.status}: ${e.error?.message || "error"}`);
}
