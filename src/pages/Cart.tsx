import { useState } from "react";
import { SHOP, getCategory, getProduct, optionOf } from "../lib/db";
import { canOrder, cartLines, checkPromo, clearCart, setQty, setState, totals, useStore, type Mode } from "../lib/store";
import { go } from "../lib/router";
import { haptic } from "../lib/telegram";
import { money, num } from "../lib/format";
import { useT } from "../i18n";
import { Empty, Icon, Mark, Photo, Stepper, pImg, toast, useTopTitle } from "../components/ui";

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

/** Delivery or pickup, chosen in the cart; the checkout opens with the same choice. */
export const cartMode: { v: Mode } = { v: "delivery" };

export default function Cart() {
  const { t, l, lang } = useT();
  const s = useStore();
  const [mode, setMode] = useState<Mode>(cartMode.v);
  useTopTitle(t("cart.title"));
  const lines = cartLines(s);
  const tt = totals(s, mode);
  const pick = (m: Mode) => { cartMode.v = m; setMode(m); haptic("light"); };

  if (!lines.length) {
    return (
      <div className="page">
        <h1 className="bigtitle">{t("cart.title")}</h1>
        <Empty icon="shopping-cart" title={t("cart.empty")} text={t("cart.emptyText")}
          action={<button type="button" className="btn" onClick={() => go("/catalog")}>{t("toMenu")}</button>} />
      </div>
    );
  }

  const tooSmall = tt.subtotal < SHOP.minOrder;
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()} · ${now.toTimeString().slice(0, 5)}`;

  return (
    <div className="page cart ct">
      <div className="ct-ttl">
        <h1>{t("cart.title")}</h1>
        <button type="button" className="ct-clr" onClick={() => { clearCart(); haptic("light"); }}><Icon name="trash-2" size={14} stroke={2} />{t("cart.clear")}</button>
      </div>

      <div className="ct-mode">
        <button type="button" className={mode === "delivery" ? "on" : ""} onClick={() => pick("delivery")}><Icon name="truck" size={16} stroke={2} />{t("mode.delivery")}</button>
        <button type="button" className={mode === "pickup" ? "on" : ""} onClick={() => pick("pickup")}><Icon name="store" size={16} stroke={2} />{t("mode.pickup")}</button>
      </div>

      <div className="ct-receipt">
        <div className="ct-rh"><Mark width={54} /><b>BILLUR BAKERY</b><small>{stamp}</small></div>
        <div className="ct-dash" />
        {lines.map((c) => {
          const p = getProduct(c.id)!;
          return (
            <div className="ct-it" key={c.id + c.opt}>
              <button type="button" className="ct-ph" onClick={() => go("/product/" + p.id)}><Photo src={pImg(p.id, true)} alt={l(p.name)} icon={getCategory(p.cat)?.icon} /></button>
              <div className="ct-t" onClick={() => go("/product/" + p.id)}>
                <b>{l(p.name)}</b>
                {p.opts && <em>{l(optionOf(p, c.opt)!.name)}</em>}
                <small>{c.qty} × {num(c.price)}</small>
              </div>
              <div className="ct-r">
                <b>{num(c.sum)}</b>
                <Stepper qty={c.qty} size="sm" onChange={(n) => { setQty(c.id, c.opt, n); haptic("light"); }} />
              </div>
            </div>
          );
        })}
        <div className="ct-dash" />
        <div className="ct-rl"><span>{t("sum.items")}</span><span>{num(tt.subtotal)}</span></div>
        {tt.discount > 0 && <div className="ct-rl ok"><span>{t("sum.discount")}</span><span>−{num(tt.discount)}</span></div>}
        {mode === "delivery" && <div className="ct-rl"><span>{t("sum.delivery")}</span><span>{tt.delivery ? num(tt.delivery) : t("sum.free")}</span></div>}
        {mode === "delivery" && tt.freeLeft > 0 && <div className="ct-rl hint"><span>{t("freeLeft", { sum: money(tt.freeLeft, lang) })}</span></div>}
        <div className="ct-rl big"><span>{t("sum.totalCaps")}</span><span>{money(tt.total, lang)}</span></div>
        <div className="ct-bars" />
        <div className="ct-thanks">{t("ct.thanks")}</div>
      </div>

      <div className="ct-promo"><PromoField /></div>

      {tooSmall && <p className="field-err center">{t("minOrder", { sum: money(SHOP.minOrder, lang) })}</p>}
      {!SHOP.open && <p className="field-err center">{t("closed", { hours: SHOP.workHours })}</p>}
      {!canOrder && <p className="field-err center">{t("needTelegram")}</p>}

      <div className="stickycta">
        <button type="button" className="btn btn-wide ct-go" disabled={tooSmall || !SHOP.open || !canOrder} onClick={() => go("/checkout")}>
          <span>{t("checkoutCta")}</span><b>{money(tt.total, lang)}</b>
        </button>
      </div>
    </div>
  );
}
