import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { REMOTE, onDbError, staffSignIn, staffSignOut, startStaff, useDb, type StaffState } from "../lib/db";
import type { IconName } from "../components/icons";
import { Icon, ToastHost, toast } from "./kit";
import Dashboard from "./pages/Dashboard";
import Orders from "./pages/Orders";
import Products from "./pages/Products";
import Categories from "./pages/Categories";
import { Banners, Promos } from "./pages/Marketing";
import Customers from "./pages/Customers";
import Couriers from "./pages/Couriers";
import Settings from "./pages/Settings";

type Route = "dashboard" | "orders" | "couriers" | "products" | "categories" | "banners" | "promos" | "customers" | "settings";
const NAV: ({ section: string } | { route: Route; label: string; icon: IconName })[] = [
  { route: "dashboard", label: "Boshqaruv paneli", icon: "layout-dashboard" },
  { route: "orders", label: "Buyurtmalar", icon: "clipboard-list" },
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
        <div className="a-brand dark"><Icon name="wheat" size={22} stroke={1.6} /><b>Billur Bakery</b><span>BOSHQARUV PANELI</span></div>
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
function beep() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.18].forEach((t, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = i ? 1175 : 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.16);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.17);
    });
    setTimeout(() => void ctx.close(), 600);
  } catch { /* sound is blocked until the page is clicked once */ }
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

  // A customer placed an order in another tab: sound, toast and a count in the tab title.
  const known = useRef<Set<string> | null>(null);
  useEffect(() => {
    const ids = new Set(db.orders.map((o) => o.id));
    if (known.current) {
      const added = db.orders.filter((o) => !known.current!.has(o.id) && o.status === "new");
      if (added.length) { beep(); toast(`Yangi buyurtma №${added[0].no}`); }
    }
    known.current = ids;
    document.title = (fresh ? `(${fresh}) ` : "") + "Billur Bakery · Boshqaruv";
  }, [db.orders, fresh]);
  useEffect(() => setMenu(false), [route]);

  if (staff === "loading") return <div className="a-login"><p className="muted">Yuklanmoqda…</p></div>;
  if (staff === "out") return <><Login onDone={() => setStaff("in")} /><ToastHost /></>;

  const title = (NAV.find((n) => "route" in n && n.route === route) as { label: string }).label;
  return (
    <div className="a-app">
      <aside className={"a-side" + (menu ? " open" : "")}>
        <div className="a-brand"><Icon name="wheat" size={20} stroke={1.6} /><b>Billur Bakery</b><span>BOSHQARUV</span></div>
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
          <span className={"a-open" + (db.settings.open ? "" : " off")}><i />{db.settings.open ? "Buyurtma qabul qilinmoqda" : "Qabul toʻxtatilgan"}</span>
        </header>
        <main key={route}>
          {route === "dashboard" && <Dashboard />}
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
