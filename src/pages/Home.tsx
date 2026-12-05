import { useEffect, useRef, useState } from "react";
import { CATEGORIES, PRODUCTS, PROMOS, SLIDES, imgUrl } from "../lib/db";
import { cartCount, unreadOrders, useStore } from "../lib/store";
import { go } from "../lib/router";
import { useT } from "../i18n";
import { Icon, Logo, MenuGlyph } from "../components/ui";
import { MiniCard, PromoBanner } from "../components/cards";
import { catalogIntent } from "./Catalog";

function HeroCarousel() {
  const { l } = useT();
  const ref = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const touched = useRef(false);

  useEffect(() => {
    const id = setInterval(() => {
      const el = ref.current;
      if (!el || touched.current || document.hidden) return;
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % SLIDES.length;
      el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    }, 5000);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="hero">
      <div className="hero-track" ref={ref}
        onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        onPointerDown={() => { touched.current = true; }}>
        {SLIDES.map((s) => (
          <div className="hero-slide" key={s.id} style={{ backgroundImage: `url("${imgUrl(s.img)}")` }} onClick={() => go(s.to)}>
            <div className="hero-text">
              <em>{l(s.accent)}</em>
              <h2>{l(s.title)}</h2>
              <p>{l(s.text)}</p>
              <span className="cta">{l(s.cta)}<i><Icon name="arrow-right" size={11} stroke={2.75} /></i></span>
            </div>
          </div>
        ))}
      </div>
      <div className="hero-dots">{SLIDES.map((s, n) => <span key={s.id} className={n === i ? "on" : ""} />)}</div>
    </section>
  );
}

export default function Home({ openMenu }: { openMenu: () => void }) {
  const { t, l } = useT();
  const s = useStore();
  const [cat, setCat] = useState("");
  const count = cartCount(s);
  const activeCat = CATEGORIES.find((c) => c.id === cat); // undefined when "all" is chosen or the admin hid the category
  const list = (activeCat ? PRODUCTS.filter((p) => p.cat === cat) : PRODUCTS.filter((p) => p.popular))
    .slice().sort((a, b) => b.reviews - a.reviews).slice(0, 9);

  return (
    <div className="page home">
      <header className="topbar">
        <button type="button" className="tb-btn" aria-label="Menu" onClick={openMenu}><MenuGlyph />{unreadOrders(s).length > 0 && <i className="dot" />}</button>
        <Logo />
        <div className="tb-right">
          <button type="button" className="tb-btn" aria-label={t("fav.title")} onClick={() => go("/favorites")}>
            <Icon name="heart" size={22} stroke={1.75} />{s.favs.length > 0 && <b>{s.favs.length}</b>}
          </button>
          <button type="button" className="tb-btn" aria-label={t("cart.title")} onClick={() => go("/cart")}>
            <Icon name="shopping-cart" size={22} stroke={1.75} />{count > 0 && <b>{count}</b>}
          </button>
        </div>
      </header>

      <div className="searchrow">
        <button type="button" className="search" onClick={() => { catalogIntent.focus = true; go("/catalog"); }}>
          <Icon name="search" size={17} stroke={2} /><span>{t("search")}</span>
        </button>
        <button type="button" className="filterbtn" aria-label={t("sort.title")} onClick={() => { catalogIntent.sheet = true; go("/catalog"); }}>
          <Icon name="sliders-horizontal" size={17} stroke={1.9} />
        </button>
      </div>

      <HeroCarousel />

      <nav className="cats">
        <button type="button" className={!activeCat ? "on" : ""} onClick={() => setCat("")}>
          <span><Icon name="layout-grid" size={21} stroke={1.5} /></span>{t("all")}
        </button>
        {CATEGORIES.map((c) => (
          <button type="button" key={c.id} className={cat === c.id ? "on" : ""} onClick={() => setCat(c.id)}>
            <span><Icon name={c.icon} size={21} stroke={1.5} /></span>{l(c.name)}
          </button>
        ))}
      </nav>

      <div className="sechead">
        <h2>{activeCat ? l(activeCat.name) : t("popular")}</h2>
        <button type="button" onClick={() => go(activeCat ? "/catalog/" + cat : "/catalog")}>{t("viewAll")}<Icon name="arrow-right" size={13} stroke={2} /></button>
      </div>
      <div className="mrow" key={cat}>
        {list.map((p) => <MiniCard key={p.id} p={p} />)}
      </div>

      {PROMOS[0] && <PromoBanner promo={PROMOS[0]} cta={t("nav.promos")} onClick={() => go("/promos")} />}
    </div>
  );
}
