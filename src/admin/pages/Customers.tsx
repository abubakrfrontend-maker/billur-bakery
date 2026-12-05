import { useState } from "react";
import { useDb, type Customer } from "../../lib/db";
import { goTo } from "../AdminApp";
import { Empty, Icon, Modal, PageHead, StatusPill, dateTime, money, toast } from "../kit";
import { downloadCustomers } from "../lib/export";

export default function Customers() {
  const db = useDb();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Customer | null>(null);
  const stats = (uid: string) => {
    const all = db.orders.filter((o) => o.uid === uid);
    const ok = all.filter((o) => o.status !== "cancelled");
    return { all, count: ok.length, sum: ok.reduce((n, o) => n + o.total, 0), last: all[0]?.at };
  };
  const needle = q.trim().toLowerCase();
  const list = db.customers
    .filter((c) => !needle || c.name.toLowerCase().includes(needle) || c.phone.replace(/\s/g, "").includes(needle.replace(/\s/g, "")))
    .map((c) => ({ c, s: stats(c.uid) }))
    .sort((a, b) => b.s.sum - a.s.sum || b.c.lastSeen - a.c.lastSeen);

  return (
    <>
      <PageHead title="Mijozlar" sub={`${db.customers.length} ta mijoz mini app'ni ochgan`}>
        <label className="a-search"><Icon name="search" size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ism yoki telefon" /></label>
        <button type="button" className="a-btn ghost" disabled={!db.customers.length} onClick={() => { downloadCustomers(db); toast("Mijozlar roʻyxati yuklab olindi"); }}><Icon name="download" size={16} />Excel</button>
      </PageHead>
      <div className="a-card flush">
        {list.length === 0 ? <Empty icon="users" title="Mijoz topilmadi" text="Mini app'ni ochgan har bir kishi shu yerda paydo boʻladi." /> : (
          <div className="a-table-wrap"><table className="a-table cards a-t-customers">
            <thead><tr><th>Mijoz</th><th>Til</th><th className="r">Buyurtmalar</th><th className="r">Jami xarid</th><th>Oxirgi buyurtma</th><th>Oxirgi kirish</th></tr></thead>
            <tbody>
              {list.map(({ c, s }) => (
                <tr key={c.uid} className="click" onClick={() => setOpen(c)}>
                  <td className="c-main"><div className="a-prod"><span className="a-avatar">{(c.name || "M").charAt(0).toUpperCase()}</span>
                    <span><b>{c.name || "Ismsiz mehmon"}</b><small>{c.phone || "telefon kiritilmagan"}</small></span></div></td>
                  <td className="c-lang">{c.lang === "ru" ? "Ruscha" : "Oʻzbekcha"}</td>
                  <td className="r c-count" data-l="Buyurtmalar">{s.count}</td>
                  <td className="r c-sum"><b>{money(s.sum)}</b></td>
                  <td className="c-last" data-l="Oxirgi buyurtma">{s.last ? dateTime(s.last) : <span className="muted">—</span>}</td>
                  <td className="c-seen">{dateTime(c.lastSeen)}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>

      {open && (
        <Modal open title={open.name || "Ismsiz mehmon"} onClose={() => setOpen(null)}
          footer={open.phone ? <><span className="grow" /><a className="a-btn ghost" href={"tel:" + open.phone.replace(/\s/g, "")}><Icon name="phone" size={16} />{open.phone}</a></> : undefined}>
          <p className="muted">Birinchi kirish: {dateTime(open.firstSeen)} · ID: {open.uid}</p>
          {stats(open.uid).all.length === 0 ? <Empty icon="clipboard-list" title="Hali buyurtma bermagan" /> : (
            <ul className="a-list compact">
              {stats(open.uid).all.map((o) => (
                <li key={o.id} className="click" onClick={() => goTo("orders", o.id)}>
                  <div className="grow"><b>№{o.no}</b><small>{dateTime(o.at)}</small></div><StatusPill o={o} /><b>{money(o.total)}</b>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}
    </>
  );
}
