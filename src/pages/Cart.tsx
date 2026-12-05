import { useState } from "react";
import { SHOP, getCategory, getProduct, optionOf } from "../lib/db";
import { canOrder, cartLines, checkPromo, clearCart, setQty, setState, totals, useStore } from "../lib/store";
import { go } from "../lib/router";
import { haptic } from "../lib/telegram";
import { money } from "../lib/format";
import { useT } from "../i18n";
import { Empty, Icon, Photo, Price, Stepper, SumRows, pImg, toast } from "../components/ui";

export function PromoField() {
  const { t, lang } = useT();
  const s = useStore();
  const [code, setCode] = useState("");
  const [err, setErr] = useState("");
  const subtotal = cartLines(s).reduce((n, l) => n + l.sum, 0);
  const active = s.promo && !checkPromo(s, s.promo, subtotal).error ? s.promo : "";

  const apply = () => {
    if (!code.trim()) return;
    const r = checkPromo(s, code, subtotal);
    if (r.error) {
      setErr(r.error === "min" ? t("promo.min", { sum: money(r.promo!.minTotal, lang) }) : t(`promo.${r.error}`));
      haptic("error");
      return;
    }
    setState({ promo: r.promo!.code });
    setCode(""); setErr("");
    haptic("success");
    toast(t("promo.applied"));
  };

  if (active) {
    return (
      <div className="promofield promofield-on">
        <Icon name="ticket-percent" size={18} stroke={1.75} />
        <span><b>{active}</b>{t("promo.applied")}</span>
        <button type="button" aria-label={t("delete")} onClick={() => { setState({ promo: "" }); toast(t("promo.removed")); }}><Icon name="x" size={15} stroke={2} /></button>
      </div>
    );
  }
  return (
    <>
      <form className={"promofield" + (err ? " bad" : "")} onSubmit={(e) => { e.preventDefault(); apply(); }}>
        <Icon name="ticket-percent" size={18} stroke={1.75} />
        <input value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setErr(""); }} placeholder={t("promo.ph")}
          autoCapitalize="characters" autoCorrect="off" spellCheck={false} maxLength={16} />
        <button type="submit" disabled={!code.trim()}>{t("promo.apply")}</button>
      </form>
      {err && <p className="field-err">{err}</p>}
    </>
  );
}

export default function Cart() {
  const { t, l, lang } = useT();
  const s = useStore();
  const lines = cartLines(s);
  const tt = totals(s, "delivery");

  if (!lines.length) {
    return (
      <div className="page">
        <h1 className="bigtitle">{t("cart.title")}</h1>
        <Empty icon="shopping-cart" title={t("cart.empty")} text={t("cart.emptyText")}
          action={<button type="button" className="btn" onClick={() => go("/catalog")}>{t("toMenu")}</button>} />
      </div>
    );
  }

  const pct = tt.freeLeft ? Math.min(100, Math.round((tt.subtotal / SHOP.freeDeliveryFrom) * 100)) : 100;
  const tooSmall = tt.subtotal < SHOP.minOrder;

  return (
    <div className="page cart">
      <div className="titlerow">
        <h1 className="bigtitle">{t("cart.title")}</h1>
        <button type="button" className="linkbtn" onClick={() => { clearCart(); haptic("light"); }}><Icon name="trash-2" size={14} stroke={1.9} />{t("cart.clear")}</button>
      </div>

      <div className={"freebar" + (tt.freeLeft ? "" : " done")}>
        <span><Icon name="truck" size={15} stroke={1.9} />{tt.freeLeft ? t("freeLeft", { sum: money(tt.freeLeft, lang) }) : t("freeReached")}</span>
        <i><b style={{ width: pct + "%" }} /></i>
      </div>

      <ul className="lines">
        {lines.map((c) => {
          const p = getProduct(c.id)!;
          return (
            <li key={c.id + c.opt}>
              <div className="line-img" onClick={() => go("/product/" + p.id)}><Photo src={pImg(p.id, true)} alt={l(p.name)} icon={getCategory(p.cat)?.icon} /></div>
              <div className="line-body">
                <h3 onClick={() => go("/product/" + p.id)}>{l(p.name)}</h3>
                <span className="line-unit">{p.opts ? l(optionOf(p, c.opt)!.name) : l(p.unit)}</span>
                <div className="line-foot">
                  <Price value={c.sum} />
                  <Stepper qty={c.qty} size="sm" onChange={(n) => { setQty(c.id, c.opt, n); haptic("light"); }} />
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <PromoField />

      <div className="card">
        <SumRows subtotal={tt.subtotal} discount={tt.discount} delivery={tt.delivery} total={tt.total} />
      </div>

      {tooSmall && <p className="field-err center">{t("minOrder", { sum: money(SHOP.minOrder, lang) })}</p>}
      {!SHOP.open && <p className="field-err center">{t("closed", { hours: SHOP.workHours })}</p>}
      {!canOrder && <p className="field-err center">{t("needTelegram")}</p>}

      <div className="stickycta">
        <button type="button" className="btn btn-wide" disabled={tooSmall || !SHOP.open || !canOrder} onClick={() => go("/checkout")}>
          <span>{t("checkoutCta")}</span><b>{money(tt.total, lang)}</b>
        </button>
      </div>
    </div>
  );
}
