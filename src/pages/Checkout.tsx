// Checkout, layout "Xarita tepada" (directions/checkout/v3): a map with the route on top, a sheet below
// with the address, time chips, recipient, contact, payment and the bill.
import { useEffect, useMemo, useState } from "react";
import { BRANCHES, SHOP } from "../lib/db";
import type { Branch } from "../data/catalog";
import { cartLines, submitOrder, totals, useStore, type Address, type Mode } from "../lib/store";
import { back, go } from "../lib/router";
import { haptic, tgUser } from "../lib/telegram";
import { formatPhone, money, phoneValid } from "../lib/format";
import { useT } from "../i18n";
import { Icon, Sheet, toast, useTopTitle } from "../components/ui";
import AddressPicker from "../components/AddressPicker";
import RouteMap from "../components/RouteMap";
import { addrText, usePicker } from "./Addresses";
import { cartMode } from "./Cart";
import { inTashkent } from "../lib/zone";
import { myLocation, type LatLng } from "../lib/geo";

// Time slots for today: every 30 minutes, starting an hour from now, until closing.
function slots() {
  const out: string[] = [];
  const now = new Date();
  const start = new Date(now.getTime() + 60 * 60000);
  start.setMinutes(start.getMinutes() < 30 ? 30 : 60, 0, 0);
  for (const d = start; d.getDate() === now.getDate() && d.getHours() * 60 + d.getMinutes() <= 21 * 60 + 30; d.setMinutes(d.getMinutes() + 30)) {
    if (d.getHours() >= 8) out.push(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
  }
  return out;
}
const km = (a: LatLng, b: LatLng) => {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
};
const pointOf = (x: { lat?: number; lng?: number } | undefined): LatLng | null => (x?.lat !== undefined && x?.lng !== undefined ? { lat: x.lat, lng: x.lng } : null);

type Err = "" | "addr" | "zone" | "name" | "phone" | "rcpName" | "rcpPhone";

export default function Checkout() {
  const { t, l, lang } = useT();
  const s = useStore();
  const picker = usePicker("checkout");
  useTopTitle(t("co.title"));
  const [mode] = useState<Mode>(cartMode.v);
  const [addr, setAddr] = useState(s.addresses[s.addresses.length - 1]?.id ?? "");
  const [branch, setBranch] = useState(BRANCHES[0]?.id ?? "");
  const [choose, setChoose] = useState(false); // the address / branch sheet
  const [time, setTime] = useState("asap");
  const [name, setName] = useState(s.profile.name || tgUser()?.first_name || "");
  const [phone, setPhone] = useState(s.profile.phone || "+998");
  const [other, setOther] = useState(false);
  const [rcpName, setRcpName] = useState("");
  const [rcpPhone, setRcpPhone] = useState("+998");
  const [comment, setComment] = useState("");
  const [pay, setPay] = useState<"cash" | "card">("cash");
  const [err, setErr] = useState<Err>("");
  const [busy, setBusy] = useState(false);
  const [me, setMe] = useState<LatLng | null>(null);
  const times = useMemo(slots, []);
  const tt = totals(s, mode);
  const count = cartLines(s).reduce((n, c) => n + c.qty, 0);
  const empty = count === 0;

  const blocked = empty || !SHOP.open;
  useEffect(() => { if (blocked) go("/cart", { replace: true }); }, [blocked]);
  useEffect(() => { if (!s.addresses.some((a) => a.id === addr)) setAddr(s.addresses[s.addresses.length - 1]?.id ?? ""); }, [s.addresses, addr]);

  const a: Address | undefined = s.addresses.find((x) => x.id === addr);
  const b: Branch | undefined = BRANCHES.find((x) => x.id === branch);
  const to = mode === "delivery" ? pointOf(a) : null;
  // delivery: the nearest branch that has a point on the map; pickup: the chosen branch
  const from = mode === "pickup" ? pointOf(b)
    : to ? BRANCHES.map(pointOf).filter((p): p is LatLng => p !== null).sort((x, y) => km(x, to) - km(y, to))[0] ?? null : null;
  const dist = to && from ? km(from, to) * 1.4 : 0; // city roads are ~1.4× the straight line

  const submit = async () => {
    const far = mode === "delivery" && to !== null && !inTashkent(to.lat, to.lng);
    const bad: Err = mode === "delivery" && !a ? "addr" : far ? "zone" : name.trim().length < 2 ? "name" : !phoneValid(phone) ? "phone"
      : other && rcpName.trim().length < 2 ? "rcpName" : other && !phoneValid(rcpPhone) ? "rcpPhone" : "";
    setErr(bad);
    if (bad) {
      haptic("error");
      document.getElementById("co-" + (bad === "zone" ? "addr" : bad))?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setBusy(true);
    try {
      const order = await submitOrder({
        mode, time, name: name.trim(), phone, comment: comment.trim(), pay, ...(to ?? {}),
        place: mode === "delivery" ? [addrText(a!), a!.note].filter(Boolean).join(" · ") : branch,
        recipient: other ? { name: rcpName.trim(), phone: rcpPhone } : null,
      });
      haptic("success");
      go("/order/" + order.id, { replace: true });
    } catch (e) {
      const code = e instanceof Error ? e.message : "";
      haptic("error");
      toast(code === "closed" ? t("closed", { hours: SHOP.workHours }) : code === "min" ? t("minOrder", { sum: money(SHOP.minOrder, lang) })
        : code === "telegram" ? t("err.telegram") : code === "empty" ? t("err.empty") : code === "address" ? t("need.addr") : code === "zone" ? t("zone.addr") : t("err.server"));
      setBusy(false);
    }
  };

  if (blocked) return null;
  const locate = () => { myLocation().then(setMe, () => toast(t("map.denied"))); };

  return (
    <div className="page checkout co">
      <div className="co-map">
        <RouteMap to={to ?? me} from={from} />
        <div className="co-bar">
          <button type="button" className="roundbtn co-back" aria-label="Back" onClick={() => back("/cart")}><Icon name="chevron-left" size={21} stroke={2.2} /></button>
          {mode === "delivery" && <button type="button" className="roundbtn" aria-label={t("map.locate")} onClick={locate}><Icon name="locate-fixed" size={19} stroke={2} /></button>}
        </div>
        {(to || mode === "pickup") && (
          <span className="co-eta"><Icon name="timer" size={14} stroke={2.4} />
            {mode === "delivery" ? t("co.eta", { min: SHOP.deliveryMinutes }) + (dist ? " · " + t("co.km", { km: dist.toFixed(1).replace(".", ",") }) : "") : t("co.ready")}
          </span>
        )}
      </div>

      <div className="co-sheet">
        <div className="co-grab" />
        <div className="co-addr" id="co-addr">
          <span className="co-addr-ic"><Icon name={mode === "delivery" ? "house" : "store"} size={22} stroke={2} /></span>
          {mode === "delivery" ? (
            a ? <div><b>{a.title || a.street}</b><small>{a.title ? addrText(a, lang) : addrText({ ...a, street: "" }, lang) || a.note || t("mode.delivery")}</small></div>
              : <div><b>{t("co.pickAddr")}</b><small>{t("map.search")}</small></div>
          ) : (
            <div><b>{b ? l(b.name) : ""}</b><small>{b ? `${l(b.addr)} · ${b.hours}` : ""}</small></div>
          )}
          <button type="button" className="co-chg" onClick={() => (mode === "delivery" && !s.addresses.length ? picker.open() : setChoose(true))}>
            {mode === "delivery" && !a ? t("addr.add") : t("co.change")}
          </button>
        </div>
        {(err === "addr" || err === "zone") && <p className="field-err">{t(err === "addr" ? "need.addr" : "zone.addr")}</p>}

        <h2 className="co-lbl">{t("co.when")}</h2>
        <div className="co-chips">
          <button type="button" className={time === "asap" ? "on" : ""} onClick={() => setTime("asap")}>
            {t("co.fast")}<small>{mode === "delivery" ? t("co.fastHint", { min: SHOP.deliveryMinutes }) : t("co.fastHint", { min: 20 })}</small>
          </button>
          {times.map((x) => <button type="button" key={x} className={time === x ? "on" : ""} onClick={() => setTime(x)}>{x}<small>{t("co.today")}</small></button>)}
        </div>

        <h2 className="co-lbl">{t(mode === "delivery" ? "rcp.title" : "rcp.titlePickup")}</h2>
        <div className="co-seg">
          <button type="button" className={!other ? "on" : ""} onClick={() => { setOther(false); setErr(""); }}><Icon name="user-round" size={16} stroke={2} />{t("rcp.me")}</button>
          <button type="button" className={other ? "on" : ""} onClick={() => setOther(true)}><Icon name="users" size={16} stroke={2} />{t("rcp.other")}</button>
        </div>
        {other && (
          <div className="co-fields">
            <p className="hint">{t(mode === "delivery" ? "rcp.hint" : "rcp.hintPickup")}</p>
            <label className={"co-field" + (err === "rcpName" ? " bad" : "")} id="co-rcpName"><small>{t("rcp.name")}</small>
              <input value={rcpName} onChange={(e) => { setRcpName(e.target.value); setErr(""); }} maxLength={40} /></label>
            {err === "rcpName" && <p className="field-err">{t("need.rcpName")}</p>}
            <label className={"co-field" + (err === "rcpPhone" ? " bad" : "")} id="co-rcpPhone"><small>{t("rcp.phone")}</small>
              <input value={rcpPhone} onChange={(e) => { setRcpPhone(formatPhone(e.target.value)); setErr(""); }} inputMode="tel" /></label>
            {err === "rcpPhone" && <p className="field-err">{t("need.rcpPhone")}</p>}
          </div>
        )}

        <h2 className="co-lbl">{t("co.contact")}</h2>
        <div className="co-fields">
          <label className={"co-field" + (err === "name" ? " bad" : "")} id="co-name"><small>{t("name")}</small>
            <input value={name} onChange={(e) => { setName(e.target.value); setErr(""); }} autoComplete="given-name" maxLength={40} /></label>
          {err === "name" && <p className="field-err">{t("need.name")}</p>}
          <label className={"co-field" + (err === "phone" ? " bad" : "")} id="co-phone"><small>{t("phone")}</small>
            <input value={phone} onChange={(e) => { setPhone(formatPhone(e.target.value)); setErr(""); }} inputMode="tel" autoComplete="tel" /></label>
          {err === "phone" && <p className="field-err">{t("need.phone")}</p>}
          <label className="co-field"><small>{t("co.comment")}</small>
            <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("co.commentPh")} rows={2} maxLength={200} /></label>
        </div>

        <h2 className="co-lbl">{t("co.pay")}</h2>
        <div className="co-pay">
          <button type="button" className={pay === "cash" ? "on" : ""} onClick={() => setPay("cash")}><Icon name="banknote" size={18} stroke={2} />{t("co.cash")}</button>
          <button type="button" className={pay === "card" ? "on" : ""} onClick={() => setPay("card")}><Icon name="credit-card" size={18} stroke={2} />{t("co.card")}</button>
        </div>
        {pay === "card" && <p className="hint co-hint">{t("pay.cardHint")}</p>}

        <h2 className="co-lbl">{t("co.summary")}</h2>
        <div className="co-sum">
          <div><span>{t("sum.items")} · {t("co.pcs", { n: count })}</span><b>{money(tt.subtotal, lang)}</b></div>
          {tt.discount > 0 && <div className="ok"><span>{t("sum.discount")}{tt.promo ? ` (${tt.promo.code})` : ""}</span><b>−{money(tt.discount, lang)}</b></div>}
          {mode === "delivery" && <div><span>{t("sum.delivery")}</span><b>{tt.delivery ? money(tt.delivery, lang) : t("sum.free")}</b></div>}
          <div className="tot"><span>{t("sum.total")}</span><b>{money(tt.total, lang)}</b></div>
        </div>
      </div>

      <div className="co-go">
        <button type="button" className="btn btn-wide" disabled={busy} onClick={() => void submit()}><span>{busy ? t("loading") : t("confirm")}</span><b>{money(tt.total, lang)}</b></button>
      </div>

      <Sheet open={choose} onClose={() => setChoose(false)} title={t(mode === "delivery" ? "co.address" : "co.branch")}>
        <div className="radios">
          {mode === "delivery" ? <>
            {s.addresses.map((x) => (
              <button type="button" key={x.id} className={addr === x.id ? "on" : ""} onClick={() => { setAddr(x.id); setErr(""); setChoose(false); }}>
                <Icon name={x.lat !== undefined ? "map-pin" : "house"} size={17} stroke={1.75} />
                <span><b>{x.title || x.street}</b><small>{x.title ? addrText(x, lang) : addrText({ ...x, street: "" }, lang) || x.note}</small></span><i />
              </button>
            ))}
            <button type="button" className="radio-add" onClick={() => { setChoose(false); picker.open(); }}><Icon name="locate-fixed" size={17} stroke={2} /><span><b>{t("addr.add")}</b><small>{t("map.search")}</small></span></button>
          </> : BRANCHES.map((x) => (
            <button type="button" key={x.id} className={branch === x.id ? "on" : ""} onClick={() => { setBranch(x.id); setChoose(false); }}>
              <Icon name="store" size={17} stroke={1.75} />
              <span><b>{l(x.name)}</b><small>{l(x.addr)} · {x.hours}</small></span><i />
            </button>
          ))}
        </div>
      </Sheet>

      {picker.which === "new" && <AddressPicker onClose={picker.close} onSaved={(id) => { setAddr(id); setErr(""); }} />}
    </div>
  );
}
