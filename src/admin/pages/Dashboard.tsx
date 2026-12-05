import { getProduct, useDb, type Order } from "../../lib/db";
import { goTo } from "../AdminApp";
import { Empty, Icon, PageHead, StatusPill, dateTime, money, num, toast } from "../kit";
import { downloadReport } from "../lib/export";
import type { IconName } from "../../components/icons";

const dayStart = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
const paid = (o: Order) => o.status !== "cancelled";
const DAYS = ["Ya", "Du", "Se", "Ch", "Pa", "Ju", "Sh"];

export default function Dashboard() {
  const db = useDb();
  const t0 = dayStart();
  const today = db.orders.filter((o) => o.at >= t0);
  const active = db.orders.filter((o) => !["done", "cancelled"].includes(o.status));
  const week = Array.from({ length: 7 }, (_, i) => {
    const from = t0 - (6 - i) * 86400000;
    const list = db.orders.filter((o) => o.at >= from && o.at < from + 86400000 && paid(o));
    return { day: DAYS[new Date(from).getDay()], sum: list.reduce((n, o) => n + o.total, 0), count: list.length };
  });
  const max = Math.max(1, ...week.map((w) => w.sum));
  const sold = new Map<string, { qty: number; sum: number }>();
  db.orders.filter(paid).forEach((o) => o.lines.forEach((l) => {
    const x = sold.get(l.id) ?? { qty: 0, sum: 0 };
    sold.set(l.id, { qty: x.qty + l.qty, sum: x.sum + l.qty * l.price });
  }));
  const top = [...sold].sort((a, b) => b[1].qty - a[1].qty).slice(0, 5);

  const cards: [IconName, string, string, string][] = [
    ["clipboard-list", "Bugungi buyurtmalar", num(today.length), `${today.filter((o) => o.status === "new").length} tasi yangi`],
    ["banknote", "Bugungi tushum", money(today.filter(paid).reduce((n, o) => n + o.total, 0)), "bekor qilinganlarsiz"],
    ["flame", "Jarayondagi buyurtmalar", num(active.length), "yakunlanmagan"],
    ["users", "Mijozlar", num(db.customers.length), `${db.products.filter((p) => p.active !== false).length} ta faol mahsulot`],
  ];

  return (
    <>
      <PageHead title="Boshqaruv paneli" sub="Doʻkonning bugungi holati">
        <button type="button" className="a-btn ghost" onClick={() => { downloadReport(db); toast("Hisobot yuklab olindi"); }}><Icon name="file-spreadsheet" size={16} />Hisobot (Excel)</button>
      </PageHead>
      <div className="a-stats">
        {cards.map(([ic, label, value, sub]) => (
          <div className="a-card a-stat" key={label}><span><Icon name={ic} size={20} /></span><div><small>{label}</small><b>{value}</b><em>{sub}</em></div></div>
        ))}
      </div>

      <div className="a-grid2">
        <section className="a-card">
          <h2>Soʻnggi 7 kun tushumi</h2>
          <div className="a-bars">
            {week.map((w, i) => (
              <div key={i} title={`${money(w.sum)} · ${w.count} ta buyurtma`}>
                <small>{w.sum ? num(Math.round(w.sum / 1000)) + "k" : ""}</small>
                <i style={{ height: Math.max(3, (w.sum / max) * 100) + "%" }} className={i === 6 ? "now" : ""} />
                <span>{w.day}</span>
              </div>
            ))}
          </div>
        </section>
        <section className="a-card">
          <h2>Eng koʻp sotilgan</h2>
          {top.length === 0 ? <Empty icon="package" title="Hali sotuv yoʻq" /> : (
            <ul className="a-top5">
              {top.map(([id, x], i) => (
                <li key={id}><i>{i + 1}</i><b>{getProduct(id)?.name.uz ?? id}</b><span>{x.qty} dona</span><em>{money(x.sum)}</em></li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="a-card">
        <div className="a-card-head"><h2>Soʻnggi buyurtmalar</h2><button type="button" className="a-link" onClick={() => goTo("orders")}>Hammasi<Icon name="arrow-right" size={15} /></button></div>
        {db.orders.length === 0 ? <Empty icon="clipboard-list" title="Buyurtmalar yoʻq" text="Mini app'dan berilgan buyurtma shu yerda koʻrinadi." /> : (
          <div className="a-table-wrap"><table className="a-table cards a-t-recent">
            <tbody>
              {db.orders.slice(0, 6).map((o) => (
                <tr key={o.id} className="click" onClick={() => goTo("orders", o.id)}>
                  <td className="c-no"><b>№{o.no}</b></td><td className="c-time">{dateTime(o.at)}</td><td className="c-who">{o.name}<small>{o.phone}</small></td>
                  <td className="r c-sum"><b>{money(o.total)}</b></td><td className="r c-st"><StatusPill o={o} /></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </section>
    </>
  );
}
