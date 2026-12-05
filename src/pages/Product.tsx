import { useState } from "react";
import { PRODUCTS, getCategory, getProduct, priceOf } from "../lib/db";
import { addToCart, cartCount, toggleFav, useStore } from "../lib/store";
import { back, go } from "../lib/router";
import { haptic } from "../lib/telegram";
import { money } from "../lib/format";
import { useT } from "../i18n";
import { Empty, Icon, PageHead, Photo, Price, Stepper, pImg, toast } from "../components/ui";
import { Badge, MiniCard } from "../components/cards";

export default function ProductPage({ id }: { id: string }) {
  const { t, l, lang } = useT();
  const s = useStore();
  const p = getProduct(id);
  const [opt, setOpt] = useState(p?.opts?.[0].id ?? "");
  const [n, setN] = useState(1);

  if (!p || p.active === false) return <div className="page"><PageHead title="" fallback="/catalog" /><Empty icon="search" title={t("p.notFound")} text="" /></div>;

  const fav = s.favs.includes(p.id);
  const price = priceOf(p, opt);
  const count = cartCount(s);
  const similar = PRODUCTS.filter((x) => x.cat === p.cat && x.id !== p.id).slice(0, 6);

  const add = () => {
    addToCart(p.id, opt, n);
    setN(1);
    haptic("medium");
    toast(t("added"));
  };

  return (
    <div className="page product">
      <div className="product-photo">
        <Photo src={pImg(p.id)} alt={l(p.name)} icon={getCategory(p.cat)?.icon} />
        <button type="button" className="roundbtn glass pp-back" aria-label="Back" onClick={() => back("/catalog")}><Icon name="chevron-left" size={20} stroke={2} /></button>
        <button type="button" className={"roundbtn glass pp-fav" + (fav ? " on" : "")} aria-label="♥"
          onClick={() => { toggleFav(p.id); haptic("light"); toast(t(fav ? "favRemoved" : "favAdded")); }}>
          <Icon name="heart" size={19} stroke={2} fill={fav} />
        </button>
      </div>

      <div className="product-sheet">
        <div className="product-meta">
          <Badge kind={p.badge} />
          <span className="rate rate-lg"><Icon name="star" size={13} fill stroke={0} />{p.rating.toFixed(1)} <i>· {t("p.reviews", { n: p.reviews })}</i></span>
        </div>
        <h1>{l(p.name)}</h1>
        <div className="product-price">
          <Price value={price} old={p.opts ? undefined : p.old} className="price-xl" />
          <span className="unit">{p.opts ? l(p.opts.find((o) => o.id === opt)!.name) : l(p.unit)}</span>
        </div>

        {p.opts && (
          <>
            <h2 className="label">{t("p.option")}</h2>
            <div className="opts">
              {p.opts.map((o) => (
                <button type="button" key={o.id} className={opt === o.id ? "on" : ""} onClick={() => { setOpt(o.id); setN(1); }}>
                  <span>{l(o.name)}</span><b>{money(o.price, lang)}</b>
                </button>
              ))}
            </div>
          </>
        )}

        <h2 className="label">{t("p.about")}</h2>
        <p className="product-desc">{l(p.desc)}.</p>

        <div className="perks">
          <span><Icon name="truck" size={15} stroke={1.75} />{t("delivery45", { min: 45 })}</span>
          <span><Icon name="store" size={15} stroke={1.75} />{t("mode.pickup")}</span>
        </div>

        {similar.length > 0 && (
          <>
            <h2 className="label">{t("p.similar")}</h2>
            <div className="mrow mrow-in">{similar.map((x) => <MiniCard key={x.id} p={x} />)}</div>
          </>
        )}
      </div>

      <div className="buybar">
        <Stepper qty={n} size="lg" onChange={(v) => setN(Math.max(1, Math.min(99, v)))} />
        <button type="button" className="btn btn-buy" onClick={add}>
          <span>{t("addShort")}</span><b>{money(price * n, lang)}</b>
        </button>
        {count > 0 && (
          <button type="button" className="buybar-cart" aria-label={t("toCart")} onClick={() => go("/cart")}>
            <Icon name="shopping-cart" size={20} stroke={1.9} /><b>{count}</b>
          </button>
        )}
      </div>
    </div>
  );
}
