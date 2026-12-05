import type { Product, Promo } from "../data/catalog";
import { getCategory, imgUrl } from "../lib/db";
import { addToCart, qtyOfProduct, setQty, toggleFav, useStore } from "../lib/store";
import { go } from "../lib/router";
import { haptic } from "../lib/telegram";
import { compact } from "../lib/format";
import { useT } from "../i18n";
import { Icon, Photo, Price, Stepper, pImg, toast } from "./ui";

const defaultOpt = (p: Product) => p.opts?.[0].id ?? "";

export function Badge({ kind }: { kind?: Product["badge"] }) {
  const { t } = useT();
  return kind ? <span className={"badge badge-" + kind}>{t(`badge.${kind}`)}</span> : null;
}

export function Rating({ p }: { p: Product }) {
  return (
    <span className="rate" style={p.reviews ? undefined : { visibility: "hidden" }}>
      <Icon name="star" size={10} fill stroke={0} />
      {p.rating.toFixed(1)} <i>({compact(p.reviews)})</i>
    </span>
  );
}

function useAdd(p: Product) {
  const { t } = useT();
  return (e: React.MouseEvent) => {
    e.stopPropagation();
    addToCart(p.id, defaultOpt(p));
    haptic("light");
    toast(t("added"));
  };
}

// Small card: the home screen's "popular" row (three across, as in the reference).
export function MiniCard({ p }: { p: Product }) {
  const { l } = useT();
  const s = useStore();
  const q = qtyOfProduct(s, p.id);
  const add = useAdd(p);
  return (
    <article className="mcard" onClick={() => go("/product/" + p.id)}>
      <div className="mcard-img">
        <Photo src={pImg(p.id, true)} alt={l(p.name)} icon={getCategory(p.cat)?.icon} />
        <Badge kind={p.badge} />
      </div>
      <div className="mcard-body">
        <h3>{l(p.name)}</h3>
        <p>{l(p.desc)}</p>
        <Rating p={p} />
        <div className="mcard-foot">
          <Price value={p.price} />
          <button type="button" className={"plus" + (q ? " plus-on" : "")} aria-label="+" onClick={add}>
            {q ? <span>{q}</span> : <Icon name="plus" size={12} stroke={2.5} />}
          </button>
        </div>
      </div>
    </article>
  );
}

// Catalogue card: two across, readable sizes, stepper once the product is in the cart.
export function GridCard({ p }: { p: Product }) {
  const { l, t } = useT();
  const s = useStore();
  const opt = defaultOpt(p);
  const q = s.cart.find((c) => c.id === p.id && c.opt === opt)?.qty ?? 0;
  const fav = s.favs.includes(p.id);
  const add = useAdd(p);
  return (
    <article className="gcard" onClick={() => go("/product/" + p.id)}>
      <div className="gcard-img">
        <Photo src={pImg(p.id, true)} alt={l(p.name)} icon={getCategory(p.cat)?.icon} />
        <Badge kind={p.badge} />
        <button type="button" className={"favbtn" + (fav ? " on" : "")} aria-label="♥"
          onClick={(e) => { e.stopPropagation(); toggleFav(p.id); haptic("light"); toast(t(fav ? "favRemoved" : "favAdded")); }}>
          <Icon name="heart" size={15} stroke={2} fill={fav} />
        </button>
      </div>
      <div className="gcard-body">
        <h3>{l(p.name)}</h3>
        <p>{l(p.desc)}</p>
        <Rating p={p} />
        <div className="gcard-foot">
          <Price value={p.price} old={p.old} />
          {q
            ? <Stepper qty={q} size="sm" onChange={(n) => { setQty(p.id, opt, n); haptic("light"); }} />
            : <button type="button" className="plus plus-lg" aria-label="+" onClick={add}><Icon name="plus" size={16} stroke={2.5} /></button>}
        </div>
      </div>
    </article>
  );
}

// Light promo banner (reference: "Weekend special · 20% OFF").
export function PromoBanner({ promo, onClick, cta }: { promo: Promo; onClick: () => void; cta: string }) {
  const { l, t } = useT();
  return (
    <section className="promo" onClick={onClick}>
      <Photo src={imgUrl(promo.img)} className="promo-img" icon="cake-slice" />
      <div className="promo-text">
        <span className="promo-tag">{l(promo.tag)}</span>
        <strong>{l(promo.title)}</strong>
        <span className="promo-sub">{l(promo.text)}</span>
        <span className="cta cta-sm">{cta}<i><Icon name="arrow-right" size={9} stroke={2.75} /></i></span>
      </div>
      {promo.kind === "percent"
        ? <div className="promo-badge"><b>{promo.value}<small>%</small></b><span>{t("badge.sale")}</span></div>
        : <div className="promo-badge"><Icon name="truck" size={20} stroke={1.75} /><span>{t("sum.free")}</span></div>}
    </section>
  );
}
