import { useEffect, useMemo, useState } from "react";
import { BRANCHES, SHOP } from "../lib/db";
import { cartLines, submitOrder, totals, useStore, type Mode } from "../lib/store";
import { go } from "../lib/router";
import { haptic, tgUser } from "../lib/telegram";
import { formatPhone, money, phoneValid } from "../lib/format";
import { useT } from "../i18n";
import { Icon, PageHead, SumRows, toast } from "../components/ui";
import AddressPicker from "../components/AddressPicker";
import { addrText, usePicker } from "./Addresses";
import { inTashkent } from "../lib/zone";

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

type Err = "" | "addr" | "zone" | "name" | "phone" | "rcpName" | "rcpPhone";

export default function Checkout() {
  const { t, l, lang } = useT();
  const s = useStore();
  const picker = usePicker("checkout");
  const [mode, setMode] = useState<Mode>("delivery");
  const [addr, setAddr] = useState(s.addresses[s.addresses.length - 1]?.id ?? "");
  const [branch, setBranch] = useState(BRANCHES[0]?.id ?? "");
  const [time, setTime] = useState("asap");
  const [name, setName] = useState(s.profile.name || tgUser()?.first_name || "");
  const [phone, setPhone] = useState(s.profile.phone || "+998");
  const [other, setOther] = useState(false); // someone else receives the order
  const [rcpName, setRcpName] = useState("");
  const [rcpPhone, setRcpPhone] = useState("+998");
  const [comment, setComment] = useState("");
  const [pay, setPay] = useState<"cash" | "card">("cash");
  const [err, setErr] = useState<Err>("");
  const [busy, setBusy] = useState(false);
  const times = useMemo(slots, []);
  const tt = totals(s, mode);
  const empty = cartLines(s).length === 0;

  const blocked = empty || !SHOP.open; // nothing to order, or the shop stopped taking orders
  useEffect(() => { if (blocked) go("/cart", { replace: true }); }, [blocked]);
  // The selected address was deleted: fall back to the newest one.
  useEffect(() => { if (!s.addresses.some((a) => a.id === addr)) setAddr(s.addresses[s.addresses.length - 1]?.id ?? ""); }, [s.addresses, addr]);

  const submit = async () => {
    const a = s.addresses.find((x) => x.id === addr);
    const far = mode === "delivery" && a?.lat !== undefined && a?.lng !== undefined && !inTashkent(a.lat, a.lng);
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
      const point = mode === "delivery" && a?.lat !== undefined && a?.lng !== undefined ? { lat: a.lat, lng: a.lng } : {};
      const order = await submitOrder({
        mode, time, name: name.trim(), phone, comment: comment.trim(), pay, ...point,
        place: mode === "delivery" ? [addrText(a!), a!.note].filter(Boolean).join(" · ") : branch,
        recipient: other ? { name: rcpName.trim(), phone: rcpPhone } : null,
      });
      haptic("success");
      go("/order/" + order.id, { replace: true });
    } catch (e) {
      // The server refused: say why in the customer's language.
      const code = e instanceof Error ? e.message : "";
      haptic("error");
      toast(code === "closed" ? t("closed", { hours: SHOP.workHours }) : code === "min" ? t("minOrder", { sum: money(SHOP.minOrder, lang) })
        : code === "telegram" ? t("err.telegram") : code === "empty" ? t("err.empty") : code === "address" ? t("need.addr") : code === "zone" ? t("zone.addr") : t("err.server"));
      setBusy(false);
    }
  };

  if (blocked) return null;

  return (
    <div className="page checkout">
      <PageHead title={t("co.title")} fallback="/cart" />

      <div className="seg">
        <button type="button" className={mode === "delivery" ? "on" : ""} onClick={() => setMode("delivery")}><Icon name="truck" size={16} stroke={1.9} />{t("mode.delivery")}</button>
        <button type="button" className={mode === "pickup" ? "on" : ""} onClick={() => setMode("pickup")}><Icon name="store" size={16} stroke={1.9} />{t("mode.pickup")}</button>
      </div>

      {mode === "delivery" ? (
        <section className="block" id="co-addr">
          <h2 className="label">{t("co.address")}</h2>
          <div className="radios">
            {s.addresses.map((a) => (
              <button type="button" key={a.id} className={addr === a.id ? "on" : ""} onClick={() => { setAddr(a.id); setErr(""); }}>
                <Icon name={a.lat !== undefined ? "map-pin" : "house"} size={17} stroke={1.75} />
                <span><b>{a.title || a.street}</b><small>{a.title ? addrText(a, lang) : addrText({ ...a, street: "" }, lang) || a.note}</small></span><i />
              </button>
            ))}
            <button type="button" className="radio-add" onClick={() => picker.open()}><Icon name="locate-fixed" size={17} stroke={2} /><span><b>{t("addr.add")}</b><small>{t("map.search")}</small></span></button>
          </div>
          {err === "addr" && <p className="field-err">{t("need.addr")}</p>}
          {err === "zone" && <p className="field-err">{t("zone.addr")}</p>}
        </section>
      ) : (
        <section className="block">
          <h2 className="label">{t("co.branch")}</h2>
          <div className="radios">
            {BRANCHES.map((b) => (
              <button type="button" key={b.id} className={branch === b.id ? "on" : ""} onClick={() => setBranch(b.id)}>
                <Icon name="store" size={17} stroke={1.75} />
                <span><b>{l(b.name)}</b><small>{l(b.addr)} · {b.hours}</small></span><i />
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="block">
        <h2 className="label">{t("co.time")}</h2>
        <div className="timechips">
          <button type="button" className={time === "asap" ? "on" : ""} onClick={() => setTime("asap")}>
            <b>{t(mode === "delivery" ? "time.asap" : "time.ready")}</b>
            <small>{t("time.asapHint", { min: mode === "delivery" ? SHOP.deliveryMinutes : 20 })}</small>
          </button>
          {times.map((x) => <button type="button" key={x} className={time === x ? "on" : ""} onClick={() => setTime(x)}><b>{x}</b></button>)}
        </div>
      </section>

      <section className="block form">
        <h2 className="label">{t("co.contact")}</h2>
        <label className={"field" + (err === "name" ? " bad" : "")} id="co-name"><span>{t("name")}</span>
          <input value={name} onChange={(e) => { setName(e.target.value); setErr(""); }} autoComplete="given-name" maxLength={40} /></label>
        {err === "name" && <p className="field-err">{t("need.name")}</p>}
        <label className={"field" + (err === "phone" ? " bad" : "")} id="co-phone"><span>{t("phone")}</span>
          <input value={phone} onChange={(e) => { setPhone(formatPhone(e.target.value)); setErr(""); }} inputMode="tel" autoComplete="tel" /></label>
        {err === "phone" && <p className="field-err">{t("need.phone")}</p>}
      </section>

      <section className="block form">
        <h2 className="label">{t(mode === "delivery" ? "rcp.title" : "rcp.titlePickup")}</h2>
        <div className="seg seg-in">
          <button type="button" className={!other ? "on" : ""} onClick={() => { setOther(false); setErr(""); }}><Icon name="user" size={15} stroke={1.9} />{t("rcp.me")}</button>
          <button type="button" className={other ? "on" : ""} onClick={() => setOther(true)}><Icon name="user-round" size={15} stroke={1.9} />{t("rcp.other")}</button>
        </div>
        {other && (
          <>
            <p className="hint">{t(mode === "delivery" ? "rcp.hint" : "rcp.hintPickup")}</p>
            <label className={"field" + (err === "rcpName" ? " bad" : "")} id="co-rcpName"><span>{t("rcp.name")}</span>
              <input value={rcpName} onChange={(e) => { setRcpName(e.target.value); setErr(""); }} maxLength={40} /></label>
            {err === "rcpName" && <p className="field-err">{t("need.rcpName")}</p>}
            <label className={"field" + (err === "rcpPhone" ? " bad" : "")} id="co-rcpPhone"><span>{t("rcp.phone")}</span>
              <input value={rcpPhone} onChange={(e) => { setRcpPhone(formatPhone(e.target.value)); setErr(""); }} inputMode="tel" /></label>
            {err === "rcpPhone" && <p className="field-err">{t("need.rcpPhone")}</p>}
          </>
        )}
        <label className="field"><span>{t("co.comment")}</span>
          <textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("co.commentPh")} rows={2} maxLength={200} /></label>
      </section>

      <section className="block">
        <h2 className="label">{t("co.pay")}</h2>
        <div className="radios">
          <button type="button" className={pay === "cash" ? "on" : ""} onClick={() => setPay("cash")}><Icon name="banknote" size={17} stroke={1.75} /><span><b>{t("pay.cash")}</b></span><i /></button>
          <button type="button" className={pay === "card" ? "on" : ""} onClick={() => setPay("card")}><Icon name="credit-card" size={17} stroke={1.75} /><span><b>{t("pay.card")}</b><small>{t("pay.cardHint")}</small></span><i /></button>
        </div>
      </section>

      <div className="card">
        <SumRows subtotal={tt.subtotal} discount={tt.discount} delivery={tt.delivery} total={tt.total} showDelivery={mode === "delivery"} />
      </div>

      <div className="stickycta stickycta-bottom">
        <button type="button" className="btn btn-wide" disabled={busy} onClick={() => void submit()}><span>{busy ? t("loading") : t("confirm")}</span><b>{money(tt.total, lang)}</b></button>
      </div>

      {picker.which === "new" && <AddressPicker onClose={picker.close} onSaved={(id) => { setAddr(id); setErr(""); }} />}
    </div>
  );
}
