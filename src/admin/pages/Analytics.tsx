// Analytics: sales over a period compared with the period before, when people order (weekday × hour),
// best sellers, returning customers, couriers' delivery times and the customers' star ratings.
import { useEffect, useMemo, useState } from "react";
import { getProduct, ordersSince, useDb, type Order } from "../../lib/db";
import { goTo } from "../AdminApp";
import { Empty, Icon, PageHead, dateTime, money, num } from "../kit";
import type { IconName } from "../../components/icons";

const DAY = 86400000;
const PERIODS = [7, 30, 90] as const;
type Period = (typeof PERIODS)[number];
const HOURS = Array.from({ length: 16 }, (_, i) => i + 7); // 07:00 ... 22:00
const WEEK = ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"]; // Monday first
const ok = (o: Order) => o.status !== "cancelled";
const dayStart = (ts: number) => { const d = new Date(ts); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
const sum = (list: Order[]) => list.reduce((n, o) => n + o.total, 0);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const mins = (ms: number) => `${Math.round(ms / 60000)} daq`;
const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : null);

function Trend({ now, before }: { now: number; before: number }) {
  const p = pct(now, before);
  if (p === null) return <em>oldingi davr: maʼlumot yoʻq</em>;
  return <em className={p > 0 ? "up" : p < 0 ? "down" : ""}>{p > 0 ? "▲ +" : p < 0 ? "▼ " : ""}{p}% oldingi davrga nisbatan</em>;
}

export default function Analytics() {
  const db = useDb();
  const [period, setPeriod] = useState<Period>(30);
  const [loaded, setLoaded] = useState<{ from: number; list: Order[] } | null>(null);
  const [err, setErr] = useState("");
  const today0 = dayStart(Date.now());
  const from = today0 - (period - 1) * DAY;
  const prevFrom = from - period * DAY;

  // One read of the whole range (current + previous period); the live list adds what came in since.
  useEffect(() => {
    let alive = true;
    setErr("");
    ordersSince(prevFrom).then((list) => { if (alive) setLoaded({ from: prevFrom, list }); })
      .catch((e) => { if (alive) setErr(e instanceof Error ? e.message : "xato"); });
    return () => { alive = false; };
  }, [prevFrom]);

  const all = useMemo(() => {
    if (!loaded || loaded.from !== prevFrom) return null;
    const m = new Map(loaded.list.map((o) => [o.id, o]));
    db.orders.filter((o) => o.at >= prevFrom).forEach((o) => m.set(o.id, o));
    return [...m.values()];
  }, [loaded, db.orders, prevFrom]);

  const head = (
    <PageHead title="Analitika" sub="Savdo, mijozlar, kuryerlar va baholar">
      <div className="a-seg">
        {PERIODS.map((p) => <button type="button" key={p} className={period === p ? "on" : ""} onClick={() => setPeriod(p)}>{p} kun</button>)}
      </div>
    </PageHead>
  );
  if (err) return <>{head}<div className="a-card"><Empty icon="info" title="Maʼlumot yuklanmadi" text={err} /></div></>;
  if (!all) return <>{head}<div className="a-card"><p className="muted">Yuklanmoqda…</p></div></>;

  const cur = all.filter((o) => o.at >= from && ok(o));
  const prev = all.filter((o) => o.at < from && ok(o));
  const cancelled = all.filter((o) => o.at >= from && !ok(o)).length;
  const rated = cur.filter((o) => o.rating);
  const prevRated = prev.filter((o) => o.rating);

  // ---- revenue by day (by week for 90 days) ----
  const step = period === 90 ? 7 : 1;
  const buckets = Array.from({ length: Math.ceil(period / step) }, (_, i) => {
    const start = from + i * step * DAY, end = Math.min(start + step * DAY, today0 + DAY);
    const list = cur.filter((o) => o.at >= start && o.at < end);
    const d = new Date(start);
    return { label: `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, "0")}`, sum: sum(list), count: list.length, last: end > today0 };
  });
  const maxB = Math.max(1, ...buckets.map((b) => b.sum));

  // ---- weekday × hour ----
  const grid = WEEK.map(() => HOURS.map(() => 0));
  cur.forEach((o) => {
    const d = new Date(o.at), h = HOURS.indexOf(d.getHours());
    if (h >= 0) grid[(d.getDay() + 6) % 7][h]++;
  });
  const maxG = Math.max(1, ...grid.flat());
  const busiest = grid.flatMap((r, w) => r.map((c, h) => ({ c, w, h }))).sort((a, b) => b.c - a.c)[0];

  // ---- products ----
  const sold = new Map<string, { qty: number; sum: number }>();
  cur.forEach((o) => o.lines.forEach((l) => {
    const x = sold.get(l.id) ?? { qty: 0, sum: 0 };
    sold.set(l.id, { qty: x.qty + l.qty, sum: x.sum + l.qty * l.price });
  }));
  const products = [...sold].sort((a, b) => b[1].sum - a[1].sum).slice(0, 8);
  const curSum = sum(cur);

  // ---- customers ----
  const byCustomer = new Map<string, Order[]>();
  cur.forEach((o) => byCustomer.set(o.uid, [...(byCustomer.get(o.uid) ?? []), o]));
  const returning = [...byCustomer.values()].filter((l) => l.length >= 2).length;
  const newCustomers = db.customers.filter((c) => c.firstSeen >= from).length;
  const topCustomers = [...byCustomer.values()].map((l) => ({ o: l[0], n: l.length, sum: sum(l) })).sort((a, b) => b.sum - a.sum).slice(0, 5);

  // ---- couriers ----
  const courierRows = [...new Set(cur.filter((o) => o.courierName && o.deliveredAt).map((o) => o.courierName!))].map((name) => {
    const list = cur.filter((o) => o.courierName === name && o.deliveredAt);
    const r = list.filter((o) => o.rating);
    return {
      name, count: list.length,
      road: avg(list.filter((o) => o.takenAt).map((o) => o.deliveredAt! - o.takenAt!)),
      total: avg(list.map((o) => o.deliveredAt! - o.at)),
      rating: r.length ? avg(r.map((o) => o.rating!)) : 0,
    };
  }).sort((a, b) => b.count - a.count);

  // ---- ratings ----
  const dist = [5, 4, 3, 2, 1].map((s) => ({ s, n: rated.filter((o) => o.rating === s).length }));
  const maxD = Math.max(1, ...dist.map((d) => d.n));
  const low = rated.filter((o) => o.rating! <= 3).slice(0, 8);

  const delivery = cur.filter((o) => o.mode === "delivery").length;
  const cash = cur.filter((o) => o.pay === "cash").length;
  const promo = cur.filter((o) => o.promo).length;
  const share = (n: number) => (cur.length ? Math.round((n / cur.length) * 100) : 0);

  const cards: [IconName, string, string, React.ReactNode][] = [
    ["banknote", "Tushum", money(curSum), <Trend now={curSum} before={sum(prev)} />],
    ["clipboard-list", "Buyurtmalar", num(cur.length), <Trend now={cur.length} before={prev.length} />],
    ["receipt", "Oʻrtacha chek", money(cur.length ? curSum / cur.length : 0), <Trend now={cur.length ? curSum / cur.length : 0} before={prev.length ? sum(prev) / prev.length : 0} />],
    ["star", "Oʻrtacha baho", rated.length ? avg(rated.map((o) => o.rating!)).toFixed(1) + " / 5" : "—",
      <em>{rated.length ? `${rated.length} ta baho${prevRated.length ? `, oldin ${avg(prevRated.map((o) => o.rating!)).toFixed(1)}` : ""}` : "hali baho yoʻq"}</em>],
  ];

  return (
    <>
      {head}
      <div className="a-stats">
        {cards.map(([ic, label, value, sub]) => (
          <div className="a-card a-stat" key={label}><span><Icon name={ic} size={20} /></span><div><small>{label}</small><b>{value}</b>{sub}</div></div>
        ))}
      </div>

      <section className="a-card">
        <div className="a-card-head"><h2>Tushum, {period === 90 ? "haftalar" : "kunlar"} boʻyicha</h2><span className="muted">{cancelled ? `${cancelled} ta bekor qilingan hisobga olinmagan` : ""}</span></div>
        {cur.length === 0 ? <Empty icon="chart-column" title="Bu davrda buyurtma yoʻq" /> : (
          <div className="a-vbars" style={{ gridTemplateColumns: `repeat(${buckets.length}, 1fr)` }}>
            {buckets.map((b, i) => (
              <div key={i} className="a-tipwrap">
                <i style={{ height: Math.max(2, (b.sum / maxB) * 100) + "%" }} className={b.last ? "now" : ""} />
                <span className={buckets.length > 14 && i % Math.ceil(buckets.length / 10) ? "hide" : ""}>{b.label}</span>
                <div className="a-tip"><b>{money(b.sum)}</b>{b.count} ta buyurtma · {period === 90 ? "hafta " : ""}{b.label}</div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="a-grid2">
        <section className="a-card">
          <div className="a-card-head"><h2>Buyurtma vaqtlari</h2>{busiest?.c ? <span className="muted">Eng band: {WEEK[busiest.w]}, {HOURS[busiest.h]}:00</span> : null}</div>
          <div className="a-heat">
            <span />{HOURS.map((h) => <small key={h}>{h % 3 === 1 ? h : ""}</small>)}
            {grid.map((row, w) => [
              <small key={"w" + w}>{WEEK[w]}</small>,
              ...row.map((c, h) => (
                <i key={w + "-" + h} className="a-tipwrap" style={{ opacity: c ? 0.18 + (0.82 * c) / maxG : 1 }} data-z={c ? undefined : ""}>
                  <div className="a-tip"><b>{c} ta buyurtma</b>{WEEK[w]}, {HOURS[h]}:00–{HOURS[h] + 1}:00</div>
                </i>
              )),
            ])}
          </div>
          <p className="a-note">Rang qanchalik toʻq boʻlsa, oʻsha soatda shuncha koʻp buyurtma. Ishchi va pishirish jadvalini shunga qarab rejalang.</p>
        </section>
        <section className="a-card">
          <h2>Buyurtma turi</h2>
          <ul className="a-split">
            <li><span>Yetkazish</span><b>{share(delivery)}%</b><i><em style={{ width: share(delivery) + "%" }} /></i><small>{delivery} ta</small></li>
            <li><span>Olib ketish</span><b>{share(cur.length - delivery)}%</b><i><em style={{ width: share(cur.length - delivery) + "%" }} /></i><small>{cur.length - delivery} ta</small></li>
            <li><span>Naqd pul</span><b>{share(cash)}%</b><i><em style={{ width: share(cash) + "%" }} /></i><small>{cash} ta</small></li>
            <li><span>Karta</span><b>{share(cur.length - cash)}%</b><i><em style={{ width: share(cur.length - cash) + "%" }} /></i><small>{cur.length - cash} ta</small></li>
            <li><span>Promokod bilan</span><b>{share(promo)}%</b><i><em style={{ width: share(promo) + "%" }} /></i><small>{promo} ta</small></li>
          </ul>
        </section>
      </div>

      <div className="a-grid2">
        <section className="a-card">
          <h2>Mahsulotlar</h2>
          {products.length === 0 ? <Empty icon="package" title="Hali sotuv yoʻq" /> : (
            <div className="a-table-wrap"><table className="a-table">
              <thead><tr><th>Mahsulot</th><th className="r">Dona</th><th className="r">Tushum</th><th className="r">Ulushi</th></tr></thead>
              <tbody>{products.map(([id, x]) => (
                <tr key={id}><td>{getProduct(id)?.name.uz ?? id}</td><td className="r">{num(x.qty)}</td><td className="r">{money(x.sum)}</td>
                  <td className="r"><span className="a-meter"><em style={{ width: Math.round((x.sum / Math.max(1, curSum)) * 100) + "%" }} /></span>{Math.round((x.sum / Math.max(1, curSum)) * 100)}%</td></tr>
              ))}</tbody>
            </table></div>
          )}
        </section>
        <section className="a-card">
          <h2>Mijozlar</h2>
          <div className="a-minis">
            <div><b>{num(byCustomer.size)}</b><small>buyurtma berganlar</small></div>
            <div><b>{num(newCustomers)}</b><small>yangi mijozlar</small></div>
            <div><b>{byCustomer.size ? Math.round((returning / byCustomer.size) * 100) : 0}%</b><small>qayta buyurtma berganlar</small></div>
          </div>
          {topCustomers.length > 0 && <ul className="a-top5">
            {topCustomers.map((c, i) => <li key={c.o.uid}><i>{i + 1}</i><b>{c.o.name}<small className="muted"> · {c.o.phone}</small></b><span>{c.n} ta</span><em>{money(c.sum)}</em></li>)}
          </ul>}
        </section>
      </div>

      <div className="a-grid2">
        <section className="a-card">
          <h2>Kuryerlar</h2>
          {courierRows.length === 0 ? <Empty icon="bike" title="Bu davrda kuryer yetkazgan buyurtma yoʻq" /> : (
            <div className="a-table-wrap"><table className="a-table">
              <thead><tr><th>Kuryer</th><th className="r">Yetkazdi</th><th className="r" title="Buyurtmani olgandan yetkazguncha">Yoʻlda</th><th className="r" title="Buyurtma berilgandan yetkazilguncha">Jami vaqt</th><th className="r">Baho</th></tr></thead>
              <tbody>{courierRows.map((c) => (
                <tr key={c.name}><td>{c.name}</td><td className="r">{c.count}</td><td className="r">{c.road ? mins(c.road) : "—"}</td><td className="r">{mins(c.total)}</td><td className="r">{c.rating ? c.rating.toFixed(1) + " ⭐" : "—"}</td></tr>
              ))}</tbody>
            </table></div>
          )}
        </section>
        <section className="a-card">
          <h2>Baholar</h2>
          {rated.length === 0 ? <Empty icon="star" title="Hali baho yoʻq" text="Buyurtma yetkazilgach, bot mijozdan 1–5 yulduz soʻraydi." /> : <>
            <ul className="a-dist">
              {dist.map((d) => <li key={d.s}><span>{d.s} ⭐</span><i><em style={{ width: (d.n / maxD) * 100 + "%" }} /></i><b>{d.n}</b></li>)}
            </ul>
            {low.length > 0 && <>
              <h3 className="a-sub">Past baholar</h3>
              <ul className="a-low">
                {low.map((o) => (
                  <li key={o.id} onClick={() => goTo("orders", o.id)}>
                    <b>№{o.no} · {"⭐".repeat(o.rating!)}</b><span>{o.name} · {dateTime(o.ratedAt ?? o.at)}</span>
                    {o.feedback ? <p>«{o.feedback}»</p> : <p className="muted">izoh qoldirilmagan</p>}
                  </li>
                ))}
              </ul>
            </>}
          </>}
        </section>
      </div>
    </>
  );
}
