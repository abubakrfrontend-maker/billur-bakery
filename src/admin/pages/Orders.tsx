import { useEffect, useMemo, useState } from "react";
import { REMOTE, callApi, getDb, getProduct, mergeOrder, nextStatus, optionOf, setOrderStatus, staffAction, staffToken, useDb, type Order, type Status } from "../../lib/db";
import { notifyBot } from "../../lib/notify";
import { mapLinks } from "../../lib/geo";
import { goTo, routeArg } from "../AdminApp";
import { Empty, Icon, Modal, PageHead, StatusPill, dateTime, money, nextLabel, stLabel, time, toast } from "../kit";
import { downloadOrders } from "../lib/export";
import { printReceipt } from "../lib/receipt";

const FILTERS: ("all" | Status)[] = ["all", "new", "cooking", "way", "done", "cancelled"];
const fLabel = (f: "all" | Status) => (f === "all" ? "Hammasi" : f === "way" ? "Yoʻlda / tayyor" : f === "done" ? "Yakunlangan" : stLabel(f));

// Remote mode: the server changes the status and messages the customer. Local mode: this browser does both.
async function move(o: Order, st: Status) {
  try {
    if (REMOTE) {
      mergeOrder((await callApi<{ order: Order }>("status", { idToken: await staffToken(), id: o.id, status: st })).order);
    } else {
      setOrderStatus(o.id, st);
      const fresh = getDb().orders.find((x) => x.id === o.id);
      if (fresh) notifyBot("status", fresh);
    }
    toast(`№${o.no}: ${stLabel(st, o)}`);
  } catch (e) {
    toast(`№${o.no}: holat oʻzgarmadi (${e instanceof Error ? e.message : "xato"})`, true);
  }
}

/** Give a delivery order to a courier (the courier gets a Telegram message), or take it back. */
function CourierPick({ o }: { o: Order }) {
  const db = useDb();
  const [busy, setBusy] = useState(false);
  if (!REMOTE || o.mode !== "delivery") return null;
  const open = o.status === "cooking" || o.status === "way";
  const active = db.couriers.filter((c) => c.active !== false);
  const assign = async (courierId: string) => {
    setBusy(true);
    try {
      mergeOrder((await staffAction<{ order: Order }>("assign", { id: o.id, courierId })).order);
      toast(courierId ? `Kuryerga yuborildi: ${active.find((c) => c.id === courierId)?.name}` : "Kuryerdan olindi");
    } catch (e) { toast("Bajarilmadi: " + (e instanceof Error ? e.message : ""), true); } finally { setBusy(false); }
  };
  return (
    <>
      <dt><Icon name="bike" size={15} />Kuryer</dt>
      <dd>
        {open ? (
          <select className="a-select sm" value={o.courierId || ""} disabled={busy || o.status === "new"} onChange={(e) => void assign(e.target.value)}>
            <option value="">{o.status === "cooking" ? "Smenadagi hamma kuryerga" : "Kuryersiz"}</option>
            {active.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        ) : (o.courierName || "—")}
        {o.arrivedAt && o.status === "way" && <small className="a-tag">eshik oldida</small>}
        {o.cashStatus && <small className="a-tag">{o.cashStatus === "held" ? "naqd kuryerda" : o.cashStatus === "pending" ? "naqd topshirilmoqda" : "naqd kassada"}</small>}
        {(o.problems || []).length > 0 && <small className="a-tag bad">muammo: {o.problems!.map((p) => ({ no_answer: "javob yoʻq", no_address: "manzil topilmadi", refused: "rad etdi" } as Record<string, string>)[p.code] ?? p.code).join(", ")}</small>}
      </dd>
    </>
  );
}

function Details({ o, onClose }: { o: Order; onClose: () => void }) {
  const db = useDb();
  const next = nextStatus(o);
  const branch = db.branches.find((b) => b.id === o.place);
  const closed = o.status === "done" || o.status === "cancelled";
  return (
    <Modal open title={`Buyurtma №${o.no}`} onClose={onClose} wide
      footer={<>
        {!closed && <button type="button" className="a-btn danger ghost" onClick={() => { if (confirm(`№${o.no} buyurtmani bekor qilasizmi?`)) void move(o, "cancelled"); }}>Bekor qilish</button>}
        <span className="grow" />
        <button type="button" className="a-btn ghost" onClick={() => printReceipt(o)}><Icon name="printer" size={16} />Chek</button>
        {o.phone && <a className="a-btn ghost" href={"tel:" + o.phone.replace(/\s/g, "")}><Icon name="phone" size={16} />Qoʻngʻiroq</a>}
        {next && <button type="button" className="a-btn" onClick={() => void move(o, next)}><Icon name="check" size={16} />{nextLabel(o)}</button>}
      </>}>
      <div className="a-order">
        <div className="a-order-main">
          <div className="a-order-meta"><StatusPill o={o} /><span>{dateTime(o.at)}</span></div>
          <ul className="a-lines">
            {o.lines.map((l) => {
              const p = getProduct(l.id);
              return (
                <li key={l.id + l.opt}>
                  <b>{l.qty} ×</b>
                  <span>{p?.name.uz ?? l.id}{p?.opts && <small>{optionOf(p, l.opt)?.name.uz}</small>}</span>
                  <em>{money(l.price * l.qty)}</em>
                </li>
              );
            })}
          </ul>
          <div className="a-sum">
            <div><span>Mahsulotlar</span><span>{money(o.subtotal)}</span></div>
            {o.discount > 0 && <div><span>Chegirma{o.promo && ` (${o.promo})`}</span><span>−{money(o.discount)}</span></div>}
            {o.mode === "delivery" && <div><span>Yetkazish{o.discount === 0 && o.promo ? ` (${o.promo})` : ""}</span><span>{o.delivery ? money(o.delivery) : "Bepul"}</span></div>}
            <div className="total"><span>Jami</span><span>{money(o.total)}</span></div>
          </div>
        </div>
        <div className="a-order-side">
          <dl>
            <dt><Icon name="user" size={15} />Mijoz</dt><dd>{o.name}<br />{o.phone}</dd>
            <dt><Icon name={o.mode === "delivery" ? "truck" : "store"} size={15} />{o.mode === "delivery" ? "Yetkazib berish" : "Olib ketish"}</dt>
            <dd>{branch ? `${branch.name.uz}, ${branch.addr.uz}` : o.place}</dd>
            {o.recipient && <><dt><Icon name="gift" size={15} />Qabul qiladi</dt><dd>{o.recipient.name}<br />{o.recipient.phone}</dd></>}
            {o.lat !== undefined && o.lng !== undefined && <><dt><Icon name="map-pin" size={15} />Xaritada</dt><dd className="a-maplinks">
              <a href={mapLinks({ lat: o.lat, lng: o.lng }).yandex} target="_blank" rel="noreferrer">Yandex</a>
              <a href={mapLinks({ lat: o.lat, lng: o.lng }).google} target="_blank" rel="noreferrer">Google</a></dd></>}
            <CourierPick o={o} />
            <dt><Icon name="clock" size={15} />Vaqt</dt><dd>{o.time === "asap" ? "Imkon qadar tez" : `Bugun, ${o.time}`}</dd>
            <dt><Icon name={o.pay === "cash" ? "banknote" : "credit-card"} size={15} />Toʻlov</dt><dd>{o.pay === "cash" ? "Naqd pul" : "Karta (terminal)"}</dd>
            {o.comment && <><dt><Icon name="message-circle" size={15} />Izoh</dt><dd>{o.comment}</dd></>}
            {o.gift && <><dt><Icon name="gift" size={15} />Sodiqlik sovgʻasi</dt><dd><b>{o.gift.uz}</b> qoʻshing ({o.gift.no}-buyurtma)</dd></>}
            {o.rating && <><dt><Icon name="star" size={15} />Mijoz bahosi</dt><dd><span className="a-rating">{"⭐".repeat(o.rating)} {o.rating}/5</span>{o.feedback && <><br />«{o.feedback}»</>}</dd></>}
          </dl>
          <h3>Tarix</h3>
          <ol className="a-history">{o.history.map((h, i) => <li key={i}><i /><b>{stLabel(h.st, o)}</b><span>{time(h.at)}</span></li>)}</ol>
        </div>
      </div>
    </Modal>
  );
}

export default function Orders() {
  const db = useDb();
  const [f, setF] = useState<"all" | Status>("all");
  const [q, setQ] = useState("");
  const [openId, setOpenId] = useState(routeArg);
  useEffect(() => { const sync = () => setOpenId(routeArg()); window.addEventListener("hashchange", sync); return () => window.removeEventListener("hashchange", sync); }, []);

  const counts = useMemo(() => Object.fromEntries(FILTERS.map((k) => [k, k === "all" ? db.orders.length : db.orders.filter((o) => o.status === k).length])), [db.orders]);
  const needle = q.trim().toLowerCase();
  const list = db.orders.filter((o) => (f === "all" || o.status === f)
    && (!needle || String(o.no).includes(needle) || o.name.toLowerCase().includes(needle) || o.phone.replace(/\s/g, "").includes(needle.replace(/\s/g, ""))));
  const open = db.orders.find((o) => o.id === openId);

  return (
    <>
      <PageHead title="Buyurtmalar" sub="Holatni oʻzgartirsangiz, mijoz mini app'da darhol koʻradi">
        <label className="a-search"><Icon name="search" size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="№, ism yoki telefon" /></label>
        <button type="button" className="a-btn ghost" disabled={!list.length} title="Roʻyxatda koʻrinib turgan buyurtmalar yuklab olinadi"
          onClick={() => { downloadOrders(db, list, f === "all" && !needle ? "Buyurtmalar" : `Buyurtmalar: ${fLabel(f)}${needle ? `, qidiruv «${q.trim()}»` : ""}`); toast(`${list.length} ta buyurtma yuklab olindi`); }}>
          <Icon name="download" size={16} />Excel</button>
      </PageHead>
      <div className="a-chips">
        {FILTERS.map((k) => <button type="button" key={k} className={(f === k ? "on" : "") + (k === "new" && counts.new ? " hot" : "")} onClick={() => setF(k)}>{fLabel(k)}<em>{counts[k]}</em></button>)}
      </div>

      {list.length === 0 ? <div className="a-card"><Empty icon="clipboard-list" title="Buyurtma topilmadi" text={db.orders.length ? "Filtrni oʻzgartirib koʻring." : "Mini app'dan berilgan buyurtma shu yerda koʻrinadi."} /></div> : (
        <div className="a-orders">
          {list.map((o) => {
            const next = nextStatus(o);
            return (
              <article key={o.id} className={"a-card a-ocard" + (o.status === "new" ? " new" : "")} onClick={() => goTo("orders", o.id)}>
                <header><b>№{o.no}</b><span>{dateTime(o.at)}</span><StatusPill o={o} /></header>
                <div className="a-ocard-body">
                  <div><Icon name="user" size={15} /><span>{o.name}<small>{o.phone}</small></span></div>
                  <div><Icon name={o.mode === "delivery" ? "truck" : "store"} size={15} /><span>{o.mode === "delivery" ? o.place : (db.branches.find((b) => b.id === o.place)?.name.uz ?? "Olib ketish")}<small>{o.time === "asap" ? "Imkon qadar tez" : `Bugun, ${o.time}`}</small></span></div>
                  {o.recipient && <div><Icon name="gift" size={15} /><span>{o.recipient.name}<small>Qabul qiladi · {o.recipient.phone}</small></span></div>}
                  {o.courierName && <div><Icon name="bike" size={15} /><span>{o.courierName}<small>{o.status === "way" ? (o.arrivedAt ? "eshik oldida" : "yoʻlda") : o.status === "cooking" ? "biriktirilgan" : "kuryer"}</small></span></div>}
                  <p>{o.lines.map((l) => `${l.qty} × ${getProduct(l.id)?.name.uz ?? l.id}`).join(", ")}</p>
                  {o.gift && <p className="a-gift">🎁 Sovgʻa: {o.gift.uz}</p>}
                </div>
                <footer>
                  <strong>{money(o.total)}</strong>
                  {o.rating ? <span className="a-rating" title={o.feedback || "Mijoz bahosi"}>{o.rating} ⭐</span> : null}
                  <button type="button" className="a-iconbtn sm" aria-label="Chek chop etish" title="Chek chop etish" onClick={(e) => { e.stopPropagation(); printReceipt(o); }}><Icon name="printer" size={16} /></button>
                  {next && <button type="button" className="a-btn sm" onClick={(e) => { e.stopPropagation(); void move(o, next); }}>{nextLabel(o)}</button>}
                </footer>
              </article>
            );
          })}
        </div>
      )}
      {open && <Details o={open} onClose={() => goTo("orders")} />}
    </>
  );
}
