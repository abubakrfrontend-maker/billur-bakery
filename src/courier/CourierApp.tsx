// Courier mode of the mini app (adapted from the MUSA shop's src/courier: CourierApp, CourierOrdersPage,
// OrderDetail, CourierProfilePage). Two sections: orders (new / on the way / delivered today) and profile
// (stats, cash in hand, history). Shown instead of the shop when /api/auth says the user is a courier.
import { useCallback, useEffect, useRef, useState } from "react";
import { mapLinks } from "../lib/geo";
import { haptic, setBackButton } from "../lib/telegram";
import { num } from "../lib/format";
import { Empty, Icon, Logo, Sheet, ToastHost, toast } from "../components/ui";
import HoldButton from "./HoldButton";
import { byRoute, chime, courierApi, distanceKm, unlockChime, useCourierLocation, useOverview, type CourierOrder, type Point } from "./api";
import { showView } from "./mode";
import { useCT, type CKey } from "./text";

type Tab = "new" | "way" | "done";
const PROBLEMS = ["no_answer", "no_address", "refused"] as const;
const p2 = (n: number) => String(n).padStart(2, "0");
const clock = (ts: number) => { const d = new Date(ts); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };

export default function CourierApp() {
  const { ct, lang } = useCT();
  const [page, setPage] = useState<"orders" | "profile">(location.hash === "#/profile" ? "profile" : "orders");
  const [tab, setTab] = useState<Tab>("new");
  const [openId, setOpenId] = useState<string | null>(null);
  const [deliverId, setDeliverId] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [shiftBusy, setShiftBusy] = useState(false);
  const notCourier = useCallback(() => { toast(ct("notCourier")); showView("shop"); }, [ct]);
  const { data, error, load } = useOverview(notCourier);
  const onShift = data?.profile.onShift ?? false;
  const { point, denied } = useCourierLocation(onShift || (data?.active.length ?? 0) > 0);

  // New order while on shift: sound, vibration and a toast (the first load does not count).
  const known = useRef<Set<string> | null>(null);
  useEffect(() => {
    if (!data) return;
    const ids = new Set(data.available.map((o) => o.id));
    if (known.current && onShift) {
      const fresh = data.available.filter((o) => !known.current!.has(o.id));
      if (fresh.length) { chime(); haptic("success"); toast(ct("newOrder", { no: fresh[0].no })); }
    }
    known.current = ids;
  }, [data, onShift, ct]);
  useEffect(() => { document.addEventListener("pointerdown", unlockChime, { once: true }); }, []);

  const all = data ? [...data.available, ...data.active, ...data.done, ...data.recent] : [];
  const open = openId ? all.find((o) => o.id === openId) ?? null : null;
  const deliverOrder = deliverId ? all.find((o) => o.id === deliverId) ?? null : null;
  // Telegram's back button closes the order sheet first.
  useEffect(() => setBackButton(Boolean(open), () => setOpenId(null)), [open]);

  const run = async (id: string, action: string, extra: object = {}) => {
    setBusy(id);
    try { return await courierApi<{ outcome: string; customerNotified?: boolean }>(action, { id, ...extra }); }
    catch { haptic("error"); toast(ct("error")); return null; }
    finally { setBusy(null); void load(); }
  };
  const take = async (o: CourierOrder) => {
    const r = await run(o.id, "take", point ?? {});
    if (!r) return;
    if (r.outcome === "claimed" || r.outcome === "already") { haptic("success"); toast(ct("taken")); setTab("way"); }
    else { haptic("error"); toast(ct(r.outcome === "taken" ? "takenOther" : "closed")); setOpenId(null); }
  };
  const arrive = async (o: CourierOrder) => {
    if (!confirm(ct("arrivedConfirm"))) return;
    const r = await run(o.id, "arrived");
    if (r && (r.outcome === "done" || r.outcome === "already")) { haptic("success"); toast(ct("arrivedDone")); }
  };
  const deliver = async (o: CourierOrder) => {
    const r = await run(o.id, "deliver");
    if (r && (r.outcome === "done" || r.outcome === "already")) { toast(ct("delivered")); setDeliverId(null); setOpenId(null); }
    else if (r) { toast(ct("closed")); setDeliverId(null); }
  };
  const problem = async (o: CourierOrder, code: (typeof PROBLEMS)[number]) => {
    if (!confirm(ct("problemConfirm", { p: ct(code) }))) return;
    const r = await run(o.id, "problem", { code });
    if (r) { haptic("success"); toast(ct(r.customerNotified ? "problemSentCustomer" : "problemSent")); }
  };
  const toggleShift = async () => {
    setShiftBusy(true);
    try {
      await courierApi("shift", { on: !onShift });
      haptic("success");
      toast(ct(onShift ? "shiftEnded" : "shiftStarted"));
      await load();
    } catch { toast(ct("error")); } finally { setShiftBusy(false); }
  };
  const handover = async () => {
    const held = data?.cash.held;
    if (!held?.count || !confirm(ct("cashConfirm", { sum: num(held.amount) + " soʻm", n: held.count }))) return;
    try { await courierApi("cash"); haptic("success"); toast(ct("cashSent")); await load(); } catch { toast(ct("error")); }
  };

  const lists: Record<Tab, CourierOrder[]> = {
    new: byRoute(data?.available ?? [], point),
    way: byRoute(data?.active ?? [], point),
    done: data?.done ?? [],
  };
  const km = (o: CourierOrder) => (point && o.lat !== null ? distanceKm(point, { lat: o.lat, lng: o.lng! }) : null);

  return (
    <div className="app with-nav courier">
      <main>
        {page === "orders" ? (
          <div className="page">
            <header className="cr-head">
              <div><Logo small /><b>{ct("title")}</b></div>
              <button type="button" className={"cr-shift" + (onShift ? " on" : "")} disabled={shiftBusy || !data} onClick={() => void toggleShift()}>
                <i />{ct(onShift ? "shiftOn" : "shiftOff")}
              </button>
            </header>
            {!onShift && data && <p className="cr-note">{ct("shiftHint")}</p>}
            {denied && <p className="cr-note warn"><Icon name="locate-fixed" size={14} stroke={2} />{ct("noLocation")}</p>}

            <div className="seg cr-tabs">
              {(["new", "way", "done"] as Tab[]).map((k) => (
                <button type="button" key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
                  {ct(k === "new" ? "tabNew" : k === "way" ? "tabWay" : "tabDone")}{lists[k].length > 0 && <em>{lists[k].length}</em>}
                </button>
              ))}
            </div>

            {!data ? <Empty icon="refresh-cw" title={error ? ct("error") : "…"} text="" action={error ? <button type="button" className="btn" onClick={() => void load()}>{ct("refresh")}</button> : undefined} />
              : lists[tab].length === 0
                ? <Empty icon={tab === "done" ? "circle-check" : "package"} title={ct(tab === "new" ? (onShift ? "emptyNew" : "emptyNewOff") : tab === "way" ? "emptyWay" : "emptyDone")} text="" />
                : (
                  <div className="cr-list">
                    {lists[tab].map((o) => (
                      <article key={o.id} className={"cr-card" + (o.assignedToMe && tab === "new" ? " mine" : "")} onClick={() => setOpenId(o.id)}>
                        <header>
                          <b>№{o.no}</b><span>{clock(o.at)}</span>
                          {o.assignedToMe && tab === "new" && <span className="stpill">{ct("assigned")}</span>}
                          {km(o) !== null && <span className="cr-km">{ct("km", { km: km(o)!.toFixed(1) })}</span>}
                        </header>
                        <p className="cr-place"><Icon name="map-pin" size={15} stroke={1.9} />{o.place}</p>
                        <p className="cr-who"><Icon name={o.recipient ? "gift" : "user"} size={15} stroke={1.9} />{o.recipient ? o.recipient.name : o.name}</p>
                        <footer>
                          <span className={"cr-pay is-" + o.pay}><Icon name={o.pay === "cash" ? "banknote" : "credit-card"} size={14} stroke={1.9} />{num(o.total)} soʻm</span>
                          {tab === "new" && <button type="button" className="btn btn-sm" disabled={busy === o.id} onClick={(e) => { e.stopPropagation(); void take(o); }}>{busy === o.id ? ct("taking") : ct("take")}</button>}
                          {tab === "way" && <button type="button" className="btn btn-sm" onClick={(e) => { e.stopPropagation(); setDeliverId(o.id); }}>{ct("deliver")}</button>}
                          {tab === "done" && o.deliveredAt && <span className="cr-done"><Icon name="check" size={14} stroke={2.5} />{clock(o.deliveredAt)}</span>}
                        </footer>
                      </article>
                    ))}
                  </div>
                )}
          </div>
        ) : (
          <Profile data={data} onHandover={() => void handover()} onOpen={(id) => setOpenId(id)} />
        )}
      </main>

      <nav className="bnav cr-nav">
        <button type="button" className={page === "orders" ? "on" : ""} onClick={() => setPage("orders")}>
          <em><Icon name="clipboard-list" size={21} stroke={page === "orders" ? 2 : 1.6} />{(data?.available.length ?? 0) > 0 && <i className="dot" />}</em><span>{ct("navOrders")}</span>
        </button>
        <button type="button" className={page === "profile" ? "on" : ""} onClick={() => setPage("profile")}>
          <em><Icon name="user" size={21} stroke={page === "profile" ? 2 : 1.6} /></em><span>{ct("navProfile")}</span>
        </button>
      </nav>

      <Sheet open={Boolean(open)} onClose={() => setOpenId(null)} title={open ? `№${open.no}` : ""}>
        {open && <Detail o={open} lang={lang} busy={busy === open.id} point={point} ct={ct}
          onTake={() => void take(open)} onArrive={() => void arrive(open)} onDeliver={() => setDeliverId(open.id)} onProblem={(c) => void problem(open, c)} />}
      </Sheet>

      <Sheet open={Boolean(deliverOrder)} onClose={() => { if (!busy) setDeliverId(null); }} title={deliverOrder ? ct("deliverTitle", { no: deliverOrder.no }) : ""}>
        {deliverOrder && (
          <div className="cr-deliver">
            <p className="cr-place"><Icon name="map-pin" size={15} stroke={1.9} />{deliverOrder.place}</p>
            <div className={"cr-paybox is-" + deliverOrder.pay}>
              <Icon name={deliverOrder.pay === "cash" ? "banknote" : "credit-card"} size={20} stroke={1.9} />
              <span>{ct(deliverOrder.pay === "cash" ? "cashTake" : "cardTake")}</span>
              <b>{num(deliverOrder.total)} soʻm</b>
            </div>
            <HoldButton label={ct("deliver")} holdingLabel={(n) => ct("holding", { n })} busy={busy === deliverOrder.id} onComplete={() => void deliver(deliverOrder)} />
            <p className="hint center">{ct("holdHint")}</p>
            <button type="button" className="btn btn-wide btn-ghost" disabled={Boolean(busy)} onClick={() => setDeliverId(null)}>{ct("cancel")}</button>
          </div>
        )}
      </Sheet>
      <ToastHost />
    </div>
  );
}

function Detail({ o, lang, busy, point, ct, onTake, onArrive, onDeliver, onProblem }: {
  o: CourierOrder; lang: "uz" | "ru"; busy: boolean; point: Point | null; ct: (k: CKey, v?: Record<string, string | number>) => string;
  onTake: () => void; onArrive: () => void; onDeliver: () => void; onProblem: (c: (typeof PROBLEMS)[number]) => void;
}) {
  const links = o.lat !== null ? mapLinks({ lat: o.lat, lng: o.lng! }) : null;
  const tel = (p: string) => "tel:" + p.replace(/\s/g, "");
  return (
    <div className="cr-detail">
      <div className="cr-addr">
        <b>{o.place}</b>
        {point && o.lat !== null && <small>{ct("km", { km: distanceKm(point, { lat: o.lat, lng: o.lng! }).toFixed(1) })}</small>}
        {links && <div className="cr-nav-btns">
          <a className="btn btn-sm" href={links.yandex} target="_blank" rel="noreferrer"><Icon name="navigation" size={14} stroke={2} />Yandex</a>
          <a className="btn btn-sm btn-outline" href={links.google} target="_blank" rel="noreferrer"><Icon name="navigation" size={14} stroke={2} />Google</a>
        </div>}
      </div>

      <ul className="rows rows-info">
        {o.recipient && <li><span className="row-ic"><Icon name="gift" size={17} stroke={1.75} /></span>
          <div className="row-main"><span>{ct("recipient")}</span><b>{o.recipient.name}, {o.recipient.phone}</b></div>
          <a className="roundbtn roundbtn-sm" href={tel(o.recipient.phone)} aria-label={ct("call")}><Icon name="phone" size={15} stroke={2} /></a></li>}
        <li><span className="row-ic"><Icon name="user" size={17} stroke={1.75} /></span>
          <div className="row-main"><span>{ct("customer")}</span><b>{o.name}, {o.phone}</b></div>
          <a className="roundbtn roundbtn-sm" href={tel(o.phone)} aria-label={ct("call")}><Icon name="phone" size={15} stroke={2} /></a></li>
        <li><span className="row-ic"><Icon name="clock" size={17} stroke={1.75} /></span>
          <div className="row-main"><span>{ct("time")}</span><b>{o.time === "asap" ? ct("asap") : ct("todayAt", { t: o.time })}</b></div></li>
        <li><span className="row-ic"><Icon name={o.pay === "cash" ? "banknote" : "credit-card"} size={17} stroke={1.75} /></span>
          <div className="row-main"><span>{ct("pay")}</span><b>{ct(o.pay === "cash" ? "cash" : "card")} · {num(o.total)} soʻm</b></div></li>
        {o.comment && <li><span className="row-ic"><Icon name="message-circle" size={17} stroke={1.75} /></span>
          <div className="row-main"><span>{ct("comment")}</span><b>{o.comment}</b></div></li>}
      </ul>

      <h3 className="label">{ct("items")}</h3>
      <ul className="cr-items">
        {o.lines.map((l, i) => <li key={i}><b>{l.qty} ×</b><span>{l.name?.[lang] || l.name?.uz || l.id}{l.optName && <small>{l.optName[lang] || l.optName.uz}</small>}</span></li>)}
      </ul>

      <div className="cr-actions">
        {o.status === "cooking" && <button type="button" className="btn btn-wide" disabled={busy} onClick={onTake}>{busy ? ct("taking") : ct("take")}</button>}
        {o.status === "way" && <>
          {!o.arrivedAt && <button type="button" className="btn btn-wide btn-outline" disabled={busy} onClick={onArrive}><Icon name="map-pin" size={16} stroke={2} />{ct("arrived")}</button>}
          <button type="button" className="btn btn-wide" disabled={busy} onClick={onDeliver}><Icon name="package" size={16} stroke={2} />{ct("deliver")}</button>
        </>}
        {(o.status === "cooking" || o.status === "way") && (
          <div className="cr-problems">
            <span>{ct("problems")}:</span>
            {PROBLEMS.map((c) => <button type="button" key={c} className={o.problems.includes(c) ? "on" : ""} disabled={busy} onClick={() => onProblem(c)}>{ct(c)}</button>)}
          </div>
        )}
      </div>
    </div>
  );
}

function Profile({ data, onHandover, onOpen }: { data: ReturnType<typeof useOverview>["data"]; onHandover: () => void; onOpen: (id: string) => void }) {
  const { ct } = useCT();
  if (!data) return <div className="page"><Empty icon="user" title="…" text="" /></div>;
  const s = data.stats;
  const box = (k: "today" | "week" | "month") => (
    <div className="cr-stat"><small>{ct(k)}</small><b>{s[k].count}</b><span>{ct("deliveredN")}</span>
      <em>{num(s[k].cash)} / {num(s[k].card)}</em></div>
  );
  return (
    <div className="page">
      <h1 className="bigtitle">{ct("navProfile")}</h1>
      <div className="usercard">
        <span className="avatar">{(data.profile.name || "K").charAt(0).toUpperCase()}</span>
        <span className="user-main"><b>{data.profile.name}</b><small>{data.profile.phone || "—"}</small></span>
        <span className={"cr-shift mini" + (data.profile.onShift ? " on" : "")}><i />{ct(data.profile.onShift ? "shiftOn" : "shiftOff")}</span>
      </div>

      <h2 className="label pad-x">{ct("stats")} <small className="muted">· {ct("total", { n: s.total })}</small></h2>
      <div className="cr-stats">{box("today")}{box("week")}{box("month")}</div>
      <p className="hint pad-x">{ct("cash")} / {ct("card")}, soʻm</p>

      <div className="card cr-cash">
        <h2>{ct("cashTitle")}</h2>
        {data.cash.held.count ? <>
          <b>{num(data.cash.held.amount)} soʻm</b><small>{data.cash.held.count} ×</small>
          <button type="button" className="btn btn-wide" onClick={onHandover}><Icon name="banknote" size={16} stroke={2} />{ct("cashHand")}</button>
        </> : <p className="muted">{ct("cashNone")}</p>}
        {data.cash.pending.count > 0 && <p className="cr-note">{ct("cashPending", { sum: num(data.cash.pending.amount) + " soʻm" })}</p>}
      </div>

      {data.recent.length > 0 && <>
        <h2 className="label pad-x">{ct("recent")}</h2>
        <ul className="rows">
          {data.recent.slice(0, 10).map((o) => (
            <li key={o.id} onClick={() => onOpen(o.id)}>
              <span className="row-ic"><Icon name="check" size={16} stroke={2.25} /></span>
              <div className="row-main"><b>№{o.no} · {num(o.total)} soʻm</b><span>{o.place}</span></div>
              {o.deliveredAt && <small className="muted">{new Date(o.deliveredAt).toLocaleDateString("ru-RU").slice(0, 5)} {clock(o.deliveredAt)}</small>}
            </li>
          ))}
        </ul>
      </>}

      <div className="pad"><button type="button" className="btn btn-wide btn-outline" onClick={() => showView("shop")}><Icon name="store" size={16} stroke={2} />{ct("toShop")}</button></div>
    </div>
  );
}
