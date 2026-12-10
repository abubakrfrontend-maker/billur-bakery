// Menu, layout "Pinterest" (directions/menu/v6): photo cards of different heights in two columns,
// name, price and + on the photo; search, category chips and a sort switch above.
import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES, PRODUCTS, getCategory } from "../lib/db";
import type { Product } from "../data/catalog";
import { addToCart, qtyOfProduct, toggleFav, useStore } from "../lib/store";
import { go } from "../lib/router";
import { haptic } from "../lib/telegram";
import { money } from "../lib/format";
import { useT } from "../i18n";
import { Empty, Icon, Photo, Sheet, pImg, toast, useTopTitle } from "../components/ui";
import { useFullscreen } from "../lib/telegram";

// Card heights repeat in this order, so the two columns stagger like a pin board.
const HEIGHTS = [230, 180, 200, 250, 230, 180, 200, 170];

function PinCard({ p, h }: { p: Product; h: number }) {
  const { t, l, lang } = useT();
  const s = useStore();
  const fav = s.favs.includes(p.id);
  const q = qtyOfProduct(s, p.id);
  return (
    <article className="mn-card" style={{ height: h / 16 + "rem" }} onClick={() => go("/product/" + p.id)}>
      <Photo src={pImg(p.id, true)} alt={l(p.name)} icon={getCategory(p.cat)?.icon} className="mn-img" />
      {p.badge && <i className={"mn-tag badge-" + p.badge}>{t(`badge.${p.badge}`)}</i>}
      <button type="button" className={"mn-fav" + (fav ? " on" : "")} aria-label="♥"
        onClick={(e) => { e.stopPropagation(); toggleFav(p.id); haptic("light"); toast(t(fav ? "favRemoved" : "favAdded")); }}>
        <Icon name="heart" size={15} stroke={2.2} fill={fav} />
      </button>
      <div className="mn-in">
        <div><b>{l(p.name)}</b><span>{money(p.price, lang)}{p.old ? <s>{money(p.old, lang)}</s> : null}</span></div>
        <button type="button" className={"mn-add" + (q ? " on" : "")} aria-label="+"
          onClick={(e) => { e.stopPropagation(); addToCart(p.id, p.opts?.[0].id ?? ""); haptic("light"); toast(t("added")); }}>
          {q ? <span>{q}</span> : <Icon name="plus" size={16} stroke={2.6} />}
        </button>
      </div>
    </article>
  );
}

// One-shot hints from the home screen: focus the search field or open the filter sheet.
export const catalogIntent = { focus: false, sheet: false };

type Sort = "pop" | "cheap" | "exp" | "rate";
const norm = (s: string) => s.toLowerCase().replace(/[ʻʼ'`’‘]/g, "");

// Search and filter are kept at module level so they survive opening a product and coming back.
const memo = { q: "", sort: "pop" as Sort, sale: false };

export default function Catalog({ cat }: { cat: string }) {
  const { t, l } = useT();
  useTopTitle(t("cat.title"));
  const fs = useFullscreen();
  const [q, setQ] = useState(memo.q);
  const [sort, setSort] = useState<Sort>(memo.sort);
  const [sale, setSale] = useState(memo.sale);
  const [sheet, setSheet] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const chips = useRef<HTMLDivElement>(null);

  useEffect(() => { memo.q = q; memo.sort = sort; memo.sale = sale; }, [q, sort, sale]);
  useEffect(() => {
    if (catalogIntent.focus) input.current?.focus();
    if (catalogIntent.sheet) setSheet(true);
    catalogIntent.focus = catalogIntent.sheet = false;
  }, []);
  useEffect(() => {
    chips.current?.querySelector(".on")?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [cat]);

  const list = useMemo(() => {
    const needle = norm(q.trim());
    const text = (p: (typeof PRODUCTS)[0]) => {
      const c = CATEGORIES.find((x) => x.id === p.cat);
      return norm([p.name.uz, p.name.ru, p.desc.uz, p.desc.ru, c?.name.uz, c?.name.ru].join(" "));
    };
    // A search looks through every category; without one the chosen category applies.
    const r = PRODUCTS.filter((p) => (needle ? text(p).includes(needle) : !cat || p.cat === cat) && (!sale || p.old));
    const by: Record<Sort, (a: typeof r[0], b: typeof r[0]) => number> = {
      pop: (a, b) => b.reviews - a.reviews, cheap: (a, b) => a.price - b.price,
      exp: (a, b) => b.price - a.price, rate: (a, b) => b.rating - a.rating || b.reviews - a.reviews,
    };
    return r.slice().sort(by[sort]);
  }, [q, cat, sort, sale]);

  const filtered = sort !== "pop" || sale;
  const sorts: Sort[] = ["pop", "cheap", "exp", "rate"];

  return (
    <div className="page catalog mn">
      {!fs && <div className="mn-ttl"><h1>{t("cat.title")}</h1>
        <button type="button" className="tb-btn" aria-label={t("fav.title")} onClick={() => go("/favorites")}><Icon name="heart" size={22} stroke={1.8} /></button></div>}
      <div className="searchrow mn-sbar">
        <label className="search">
          <Icon name="search" size={17} stroke={2} />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} enterKeyHint="search" />
          {q && <button type="button" aria-label="Clear" onClick={() => { setQ(""); input.current?.focus(); }}><Icon name="x" size={15} stroke={2} /></button>}
        </label>
        <button type="button" className={"filterbtn" + (filtered ? " on" : "")} aria-label={t("sort.title")} onClick={() => setSheet(true)}>
          <Icon name="sliders-horizontal" size={18} stroke={2} />{filtered && <i />}
        </button>
        {fs && <button type="button" className="filterbtn" aria-label={t("fav.title")} onClick={() => go("/favorites")}><Icon name="heart" size={18} stroke={2} /></button>}
      </div>

      <div className="mn-chips" ref={chips}>
        <button type="button" className={!cat ? "on" : ""} onClick={() => go("/catalog", { replace: true })}>{t("all")}</button>
        {CATEGORIES.map((c) => (
          <button type="button" key={c.id} className={cat === c.id ? "on" : ""} onClick={() => go("/catalog/" + c.id, { replace: true })}>{l(c.name)}</button>
        ))}
      </div>

      <div className="mn-sort">
        <span>{t("cat.count", { n: list.length })}</span>
        <button type="button" onClick={() => setSheet(true)}>{t(`sort.${sort}`)}<Icon name="chevron-down" size={15} stroke={2.4} /></button>
      </div>

      {list.length
        ? <div className="mn-mas">{list.map((p, i) => <PinCard key={p.id} p={p} h={HEIGHTS[i % HEIGHTS.length]} />)}</div>
        : <Empty icon="search" title={t("cat.none")} text={t("cat.noneText")} />}

      <Sheet open={sheet} onClose={() => setSheet(false)} title={t("sort.title")}>
        <div className="optlist">
          {sorts.map((k) => (
            <button type="button" key={k} className={sort === k ? "on" : ""} onClick={() => setSort(k)}>
              {t(`sort.${k}`)}<i>{sort === k && <Icon name="check" size={14} stroke={3} />}</i>
            </button>
          ))}
          <button type="button" className={"opt-switch" + (sale ? " on" : "")} onClick={() => setSale(!sale)}>
            {t("sort.sale")}<em />
          </button>
        </div>
        <div className="sheet-actions">
          <button type="button" className="btn btn-ghost" onClick={() => { setSort("pop"); setSale(false); }}>{t("reset")}</button>
          <button type="button" className="btn" onClick={() => setSheet(false)}>{t("show")} · {list.length}</button>
        </div>
      </Sheet>
    </div>
  );
}
