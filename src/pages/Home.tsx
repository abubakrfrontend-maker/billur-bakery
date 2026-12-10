// Home, layout "Bento" (directions/home/v2): greeting, category tiles with photos, a carousel of
// banners and promo codes, popular products two across.
import { CATEGORIES, PRODUCTS, PROMOS, SLIDES, getCategory, imgUrl } from "../lib/db";
import { addToCart, qtyOfProduct, toggleFav, unreadOrders, useStore } from "../lib/store";
import type { Category, Product } from "../data/catalog";
import { go } from "../lib/router";
import { haptic, tgUser } from "../lib/telegram";
import { useT } from "../i18n";
import { Icon, Mark, Photo, Price, pImg, toast } from "../components/ui";
import { catalogIntent } from "./Catalog";

const byPopularity = (a: Product, b: Product) => b.reviews - a.reviews;

/** A category's tile: the photo of its most popular product, and its count / best sellers as the caption. */
function Tile({ c, tall }: { c: Category; tall: boolean }) {
  const { t, l } = useT();
  const list = PRODUCTS.filter((p) => p.cat === c.id).sort(byPopularity);
  const names = list.slice(0, 2).map((p) => l(p.name)).join(", ");
  return (
    <button type="button" className={"hb-tile" + (tall ? " tall" : "")} onClick={() => go("/catalog/" + c.id)}>
      {list[0] && <Photo src={pImg(list[0].id, !tall)} alt="" icon={c.icon} className="hb-tile-img" />}
      <span className="hb-go"><Icon name="arrow-up-right" size={15} stroke={2.2} /></span>
      <b>{l(c.name)}</b>
      <span>{tall ? t("cat.kinds", { n: list.length }) + (names ? " · " + names : "") : names}</span>
    </button>
  );
}

function Card({ p }: { p: Product }) {
  const { t, l } = useT();
  const s = useStore();
  const fav = s.favs.includes(p.id);
  const q = qtyOfProduct(s, p.id);
  return (
    <article className="hb-card" onClick={() => go("/product/" + p.id)}>
      <div className="hb-card-img">
        <Photo src={pImg(p.id, true)} alt={l(p.name)} icon={getCategory(p.cat)?.icon} />
        <button type="button" className={"hb-fav" + (fav ? " on" : "")} aria-label="♥"
          onClick={(e) => { e.stopPropagation(); toggleFav(p.id); haptic("light"); toast(t(fav ? "favRemoved" : "favAdded")); }}>
          <Icon name="heart" size={15} stroke={2} fill={fav} />
        </button>
      </div>
      <h3>{l(p.name)}</h3>
      <div className="hb-card-foot">
        <Price value={p.price} />
        <button type="button" className={"hb-add" + (q ? " on" : "")} aria-label="+"
          onClick={(e) => { e.stopPropagation(); addToCart(p.id, p.opts?.[0].id ?? ""); haptic("light"); toast(t("added")); }}>
          {q ? <span>{q}</span> : <Icon name="plus" size={15} stroke={2.6} />}
        </button>
      </div>
    </article>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 5 || h >= 18 ? "hi.evening" : h < 12 ? "hi.morning" : "hi.day";
}

export default function Home() {
  const { t, l } = useT();
  const s = useStore();
  const name = (s.profile.name || tgUser()?.first_name || "").split(" ")[0];
  const addr = s.addresses[s.addresses.length - 1];
  const popular = PRODUCTS.filter((p) => p.popular).sort(byPopularity).slice(0, 6);
  // The tall tile: cakes (their photos suit a tall frame), otherwise the biggest category.
  const size = (c: Category) => PRODUCTS.filter((p) => p.cat === c.id).length;
  const tall = CATEGORIES.find((c) => c.id === "tort" && size(c)) ?? CATEGORIES.slice().sort((a, b) => size(b) - size(a))[0];
  const rest = CATEGORIES.filter((c) => c !== tall);

  return (
    <div className="page hb">
      <header className="hb-top">
        <button type="button" className="hb-brand" onClick={() => go("/addresses")}>
          <Mark width={40} />
          <Icon name="map-pin" size={20} stroke={2} className="hb-pin" />
          <span><b>BILLUR BAKERY</b><small><span>{addr ? (addr.title || addr.street) : t("home.pickAddr")}</span><Icon name="chevron-down" size={12} stroke={2.4} /></small></span>
        </button>
        <div className="hb-tools">
          <button type="button" className="tb-btn" aria-label={t("orders.title")} onClick={() => go("/orders")}>
            <Icon name="bell" size={22} stroke={1.8} />{unreadOrders(s).length > 0 && <i className="hb-dot" />}
          </button>
          <button type="button" className="tb-btn" aria-label={t("fav.title")} onClick={() => go("/favorites")}>
            <Icon name="heart" size={22} stroke={1.8} />{s.favs.length > 0 && <b>{s.favs.length}</b>}
          </button>
        </div>
      </header>

      <div className="hb-hi">
        <p>{t(greeting())}{name ? ", " + name : ""}</p>
        <h1>{t("hi.ask1")}<br /><em>{t("hi.ask2")}</em></h1>
      </div>

      <div className="hb-search">
        <button type="button" className="search" onClick={() => { catalogIntent.focus = true; go("/catalog"); }}>
          <Icon name="search" size={18} stroke={2} /><span>{t("search")}</span>
        </button>
      </div>

      <div className="secx"><h2>{t("home.cats")}</h2>
        <button type="button" onClick={() => go("/catalog")}>{t("nav.menu")}<Icon name="arrow-right" size={13} stroke={2.2} /></button></div>
      <div className="hb-bento">
        {tall && <Tile c={tall} tall />}
        {rest.map((c) => <Tile key={c.id} c={c} tall={false} />)}
      </div>

      {(SLIDES.length > 0 || PROMOS.length > 0) && <>
        <div className="secx"><h2>{t("nav.promos")}</h2>
          <button type="button" onClick={() => go("/promos")}>{t("all")}<Icon name="arrow-right" size={13} stroke={2.2} /></button></div>
        <div className="hb-promos">
          {SLIDES.map((sl) => (
            <button type="button" key={sl.id} className="hb-promo" onClick={() => go(sl.to)}>
              <h3>{l(sl.title)}</h3><p>{l(sl.text)}</p><span className="hb-cta">{l(sl.cta)}</span>
              <Photo src={imgUrl(sl.img)} alt="" className="hb-promo-img" />
            </button>
          ))}
          {PROMOS.map((p, i) => (
            <button type="button" key={p.id} className={"hb-promo" + ((SLIDES.length + i) % 2 ? " alt" : "")} onClick={() => go("/promos")}>
              <h3>{l(p.title)}</h3><p>{l(p.text)}</p><code>{p.code}</code>
              {(SLIDES.length + i) % 2 === 0 && p.img && <Photo src={imgUrl(p.img)} alt="" className="hb-promo-img" />}
            </button>
          ))}
        </div>
      </>}

      {popular.length > 0 && <>
        <div className="secx"><h2>{t("popular")}</h2>
          <button type="button" onClick={() => go("/catalog")}>{t("all")}<Icon name="arrow-right" size={13} stroke={2.2} /></button></div>
        <div className="hb-grid">{popular.map((p) => <Card key={p.id} p={p} />)}</div>
      </>}
    </div>
  );
}
