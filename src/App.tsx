import { useEffect, useRef, useState } from "react";
import { back, canGoBack, go, useRoute } from "./lib/router";
import { cartCount, statusOf, unreadOrders, useStore, type Status } from "./lib/store";
import { haptic, setBackButton } from "./lib/telegram";
import { useT, type Key } from "./i18n";
import { HomeFill, Icon, Logo, ToastHost, toast } from "./components/ui";
import type { IconName } from "./components/icons";
import Home from "./pages/Home";
import Catalog from "./pages/Catalog";
import ProductPage from "./pages/Product";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Orders, { OrderPage } from "./pages/Orders";
import Addresses from "./pages/Addresses";
import { Favorites, LangSwitch, MenuRows, Profile, Promos } from "./pages/More";
import { SHOP, useDbReady } from "./lib/db";
import CourierApp from "./courier/CourierApp";
import { useMode } from "./courier/mode";

const TABS = ["home", "catalog", "cart", "promos", "profile"];
const NO_NAV = ["product", "checkout", "order"];

function BottomNav({ active }: { active: string }) {
  const { t } = useT();
  const s = useStore();
  const count = cartCount(s);
  const unread = unreadOrders(s).length > 0;
  const item = (name: string, to: string, icon: IconName, label: string, dot = false) => (
    <button type="button" className={active === name ? "on" : ""} onClick={() => go(to, { replace: TABS.includes(active) })}>
      <em>{name === "home" && active === "home" ? <HomeFill size={21} /> : <Icon name={icon} size={21} stroke={active === name ? 2 : 1.6} />}{dot && <i className="dot" />}</em>
      <span>{label}</span>
    </button>
  );
  return (
    <nav className="bnav">
      {item("home", "/", "house", t("nav.home"))}
      {item("catalog", "/catalog", "book-open", t("nav.menu"))}
      <button type="button" className={"bnav-main" + (active === "cart" ? " on" : "")} onClick={() => go("/cart", { replace: TABS.includes(active) })}>
        <i><Icon name="shopping-bag" size={22} stroke={1.6} /><span>{t("nav.cart")}</span>{count > 0 && <b>{count}</b>}</i>
      </button>
      {item("promos", "/promos", "gift", t("nav.promos"))}
      {item("profile", "/profile", "user", t("nav.profile"), unread)}
    </nav>
  );
}

function Drawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useT();
  useEffect(() => {
    document.body.classList.toggle("lock", open);
    return () => document.body.classList.remove("lock");
  }, [open]);
  return (
    <div className={"drawer-wrap" + (open ? " open" : "")} onClick={onClose} aria-hidden={!open}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-head"><Logo big /></div>
        <MenuRows onNavigate={onClose} />
        <h2 className="label pad-x">{t("pr.lang")}</h2>
        <div className="pad-x"><LangSwitch /></div>
        <div className="drawer-foot">
          <span><Icon name="clock" size={14} stroke={1.9} />{SHOP.workHours}</span>
          <span><Icon name="phone" size={14} stroke={1.9} />{SHOP.phone}</span>
        </div>
      </aside>
    </div>
  );
}

export default function App() {
  const route = useRoute();
  const { lang, t } = useT();
  const [menu, setMenu] = useState(false);
  const s = useStore();

  // Order status changes (made in the admin panel): tell the user with a toast.
  const statuses = s.orders.map((o) => o.id + ":" + statusOf(o)).join();
  const last = useRef<Map<string, Status> | null>(null);
  useEffect(() => {
    const prev = last.current;
    const next = new Map(s.orders.map((o) => [o.id, statusOf(o)] as const));
    if (prev) {
      for (const o of s.orders) {
        const st = next.get(o.id)!;
        if (prev.has(o.id) && prev.get(o.id) !== st && st !== "cancelled") {
          const key = (st === "way" && o.mode === "pickup" ? "st.ready" : st === "done" && o.mode === "pickup" ? "st.given" : `st.${st}`) as Key;
          toast(`${t("order.no", { no: o.no })}: ${t(key)}`);
          haptic("success");
        }
      }
    }
    last.current = next;
  }, [statuses]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { setMenu(false); }, [route.path]);
  useEffect(() => setBackButton(canGoBack() || !TABS.includes(route.name), () => back("/")), [route.path, route.name]);

  const ready = useDbReady();
  const mode = useMode();
  if (mode.courier && mode.view === "courier") return <CourierApp />;
  // First launch with a backend: nothing is cached yet, so wait for the catalogue.
  if (!ready) return <div className="splash"><Logo big /><span>{t("loading")}</span></div>;

  let page;
  switch (route.name) {
    case "home": page = <Home openMenu={() => setMenu(true)} />; break;
    case "catalog": page = <Catalog cat={route.arg} />; break;
    case "product": page = <ProductPage key={route.arg} id={route.arg} />; break;
    case "cart": page = <Cart />; break;
    case "checkout": page = <Checkout />; break;
    case "order": page = <OrderPage key={route.arg} id={route.arg} />; break;
    case "orders": page = <Orders />; break;
    case "favorites": page = <Favorites />; break;
    case "promos": page = <Promos />; break;
    case "profile": page = <Profile />; break;
    case "addresses": page = <Addresses />; break;
    default: page = <Home openMenu={() => setMenu(true)} />;
  }
  const nav = !NO_NAV.includes(route.name);

  return (
    <div className={"app" + (nav ? " with-nav" : "")}>
      <main key={route.name}>{page}</main>
      {nav && <BottomNav active={route.name} />}
      <Drawer open={menu} onClose={() => setMenu(false)} />
      <ToastHost />
    </div>
  );
}
