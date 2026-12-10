// Product page, layout "Markazdagi taom" (directions/product/v2): the photo on a round plate in the middle,
// name, options as a switch, big price, a facts strip, description and things that go with it.
import { useState } from "react";
import { PRODUCTS, getCategory, getProduct, priceOf } from "../lib/db";
import type { Product } from "../data/catalog";
import { addToCart, qtyOfProduct, toggleFav, useStore } from "../lib/store";
import { back, go } from "../lib/router";
import { haptic } from "../lib/telegram";
import { compact, money, num } from "../lib/format";
import { useT } from "../i18n";
import { Empty, Icon, PageHead, Photo, Stepper, pImg, toast, useTopTitle } from "../components/ui";

/** "Goes well with": drinks first (for anything that is not a drink), then the same category. */
function matches(p: Product) {
  const drinks = p.cat === "ichimlik" ? [] : PRODUCTS.filter((x) => x.cat === "ichimlik");
  const same = PRODUCTS.filter((x) => x.cat === p.cat && x.id !== p.id).sort((a, b) => b.reviews - a.reviews);
  return [...drinks.slice(0, 2), ...same].slice(0, 6);
}

export default function ProductPage({ id }: { id: string }) {
  const { t, l, lang } = useT();
  const s = useStore();
  const p = getProduct(id);
  const [opt, setOpt] = useState(p?.opts?.[0].id ?? "");
  const [n, setN] = useState(1);
  const catOf = p ? getCategory(p.cat) : undefined;
  useTopTitle(catOf ? l(catOf.name) : "");

  if (!p || p.active === false) return <div className="page"><PageHead title="" fallback="/catalog" /><Empty icon="search" title={t("p.notFound")} text="" /></div>;

  const fav = s.favs.includes(p.id);
  const price = priceOf(p, opt);
  const cat = getCategory(p.cat);
  const facts: [string, string][] = [
    ...(p.weight ? [[p.weight, t("pd.weight")] as [string, string]] : []),
    ...(p.kcal ? [[num(p.kcal), t("pd.kcal")] as [string, string]] : []),
    ...(p.shelf ? [[t("pd.days", { n: p.shelf }), t("pd.shelf")] as [string, string]] : []),
    ...(p.reviews ? [[compact(p.reviews), t("pd.rating")] as [string, string]] : []),
  ];
  const add = () => {
    addToCart(p.id, opt, n);
    setN(1);
    haptic("medium");
    toast(t("added"));
  };

  return (
    <div className="page pd">
      <div className="pd-stage">
        <div className="pd-bar">
          <button type="button" className="roundbtn" aria-label="Back" onClick={() => back("/catalog")}><Icon name="chevron-left" size={21} stroke={2.2} /></button>
          <b>{cat ? l(cat.name) : ""}</b>
          <button type="button" className={"roundbtn" + (fav ? " pd-fav-on" : "")} aria-label="♥"
            onClick={() => { toggleFav(p.id); haptic("light"); toast(t(fav ? "favRemoved" : "favAdded")); }}>
            <Icon name="heart" size={19} stroke={2} fill={fav} />
          </button>
        </div>
        <div className="pd-plate">
          <Photo src={pImg(p.id)} alt={l(p.name)} icon={cat?.icon} />
          {p.reviews > 0 && <i><Icon name="star" size={14} fill stroke={0} />{p.rating.toFixed(1)}</i>}
          {p.badge && <em className={"pd-badge badge-" + p.badge}>{t(`badge.${p.badge}`)}</em>}
        </div>
        <h1>{l(p.name)}</h1>
        <p className="pd-sub">{l(p.desc)}</p>
        {p.opts && p.opts.length > 1 && (
          <div className="pd-seg" style={{ gridTemplateColumns: `repeat(${p.opts.length}, auto)` }}>
            {p.opts.map((o) => (
              <button type="button" key={o.id} className={opt === o.id ? "on" : ""} onClick={() => { setOpt(o.id); setN(1); haptic("light"); }}>{l(o.name).split(" · ")[0]}</button>
            ))}
          </div>
        )}
        <div className="pd-price">{num(price)} <small>{lang === "ru" ? "сум" : "soʻm"}</small>{!p.opts && p.old ? <s>{num(p.old)}</s> : null}</div>
        <p className="pd-unit">{p.opts ? l(p.opts.find((o) => o.id === opt)!.name) : l(p.unit)}</p>
      </div>

      {facts.length > 0 && (
        <div className="pd-stats" style={{ gridTemplateColumns: `repeat(${facts.length}, 1fr)` }}>
          {facts.map(([v, k]) => <div key={k}><b>{v}</b><span>{k}</span></div>)}
        </div>
      )}

      <div className="pd-body">
        <h2 className="pd-lbl">{t("p.about")}</h2>
        <p className="pd-desc">{p.long ? l(p.long) : l(p.desc) + "."}</p>
        {matches(p).length > 0 && <>
          <h2 className="pd-lbl">{t("pd.match")}</h2>
          <div className="pd-sim">
            {matches(p).map((x) => (
              <button type="button" key={x.id} onClick={() => go("/product/" + x.id)}>
                <Photo src={pImg(x.id, true)} alt={l(x.name)} icon={getCategory(x.cat)?.icon} className="pd-sim-img" />
                <b>{l(x.name)}</b><span>{money(x.price, lang)}</span>
                {qtyOfProduct(s, x.id) > 0 && <i>{qtyOfProduct(s, x.id)}</i>}
              </button>
            ))}
          </div>
        </>}
      </div>

      <div className="buybar pd-buybar">
        <Stepper qty={n} size="lg" onChange={(v) => setN(Math.max(1, Math.min(99, v)))} />
        <button type="button" className="btn btn-buy" onClick={add}>
          <span>{t("addShort")}</span><b>{money(price * n, lang)}</b>
        </button>
      </div>
    </div>
  );
}
