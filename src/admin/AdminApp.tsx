import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { REMOTE, onDbError, staffSignIn, staffSignOut, startStaff, useDb, type StaffState } from "../lib/db";
import type { IconName } from "../components/icons";
import { Icon, ToastHost, Toggle, toast } from "./kit";
import { askNotify, chime, loadPrefs, notifyPermission, osNotify, savePrefs, unlockAudio, type AlertPrefs } from "./lib/alert";
import { printReceipt } from "./lib/receipt";
import Analytics from "./pages/Analytics";
import { Mark } from "../components/ui";
import Dashboard from "./pages/Dashboard";
import Orders from "./pages/Orders";
import Products from "./pages/Products";
import Categories from "./pages/Categories";
import { Banners, Promos } from "./pages/Marketing";
import Customers from "./pages/Customers";
import Couriers from "./pages/Couriers";
import Settings from "./pages/Settings";

type Route = "dashboard" | "analytics" | "orders" | "couriers" | "products" | "categories" | "banners" | "promos" | "customers" | "settings";
const NAV: ({ section: string } | { route: Route; label: string; icon: IconName })[] = [
  { route: "dashboard", label: "Boshqaruv paneli", icon: "layout-dashboard" },
  { route: "orders", label: "Buyurtmalar", icon: "clipboard-list" },
  { route: "analytics", label: "Analitika", icon: "chart-column" },
  { route: "couriers", label: "Kuryerlar", icon: "bike" },
  { section: "Katalog" },
  { route: "products", label: "Mahsulotlar", icon: "package" },
  { route: "categories", label: "Kategoriyalar", icon: "layout-grid" },
  { route: "banners", label: "Bannerlar", icon: "image" },
  { route: "promos", label: "Promokodlar", icon: "ticket-percent" },
  { section: "Odamlar" },
  { route: "customers", label: "Mijozlar", icon: "users" },
  { section: "Tizim" },
  { route: "settings", label: "Sozlamalar", icon: "settings" },
];
const ROUTES = NAV.flatMap((n) => ("route" in n ? [n.route] : []));

const readRoute = (): Route => {
  const r = location.hash.replace(/^#\/?/, "").split("/")[0] as Route;
  return ROUTES.includes(r) ? r : "dashboard";
};
const subRoute = (f: () => void) => { window.addEventListener("hashchange", f); return () => window.removeEventListener("hashchange", f); };
export const goTo = (r: Route, arg = "") => { location.hash = "#/" + r + (arg ? "/" + arg : ""); };
export const routeArg = () => location.hash.replace(/^#\/?/, "").split("/")[1] ?? "";

// ---- sign-in ----------------------------------------------------------------
// Local mode (design phase): one shared password from .env.local.
// Remote mode: Firebase Authentication (e-mail + password); the account must also be listed in /staff.
const PASS = (import.meta.env.VITE_ADMIN_PASS as string | undefined) || "billur-demo";
const SESSION = "billur.admin";

function Login({ onDone }: { onDone: () => void }) {
  const [email, setEmail] = useState("");
  const [v, setV] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!REMOTE) {
      if (v === PASS) { sessionStorage.setItem(SESSION, "1"); onDone(); } else setErr("Parol notoʻgʻri");
      return;
    }
    setBusy(true);
    try { await staffSignIn(email.trim(), v); } catch (x) {
      setErr(x instanceof Error && x.message === "not-staff" ? "Bu hisob xodimlar roʻyxatida yoʻq" : "Email yoki parol notoʻgʻri");
      setBusy(false);
    }
  };
  return (
    <div className="a-login">
      <form onSubmit={submit}>
        <div className="a-brand dark"><Mark width={120} /><b>Billur Bakery</b><span>BOSHQARUV PANELI</span></div>
        {REMOTE && <label className="a-field"><span>Email</span>
          <input type="email" value={email} autoFocus autoComplete="username" onChange={(e) => { setEmail(e.target.value); setErr(""); }} /></label>}
        <label className={"a-field" + (err ? " bad" : "")}><span>Parol</span>
          <input type="password" value={v} autoFocus={!REMOTE} autoComplete="current-password" onChange={(e) => { setV(e.target.value); setErr(""); }} />
          {err && <small className="err">{err}</small>}
        </label>
        <button type="submit" className="a-btn wide" disabled={busy}><Icon name="lock" size={16} />{busy ? "Tekshirilmoqda…" : "Kirish"}</button>
        {!REMOTE && <p>Sinov rejimi: parol <code>.env.local</code> faylida. Backend ulanganda xodimlar oʻz hisobi bilan kiradi.</p>}
      </form>
    </div>
  );
}

// ---- new order alert --------------------------------------------------------
/** The bell in the top bar: sound, browser notification, auto print. Settings are per device. */
function AlertMenu({ prefs, setPrefs }: { prefs: AlertPrefs; setPrefs: (p: AlertPrefs) => void }) {
  const [open, setOpen] = useState(false);
  const [perm, setPerm] = useState(notifyPermission());
  const set = (k: keyof AlertPrefs, v: boolean) => setPrefs({ ...prefs, [k]: v });
  const on = prefs.sound || (prefs.notify && perm === "granted");
  return (
    <div className="a-alerts">
      <button type="button" className={"a-iconbtn" + (on ? "" : " off")} aria-label="Buyurtma signallari" title="Buyurtma signallari" onClick={() => setOpen(!open)}>
        <Icon name={on ? "bell" : "bell-off"} />
      </button>
      {open && <>
        <div className="a-pop-scrim" onClick={() => setOpen(false)} />
        <div className="a-pop">
          <h4>Yangi buyurtma kelganda</h4>
          <Toggle on={prefs.sound} onChange={(v) => { set("sound", v); if (v) { unlockAudio(); chime(); } }} label="Ovozli signal" />
          <Toggle on={prefs.repeat} onChange={(v) => set("repeat", v)} label="Qabul qilinmaguncha har 45 soniyada takrorlash" />
          <Toggle on={prefs.notify && perm === "granted"} label="Brauzer bildirishnomasi"
            onChange={async (v) => {
              if (!v) return set("notify", false);
              const p = await askNotify(); setPerm(p);
              if (p === "granted") set("notify", true); else toast("Brauzer bildirishnomaga ruxsat bermadi: manzil satridagi qulf belgisidan yoqing", true);
            }} />
          <Toggle on={prefs.autoPrint} onChange={(v) => set("autoPrint", v)} label="Chekni avtomatik chop etish (58 mm)" />
          <p>Bu sozlamalar shu qurilma uchun. Chop etish oynasisiz chiqarish uchun Chrome'ni <code>--kiosk-printing</code> bilan oching.</p>
          <button type="button" className="a-btn ghost sm" onClick={() => { unlockAudio(); if (!chime()) toast("Ovoz uchun sahifani bir marta bosing"); }}><Icon name="volume-2" size={15} />Ovozni sinash</button>
        </div>
      </>}
    </div>
  );
}

export default function AdminApp() {
  const [staff, setStaff] = useState<StaffState>(() => (REMOTE ? "loading" : sessionStorage.getItem(SESSION) === "1" ? "in" : "out"));
  useEffect(() => { startStaff((state) => setStaff(state)); }, []);
  // A write that failed after the screen had already changed (no connection, no permission).
  useEffect(() => onDbError((m) => toast("Saqlanmadi: " + m, true)), []);
  const route = useSyncExternalStore(subRoute, readRoute);
  const db = useDb();
  const [menu, setMenu] = useState(false);
  const fresh = db.orders.filter((o) => o.status === "new").length;

  // A new order arrived: chime, system notification, toast, receipt and a count in the tab title.
  const [prefs, setPrefsState] = useState(loadPrefs);
  const prefsRef = useRef(prefs);
  const setPrefs = (p: AlertPrefs) => { prefsRef.current = p; setPrefsState(p); savePrefs(p); };
  useEffect(() => {
    // audio may start only after a click: the first click anywhere unlocks it
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock);
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);
  const known = useRef<Set<string> | null>(null);
  useEffect(() => {
    const ids = new Set(db.orders.map((o) => o.id));
    if (known.current) {
      const added = db.orders.filter((o) => !known.current!.has(o.id) && o.status === "new");
      const p = prefsRef.current;
      if (added.length) {
        if (p.sound) chime();
        toast(`Yangi buyurtma №${added[0].no}`);
        if (p.notify) added.forEach((o) => osNotify(o, (id) => goTo("orders", id)));
        if (p.autoPrint) added.forEach((o, i) => setTimeout(() => printReceipt(o), i * 1500));
      }
    }
    known.current = ids;
    document.title = (fresh ? `(${fresh}) ` : "") + "Billur Bakery · Boshqaruv";
  }, [db.orders, fresh]);
  // Orders still waiting to be accepted: ring again every 45 seconds.
  useEffect(() => {
    if (!fresh || !prefs.sound || !prefs.repeat) return;
    const id = window.setInterval(() => chime(), 45000);
    return () => window.clearInterval(id);
  }, [fresh, prefs.sound, prefs.repeat]);
  useEffect(() => setMenu(false), [route]);

  if (staff === "loading") return <div className="a-login"><p className="muted">Yuklanmoqda…</p></div>;
  if (staff === "out") return <><Login onDone={() => setStaff("in")} /><ToastHost /></>;

  const title = (NAV.find((n) => "route" in n && n.route === route) as { label: string }).label;
  return (
    <div className="a-app">
      <aside className={"a-side" + (menu ? " open" : "")}>
        <div className="a-brand"><Mark width={64} /><b>Billur Bakery</b><span>BOSHQARUV</span></div>
        <nav>
          {NAV.map((n, i) => "section" in n ? <h3 key={i}>{n.section}</h3> : (
            <button type="button" key={n.route} className={route === n.route ? "on" : ""} onClick={() => goTo(n.route)}>
              <Icon name={n.icon} size={18} /><span>{n.label}</span>
              {n.route === "orders" && fresh > 0 && <em>{fresh}</em>}
            </button>
          ))}
        </nav>
        <div className="a-side-foot">
          <a href="/" target="_blank" rel="noreferrer"><Icon name="external-link" size={16} />Mini app'ni ochish</a>
          <button type="button" onClick={() => { if (REMOTE) void staffSignOut(); else { sessionStorage.removeItem(SESSION); setStaff("out"); } }}><Icon name="log-out" size={16} />Chiqish</button>
        </div>
      </aside>
      {menu && <div className="a-scrim" onClick={() => setMenu(false)} />}

      <div className="a-main">
        <header className="a-top">
          <button type="button" className="a-iconbtn a-burger" aria-label="Menyu" onClick={() => setMenu(true)}><Icon name="menu" /></button>
          <b>{title}</b>
          <AlertMenu prefs={prefs} setPrefs={setPrefs} />
          <span className={"a-open" + (db.settings.open ? "" : " off")}><i />{db.settings.open ? "Buyurtma qabul qilinmoqda" : "Qabul toʻxtatilgan"}</span>
        </header>
        <main key={route}>
          {route === "dashboard" && <Dashboard />}
          {route === "analytics" && <Analytics />}
          {route === "orders" && <Orders />}
          {route === "couriers" && <Couriers />}
          {route === "products" && <Products />}
          {route === "categories" && <Categories />}
          {route === "banners" && <Banners />}
          {route === "promos" && <Promos />}
          {route === "customers" && <Customers />}
          {route === "settings" && <Settings />}
        </main>
      </div>
      <ToastHost />
    </div>
  );
}
