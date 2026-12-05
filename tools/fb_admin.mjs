// Firebase project maintenance with the service account (no firebase-tools needed).
//   node tools/fb_admin.mjs <key.json> wipe <project-id>   deletes ALL Firestore data, Auth users and Storage files
//   node tools/fb_admin.mjs <key.json> rules               publishes firestore.rules (and deny-all Storage rules)
//   node tools/fb_admin.mjs <key.json> seed                writes the sample catalogue (src/data/catalog.ts) to shop/*
import { readFileSync } from "node:fs";
process.env.FIREBASE_SERVICE_ACCOUNT = readFileSync(process.argv[2], "utf8");
const g = await import("../api/_lib/google.js");
const acc = g.serviceAccount();
const P = acc.project_id;
const cmd = process.argv[3];

const now = Math.floor(Date.now() / 1000);
const assertion = g.signJwt({ iss: acc.client_email, scope: "https://www.googleapis.com/auth/cloud-platform", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }, acc.private_key);
const T = (await (await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }) })).json()).access_token;
const call = async (method, url, body) => {
  const r = await fetch(url, { method, headers: { Authorization: "Bearer " + T, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let data; try { data = text ? JSON.parse(text) : {}; } catch { data = text; }
  if (!r.ok && r.status !== 404) throw new Error(`${method} ${url.split("?")[0]} -> ${r.status} ${data?.error?.message || ""}`);
  return data;
};
const DOCS = `https://firestore.googleapis.com/v1/projects/${P}/databases/(default)/documents`;

if (cmd === "wipe") {
  if (process.argv[4] !== P) { console.error(`Safety check: pass the project id "${P}" as the last argument.`); process.exit(1); }
  // Firestore: every document, depth first (sub-collections before their parent).
  let deleted = 0;
  const wipeCollections = async (parent) => {
    const ids = (await call("POST", `${parent}:listCollectionIds`, { pageSize: 300 })).collectionIds || [];
    for (const id of ids) {
      let token = "";
      do {
        const page = await call("GET", `${parent}/${id}?pageSize=300&showMissing=true&mask.fieldPaths=__name__${token ? "&pageToken=" + token : ""}`);
        for (const d of page.documents || []) {
          await wipeCollections(`https://firestore.googleapis.com/v1/${d.name}`);
          await call("DELETE", `https://firestore.googleapis.com/v1/${d.name}`);
          deleted++;
        }
        token = page.nextPageToken || "";
      } while (token);
    }
  };
  await wipeCollections(DOCS);
  console.log("Firestore documents deleted:", deleted);
  // Auth users
  let users = 0, next = "";
  do {
    const page = await call("GET", `https://identitytoolkit.googleapis.com/v1/projects/${P}/accounts:batchGet?maxResults=1000${next ? "&nextPageToken=" + next : ""}`);
    const ids = (page.users || []).map((u) => u.localId);
    if (ids.length) { await call("POST", `https://identitytoolkit.googleapis.com/v1/projects/${P}/accounts:batchDelete`, { localIds: ids, force: true }); users += ids.length; }
    next = page.nextPageToken || "";
  } while (next);
  console.log("Auth users deleted:", users);
  // Storage files
  const bucket = `${P}.firebasestorage.app`;
  let files = 0, tok = "";
  do {
    const page = await call("GET", `https://storage.googleapis.com/storage/v1/b/${bucket}/o?maxResults=1000&fields=items(name),nextPageToken${tok ? "&pageToken=" + tok : ""}`);
    for (const it of page.items || []) { await call("DELETE", `https://storage.googleapis.com/storage/v1/b/${bucket}/o/${encodeURIComponent(it.name)}`); files++; }
    tok = page.nextPageToken || "";
  } while (tok);
  console.log("Storage files deleted:", files);
} else if (cmd === "rules") {
  const release = async (name, file, content) => {
    const rs = await call("POST", `https://firebaserules.googleapis.com/v1/projects/${P}/rulesets`, { source: { files: [{ name: file, content }] } });
    await call("PATCH", `https://firebaserules.googleapis.com/v1/projects/${P}/releases/${name}`, { release: { name: `projects/${P}/releases/${name}`, rulesetName: rs.name } });
    console.log("published", name, "->", rs.name.split("/").pop());
  };
  await release("cloud.firestore", "firestore.rules", readFileSync("firestore.rules", "utf8"));
  // The app does not use Storage: close it completely.
  await release(`firebase.storage/${P}.firebasestorage.app`, "storage.rules",
    "rules_version = '2';\nservice firebase.storage {\n  match /b/{bucket}/o {\n    match /{allPaths=**} { allow read, write: if false; }\n  }\n}\n");
} else if (cmd === "seed") {
  const { SEED } = await import("../src/data/catalog.ts");
  await g.setDoc("shop/settings", SEED.settings);
  for (const key of ["categories", "products", "slides", "promos", "branches"]) await g.setDoc("shop/" + key, { items: SEED[key] });
  console.log("catalogue written:", SEED.products.length, "products,", SEED.categories.length, "categories,", SEED.slides.length, "banners,", SEED.promos.length, "promo codes,", SEED.branches.length, "branches");
} else {
  console.error("commands: wipe <project-id> | rules | seed");
  process.exit(1);
}
