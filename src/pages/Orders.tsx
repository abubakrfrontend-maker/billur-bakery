import { BRANCHES, getCategory, getProduct, optionOf } from "../lib/db";
import { useEffect, useState } from "react";
import { STEPS, cancelOrder, justPlaced, markSeen, reorder, statusOf, unreadOrders, useStore, type Order, type Status } from "../lib/store";
import { go } from "../lib/router";
import { haptic } from "../lib/telegram";
import { dateTime, money } from "../lib/format";
import { useT, type Key } from "../i18n";
import { Empty, Icon, PageHead, Photo, SumRows, pImg, toast } from "../components/ui";
import type { IconName } from "../components/icons";
import TrackMap from "../components/TrackMap";

const stKey = (st: Status, o: Order): Key =>
  st === "way" && o.mode === "pickup" ? "st.ready" : st === "done" && o.mode === "pickup" ? "st.given" : (`st.${st}` as Key);
const stIcon: Record<string, IconName> = { new: "clipboard-list", cooking: "flame", way: "truck", done: "circle-check" };

function StatusPill({ o }: { o: Order }) {
  const { t } = useT();
  const st = statusOf(o);
  return <span className={"stpill st-" + st}>{t(stKey(st, o))}</span>;
}

export function OrderPage({ id }: { id: string }) {
  const { t, l, lang } = useT();
  const s = useStore();
  const o = s.orders.find((x) => x.id === id);
  // Arriving here right after checkout leaves the order unread, so the red dot shows on the Profile tab.
  const [arrived] = useState(() => justPlaced.id === id);
  const stNow = o ? statusOf(o) : "";
  useEffect(() => {
    justPlaced.id = "";
    if (!arrived) markSeen([id]);
  }, [arrived, id, stNow]);

  if (!o) return <div className="page"><PageHead title={t("orders.title")} fallback="/orders" /><Empty icon="receipt" title={t("orders.empty")} text="" /></div>;

  const st = statusOf(o);
  const fresh = Date.now() - o.at < 15000;
  const idx = STEPS.indexOf(st as (typeof STEPS)[number]);
  const branch = BRANCHES.find((b) => b.id === o.place);

  return (
    <div className="page order">
      <PageHead title={t("order.no", { no: o.no })} fallback="/orders" right={<StatusPill o={o} />} />

      {fresh && st !== "cancelled" && (
        <div className="okhero">
          <div className="okhero-ic"><Icon name="check" size={30} stroke={2.5} /></div>
          <h2>{t("order.done")}</h2>
          <p>{t("order.doneText")}</p>
        </div>
      )}

      {st === "cancelled" ? (
        <div className="card cancelled"><Icon name="x" size={18} stroke={2.25} />{t("order.cancelled")}</div>
      ) : (
        <ol className="track">
          {STEPS.map((k, i) => (
            <li key={k} className={i < idx ? "past" : i === idx ? "now" : ""}>
              <span><Icon name={k === "way" && o.mode === "pickup" ? "store" : stIcon[k]} size={17} stroke={1.9} /></span>
              <b>{t(stKey(k, o))}</b>
            </li>
          ))}
        </ol>
      )}

      {o.courierName && (st === "way" || st === "done") && (
        <div className="card courier-card">
          <span className="row-ic"><Icon name="bike" size={18} stroke={1.9} /></span>
          <div className="row-main">
            <span>{lang === "ru" ? "Курьер" : "Kuryer"}</span><b>{o.courierName}</b>
            {st === "way" && o.arrivedAt && <em className="arrived">{lang === "ru" ? "У вашей двери" : "Eshik oldida"}</em>}
            {st === "way" && !o.arrivedAt && o.etaAt && o.etaAt > Date.now() && <em>{lang === "ru" ? `≈ ${Math.max(1, Math.round((o.etaAt - Date.now()) / 60000))} мин` : `≈ ${Math.max(1, Math.round((o.etaAt - Date.now()) / 60000))} daqiqa`}</em>}
          </div>
          {o.courierPhone && st === "way" && <a className="roundbtn" href={"tel:" + o.courierPhone.replace(/\s/g, "")} aria-label="call"><Icon name="phone" size={17} stroke={2} /></a>}
        </div>
      )}
      {st === "way" && o.courierLoc && Date.now() - o.courierLoc.at < 10 * 60000 && (
        <div className="pad-x"><TrackMap courier={o.courierLoc} home={o.lat !== undefined && o.lng !== undefined ? { lat: o.lat, lng: o.lng } : null} /></div>
      )}

      <h2 className="label pad-x">{t("order.items")}</h2>
      <ul className="lines lines-sm">
        {o.lines.map((c) => {
          const p = getProduct(c.id);
          return (
            <li key={c.id + c.opt} onClick={() => p && go("/product/" + p.id)}>
              <div className="line-img"><Photo src={pImg(c.id, true)} icon={p ? getCategory(p.cat)?.icon : "package"} /></div>
              <div className="line-body">
                <h3>{p ? l(p.name) : c.id}</h3>
                <span className="line-unit">{p ? (p.opts ? l(optionOf(p, c.opt)!.name) : l(p.unit)) : ""}</span>
              </div>
              <div className="line-right"><b>{money(c.price * c.qty, lang)}</b><span>× {c.qty}</span></div>
            </li>
          );
        })}
      </ul>

      <h2 className="label pad-x">{t("order.details")}</h2>
      <ul className="rows rows-info">
        <li><span className="row-ic"><Icon name={o.mode === "delivery" ? "map-pin" : "store"} size={17} stroke={1.75} /></span>
          <div className="row-main"><span>{t(o.mode === "delivery" ? "mode.delivery" : "mode.pickup")}</span><b>{branch ? `${l(branch.name)}, ${l(branch.addr)}` : o.place}</b></div></li>
        {o.recipient && <li><span className="row-ic"><Icon name="user-round" size={17} stroke={1.75} /></span>
          <div className="row-main"><span>{t("rcp.label")}</span><b>{o.recipient.name}, {o.recipient.phone}</b></div></li>}
        <li><span className="row-ic"><Icon name="clock" size={17} stroke={1.75} /></span>
          <div className="row-main"><span>{t("co.time")}</span><b>{o.time === "asap" ? t(o.mode === "delivery" ? "time.asap" : "time.ready") : t("time.today", { t: o.time })}</b></div></li>
        <li><span className="row-ic"><Icon name="user" size={17} stroke={1.75} /></span>
          <div className="row-main"><span>{o.name}</span><b>{o.phone}</b></div></li>
        <li><span className="row-ic"><Icon name={o.pay === "cash" ? "banknote" : "credit-card"} size={17} stroke={1.75} /></span>
          <div className="row-main"><span>{t("co.pay")}</span><b>{t(o.pay === "cash" ? "pay.cash" : "pay.card")}</b></div></li>
        {o.comment && <li><span className="row-ic"><Icon name="message-circle" size={17} stroke={1.75} /></span>
          <div className="row-main"><span>{t("co.comment")}</span><b>{o.comment}</b></div></li>}
      </ul>

      <div className="card">
        <SumRows subtotal={o.subtotal} discount={o.discount} delivery={o.delivery} total={o.total} showDelivery={o.mode === "delivery"} />
      </div>

      <div className="pad stack">
        <button type="button" className="btn btn-wide" onClick={() => { reorder(o); haptic("success"); toast(t("order.reordered")); go("/cart"); }}>
          <Icon name="rotate-ccw" size={16} stroke={2} />{t("order.reorder")}
        </button>
        {st === "new" && <button type="button" className="btn btn-wide btn-outline danger" onClick={() => { haptic("light"); cancelOrder(o.id).catch(() => toast(t("err.server"))); }}>{t("order.cancel")}</button>}
        {fresh && <button type="button" className="btn btn-wide btn-ghost" onClick={() => go("/", { replace: true })}>{t("order.home")}</button>}
      </div>
    </div>
  );
}

export default function Orders() {
  const { t, l, lang } = useT();
  const s = useStore();
  // Dots stay on the cards during this visit; the list itself counts as "seen".
  const [unread] = useState(() => new Set(unreadOrders(s).map((o) => o.id)));
  useEffect(() => { markSeen(); }, [s.orders.map((o) => statusOf(o)).join()]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="page">
      <PageHead title={t("orders.title")} fallback="/profile" />
      {s.orders.length === 0
        ? <Empty icon="receipt" title={t("orders.empty")} text={t("orders.emptyText")}
            action={<button type="button" className="btn" onClick={() => go("/catalog")}>{t("toMenu")}</button>} />
        : (
          <div className="ordlist">
            {s.orders.map((o) => (
              <article key={o.id} className="ordcard" onClick={() => go("/order/" + o.id)}>
                <header><b>{unread.has(o.id) && <i className="dot dot-inline" />}{t("order.no", { no: o.no })}</b><StatusPill o={o} /></header>
                <p>{dateTime(o.at, lang)} · {t("orders.count", { n: o.lines.reduce((n, c) => n + c.qty, 0) })}</p>
                <div className="ord-thumbs">
                  {o.lines.slice(0, 5).map((c) => {
                    const p = getProduct(c.id);
                    return <Photo key={c.id + c.opt} src={pImg(c.id, true)} alt={p ? l(p.name) : ""} icon={p ? getCategory(p.cat)?.icon : "package"} />;
                  })}
                  {o.lines.length > 5 && <span>+{o.lines.length - 5}</span>}
                </div>
                <footer>
                  <strong>{money(o.total, lang)}</strong>
                  <button type="button" className="btn btn-sm btn-outline" onClick={(e) => { e.stopPropagation(); reorder(o); haptic("success"); toast(t("order.reordered")); go("/cart"); }}>
                    <Icon name="rotate-ccw" size={13} stroke={2} />{t("order.reorder")}
                  </button>
                </footer>
              </article>
            ))}
          </div>
        )}
    </div>
  );
}
