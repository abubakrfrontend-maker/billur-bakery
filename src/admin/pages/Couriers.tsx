// Couriers (admin): add and edit couriers, see who is on shift and where, and confirm cash handovers
// (adapted from the MUSA shop's StaffPage, MapPage and CashPage).
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { REMOTE, deleteCourier, saveCourier, staffAction, useDb, type Courier } from "../../lib/db";
import { formatPhone } from "../../lib/format";
import { Empty, Field, Icon, Modal, PageHead, Toggle, dateTime, money, toast } from "../kit";

const TASHKENT = 5 * 3600 * 1000, DAY = 86400000;
const midnight = () => { const l = Date.now() + TASHKENT; return l - (l % DAY) - TASHKENT; };
const onShift = (c: Courier) => c.onShift === true && Number(c.shiftSince) >= midnight();
const fresh = (c: Courier) => Boolean(c.loc && Date.now() - c.loc.at < 10 * 60000);
const ago = (ts: number) => { const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? "hozir" : m < 60 ? `${m} daq. oldin` : dateTime(ts); };

function Editor({ start, onClose }: { start: Courier | null; onClose: () => void }) {
  const db = useDb();
  const [f, setF] = useState({ id: start?.id ?? "", name: start?.name ?? "", phone: start?.phone || "+998", active: start?.active !== false });
  const [busy, setBusy] = useState(false);
  const isNew = !start;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = f.id.trim();
    if (!/^\d{5,15}$/.test(id)) return toast("Telegram ID faqat raqamlardan iborat boʻladi", true);
    if (isNew && db.couriers.some((c) => c.id === id)) return toast("Bu Telegram ID allaqachon qoʻshilgan", true);
    if (f.name.trim().length < 2) return toast("Ismini kiriting", true);
    setBusy(true);
    try {
      await saveCourier(id, { name: f.name.trim(), phone: f.phone.replace(/\D/g, "").length > 3 ? f.phone : "", active: f.active, ...(isNew ? { createdAt: Date.now() } : {}) });
      toast(isNew ? "Kuryer qoʻshildi" : "Saqlandi");
      onClose();
    } catch { toast("Saqlanmadi", true); setBusy(false); }
  };
  return (
    <Modal open title={isNew ? "Yangi kuryer" : f.name} onClose={onClose}
      footer={<><span className="grow" /><button type="button" className="a-btn ghost" onClick={onClose}>Bekor qilish</button><button type="submit" form="crform" className="a-btn" disabled={busy}><Icon name="check" size={16} />Saqlash</button></>}>
      <form id="crform" className="a-form" onSubmit={submit}>
        <Field label="Telegram ID" hint="Kuryer botga /id yozsa, raqamini koʻradi. U botga /start yozgan boʻlishi kerak.">
          <input value={f.id} disabled={!isNew} inputMode="numeric" onChange={(e) => setF({ ...f, id: e.target.value.replace(/\D/g, "") })} /></Field>
        <div className="a-row">
          <Field label="Ismi"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={40} /></Field>
          <Field label="Telefon (mijozga koʻrinadi)"><input value={f.phone} inputMode="tel" onChange={(e) => setF({ ...f, phone: formatPhone(e.target.value) })} /></Field>
        </div>
        <Toggle on={f.active} onChange={(v) => setF({ ...f, active: v })} label="Faol (buyurtma ola oladi)" />
      </form>
    </Modal>
  );
}

function CourierMap({ couriers }: { couriers: Courier[] }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  useEffect(() => {
    const m = L.map(box.current!, { zoomControl: true, scrollWheelZoom: false }).setView([41.3111, 69.2797], 11);
    m.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []);
  const key = couriers.map((c) => `${c.id}:${c.loc?.lat},${c.loc?.lng}`).join("|");
  useEffect(() => {
    const m = map.current, g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    const pts: L.LatLngExpression[] = [];
    couriers.forEach((c) => {
      if (!c.loc) return;
      pts.push([c.loc.lat, c.loc.lng]);
      L.marker([c.loc.lat, c.loc.lng], { icon: L.divIcon({ className: "", html: `<span class="a-cmark">🛵<b>${c.name.replace(/[<>&]/g, "")}</b></span>`, iconSize: [0, 0] }) }).addTo(g);
    });
    if (pts.length) m.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 15 });
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="a-cmap" ref={box} />;
}

export default function Couriers() {
  const db = useDb();
  const [edit, setEdit] = useState<Courier | null | "new">(null);
  const [busy, setBusy] = useState("");
  if (!REMOTE) return <><PageHead title="Kuryerlar" /><div className="a-card"><Empty icon="bike" title="Kuryerlar Firebase rejimida ishlaydi" /></div></>;

  const stats = (id: string) => {
    const mine = db.orders.filter((o) => o.courierId === id);
    const sum = (st: string) => mine.filter((o) => o.cashStatus === st).reduce((s, o) => ({ n: s.n + 1, amount: s.amount + o.total }), { n: 0, amount: 0 });
    return { way: mine.filter((o) => o.status === "way").length, today: mine.filter((o) => o.status === "done" && (o.deliveredAt || 0) >= midnight()).length, held: sum("held"), pending: sum("pending") };
  };
  const settle = async (c: Courier, amount: number) => {
    if (!confirm(`${c.name}dan ${money(amount)} qabul qilindimi?`)) return;
    setBusy(c.id);
    try { const r = await staffAction<{ count: number; amount: number }>("settle", { courierId: c.id }); toast(`Qabul qilindi: ${money(r.amount)}`); }
    catch { toast("Bajarilmadi", true); } finally { setBusy(""); }
  };
  const list = [...db.couriers].sort((a, b) => Number(onShift(b)) - Number(onShift(a)) || a.name.localeCompare(b.name));
  const live = list.filter((c) => onShift(c) && fresh(c));

  return (
    <>
      <PageHead title="Kuryerlar" sub={`${list.length} ta kuryer, ${list.filter(onShift).length} tasi smenada`}>
        <button type="button" className="a-btn" onClick={() => setEdit("new")}><Icon name="plus" size={16} />Yangi kuryer</button>
      </PageHead>

      <section className="a-card">
        <div className="a-card-head"><h2>Xaritada</h2><span className="muted">{live.length ? `${live.length} ta kuryer joylashuvini yuboryapti` : "Smenadagi kuryerlarning joylashuvi shu yerda chiqadi"}</span></div>
        <CourierMap couriers={live} />
      </section>

      <div className="a-card flush">
        {list.length === 0 ? <Empty icon="bike" title="Kuryer yoʻq" text="Kuryer qoʻshing: u botdagi «Menyu» orqali kuryer ilovasini ochadi." /> : (
          <div className="a-table-wrap"><table className="a-table cards a-t-couriers">
            <thead><tr><th>Kuryer</th><th>Holat</th><th className="r">Yoʻlda / bugun</th><th className="r">Qoʻlidagi naqd</th><th>Faol</th><th /></tr></thead>
            <tbody>
              {list.map((c) => {
                const s = stats(c.id), cash = s.held.amount + s.pending.amount;
                return (
                  <tr key={c.id} className={"click" + (c.active === false ? " off" : "")} onClick={() => setEdit(c)}>
                    <td className="c-main"><div className="a-prod"><span className="a-avatar">🛵</span><span><b>{c.name}</b><small>{c.phone || "telefon yoʻq"} · ID {c.id}</small></span></div></td>
                    <td className="c-st">{onShift(c) ? <span className="a-pill a-st-done">Smenada</span> : <span className="a-pill a-st-cancelled">Dam olyapti</span>}
                      {c.loc && <small>{fresh(c) ? "📍 " : ""}{ago(c.loc.at)}</small>}</td>
                    <td className="r c-count">{s.way} / {s.today}</td>
                    <td className="r c-sum">{cash ? <><b>{money(cash)}</b>{s.pending.n > 0 && <small>tasdiq kutyapti: {money(s.pending.amount)}</small>}</> : <span className="muted">—</span>}</td>
                    <td className="c-toggle"><Toggle on={c.active !== false} onChange={(v) => void saveCourier(c.id, { active: v })} /></td>
                    <td className="r nowrap c-act" onClick={(e) => e.stopPropagation()}>
                      {cash > 0 && <button type="button" className="a-btn sm" disabled={busy === c.id} onClick={() => void settle(c, cash)}>Pulni oldim</button>}
                      <button type="button" className="a-iconbtn danger" aria-label="Oʻchirish" onClick={() => { if (confirm(`${c.name} oʻchirilsinmi? Eski buyurtmalarda ismi qoladi.`)) void deleteCourier(c.id).then(() => toast("Oʻchirildi")); }}><Icon name="trash-2" size={16} /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
        )}
      </div>
      {edit && <Editor start={edit === "new" ? null : edit} onClose={() => setEdit(null)} />}
    </>
  );
}
