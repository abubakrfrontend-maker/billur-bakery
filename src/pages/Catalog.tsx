import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES, PRODUCTS } from "../lib/db";
import { go } from "../lib/router";
import { useT } from "../i18n";
import { Empty, Icon, Sheet } from "../components/ui";
import { GridCard } from "../components/cards";

// One-shot hints from the home screen: focus the search field or open the filter sheet.
export const catalogIntent = { focus: false, sheet: false };

type Sort = "pop" | "cheap" | "exp" | "rate";
const norm = (s: string) => s.toLowerCase().replace(/[ʻʼ'`’‘]/g, "");

// Search and filter are kept at module level so they survive opening a product and coming back.
const memo = { q: "", sort: "pop" as Sort, sale: false };

export default function Catalog({ cat }: { cat: string }) {
  const { t, l } = useT();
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
    <div className="page catalog">
      <h1 className="bigtitle">{t("cat.title")}</h1>
      <div className="searchrow">
        <label className="search">
          <Icon name="search" size={17} stroke={2} />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} enterKeyHint="search" />
          {q && <button type="button" aria-label="Clear" onClick={() => { setQ(""); input.current?.focus(); }}><Icon name="x" size={15} stroke={2} /></button>}
        </label>
        <button type="button" className={"filterbtn" + (filtered ? " on" : "")} aria-label={t("sort.title")} onClick={() => setSheet(true)}>
          <Icon name="sliders-horizontal" size={17} stroke={1.9} />
        </button>
      </div>

      <div className="chips" ref={chips}>
        <button type="button" className={!cat ? "on" : ""} onClick={() => go("/catalog", { replace: true })}>
          <Icon name="layout-grid" size={15} stroke={1.75} />{t("all")}
        </button>
        {CATEGORIES.map((c) => (
          <button type="button" key={c.id} className={cat === c.id ? "on" : ""} onClick={() => go("/catalog/" + c.id, { replace: true })}>
            <Icon name={c.icon} size={15} stroke={1.75} />{l(c.name)}
          </button>
        ))}
      </div>

      {list.length
        ? <div className="grid">{list.map((p) => <GridCard key={p.id} p={p} />)}</div>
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
