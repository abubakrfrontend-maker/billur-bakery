// Creates (or updates) an admin panel account: Firebase Authentication user + /staff record.
//   node scripts/create-staff.mjs <email> <password> "<name>" [path-to-service-account.json]
// The key file defaults to the only *firebase-adminsdk*.json in the project folder (it is git-ignored).
import { readdirSync, readFileSync } from "node:fs";

const [email, password, name = "", keyArg] = process.argv.slice(2);
if (!email || !password || password.length < 8) {
  console.error('Foydalanish: node scripts/create-staff.mjs <email> <parol, kamida 8 belgi> "<ism>" [kalit.json]');
  process.exit(1);
}
const keyFile = keyArg || readdirSync(".").find((f) => /firebase-adminsdk.*\.json$/.test(f));
if (!keyFile) { console.error("Service account JSON topilmadi. Uni loyiha papkasiga qoʻying yoki yoʻlini 4-argument qilib bering."); process.exit(1); }
process.env.FIREBASE_SERVICE_ACCOUNT = readFileSync(keyFile, "utf8");

const g = await import("../api/_lib/google.js");
const acc = g.serviceAccount();

// Identity Toolkit needs a token with the cloud-platform scope.
const now = Math.floor(Date.now() / 1000);
const assertion = g.signJwt({ iss: acc.client_email, scope: "https://www.googleapis.com/auth/cloud-platform https://www.googleapis.com/auth/identitytoolkit",
  aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }, acc.private_key);
const tr = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }) });
const tok = (await tr.json()).access_token;
if (!tok) { console.error("Google kaliti ishlamadi:", tr.status); process.exit(1); }

const idt = (path, body) => fetch(`https://identitytoolkit.googleapis.com/v1/projects/${acc.project_id}/${path}`, {
  method: "POST", headers: { Authorization: `Bearer ${tok}`, "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(async (r) => ({ ok: r.ok, data: await r.json() }));

let uid;
const found = await idt("accounts:lookup", { email: [email] });
if (found.ok && found.data.users?.length) {
  uid = found.data.users[0].localId;
  const upd = await idt("accounts:update", { localId: uid, password });
  if (!upd.ok) { console.error("Parolni yangilab boʻlmadi:", upd.data.error?.message); process.exit(1); }
  console.log("Hisob bor edi, paroli yangilandi:", email);
} else {
  const made = await idt("accounts", { email, password, displayName: name || undefined });
  if (!made.ok) {
    const m = made.data.error?.message || "";
    console.error(m.includes("CONFIGURATION_NOT_FOUND") || m.includes("OPERATION_NOT_ALLOWED")
      ? "Firebase Console → Authentication → Sign-in method → Email/Password ni yoqing, keyin qayta ishga tushiring."
      : "Hisob yaratilmadi: " + m);
    process.exit(1);
  }
  uid = made.data.localId;
  console.log("Hisob yaratildi:", email);
}
await g.setDoc("staff/" + uid, { email, name, role: "owner", at: Date.now() });
console.log("Xodimlar roʻyxatiga qoʻshildi. Endi /admin sahifasida shu email va parol bilan kiring.");
