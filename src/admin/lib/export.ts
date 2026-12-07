// Excel downloads of the admin panel: orders, products, customers and a combined report.
import { getProduct, optionOf, type DB, type Order } from "../../lib/db";
import { stLabel } from "../kit";
import { downloadWorkbook, type Cell, type SheetSpec } from "./xlsx";

const p2 = (n: number) => String(n).padStart(2, "0");
const day = (ts: number) => { const d = new Date(ts); return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}`; };
const clock = (ts: number) => { const d = new Date(ts); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
const stamp = () => { const d = new Date(); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const paid = (o: Order) => o.status !== "cancelled";
const lineName = (id: string, opt: string) => {
  const p = getProduct(id);
  if (!p) return id;
  return p.opts ? `${p.name.uz} (${optionOf(p, opt)?.name.uz ?? ""})` : p.name.uz;
};
const made = () => `Yuklab olingan: ${day(Date.now())}, ${clock(Date.now())}`;

// ---- sheets -----------------------------------------------------------------
export function ordersSheet(db: DB, orders: Order[], title = "Buyurtmalar"): SheetSpec {
  const rows: Cell[][] = orders.map((o) => {
    const branch = db.branches.find((b) => b.id === o.place);
    return [
      o.no, day(o.at), clock(o.at), stLabel(o.status, o), o.name, o.phone,
      o.mode === "delivery" ? "Yetkazib berish" : "Olib ketish",
      branch ? `${branch.name.uz}, ${branch.addr.uz}` : o.place,
      o.time === "asap" ? "Imkon qadar tez" : o.time,
      o.pay === "cash" ? "Naqd" : "Karta",
      o.lines.map((l) => `${l.qty} × ${lineName(l.id, l.opt)}`).join("; "),
      o.subtotal, o.discount || null, o.promo, o.delivery || null, o.total, o.comment,
      o.recipient?.name ?? "", o.recipient?.phone ?? "", o.lat !== undefined ? `https://www.google.com/maps/search/?api=1&query=${o.lat},${o.lng}` : "", o.courierName ?? "", o.rating ?? null, o.feedback ?? "",
    ];
  });
  const ok = orders.filter(paid);
  const sum = (f: (o: Order) => number) => ok.reduce((n, o) => n + f(o), 0);
  rows.push([`Jami (${ok.length} ta, bekor qilinganlarsiz)`, "", "", "", "", "", "", "", "", "", "", sum((o) => o.subtotal), sum((o) => o.discount), "", sum((o) => o.delivery), sum((o) => o.total), "", "", "", "", "", "", ""]);
  return {
    name: "Buyurtmalar", title: [`Billur Bakery · ${title}`, made()],
    headers: ["№", "Sana", "Vaqt", "Holat", "Mijoz", "Telefon", "Turi", "Manzil / filial", "Yetkazish vaqti", "Toʻlov", "Mahsulotlar", "Mahsulotlar, soʻm", "Chegirma", "Promokod", "Yetkazish", "Jami, soʻm", "Izoh", "Qabul qiluvchi", "Qabul qiluvchi tel.", "Xarita", "Kuryer", "Baho", "Mijoz izohi"],
    styles: ["text", "text", "text", "text", "text", "text", "text", "text", "text", "text", "text", "money", "money", "text", "money", "money", "text", "text", "text", "text", "text", "number", "text"],
    widths: [8, 12, 8, 18, 22, 19, 16, 36, 16, 9, 60, 17, 12, 13, 12, 14, 30, 22, 19, 40, 20, 7, 40],
    rows, totalRow: true,
  };
}

/** One row per ordered product: handy for pivot tables. */
export function linesSheet(orders: Order[]): SheetSpec {
  const rows: Cell[][] = orders.filter(paid).flatMap((o) =>
    o.lines.map((l) => [o.no, day(o.at), lineName(l.id, l.opt), l.qty, l.price, l.qty * l.price]));
  return {
    name: "Tarkibi", headers: ["Buyurtma №", "Sana", "Mahsulot", "Soni", "Narx, soʻm", "Summa, soʻm"],
    styles: ["text", "text", "text", "number", "money", "money"], widths: [12, 12, 40, 8, 13, 14], rows,
  };
}

export function productsSheet(db: DB): SheetSpec {
  const sold = new Map<string, { qty: number; sum: number }>();
  db.orders.filter(paid).forEach((o) => o.lines.forEach((l) => {
    const x = sold.get(l.id) ?? { qty: 0, sum: 0 };
    sold.set(l.id, { qty: x.qty + l.qty, sum: x.sum + l.qty * l.price });
  }));
  const badge = { hit: "Xit", new: "Yangi", sale: "Chegirma" };
  const rows: Cell[][] = db.products.map((p) => [
    p.name.uz, p.name.ru, db.categories.find((c) => c.id === p.cat)?.name.uz ?? "",
    p.opts ? p.opts[0].price : p.price, p.old ?? null,
    p.opts ? p.opts.map((o) => `${o.name.uz}: ${o.price}`).join("; ") : p.unit.uz,
    p.badge ? badge[p.badge] : "", p.popular ? "Ha" : "", p.active === false ? "Yoʻq" : "Ha",
    sold.get(p.id)?.qty ?? 0, sold.get(p.id)?.sum ?? 0, p.desc.uz,
  ]);
  return {
    name: "Mahsulotlar", title: ["Billur Bakery · Mahsulotlar", made()],
    headers: ["Nomi", "Nomi (ruscha)", "Kategoriya", "Narx, soʻm", "Eski narx", "Hajmi / turlari", "Nishon", "Ommabop", "Sotuvda", "Sotilgan, dona", "Tushum, soʻm", "Tavsif"],
    styles: ["text", "text", "text", "money", "money", "text", "text", "text", "text", "number", "money", "text"],
    widths: [28, 28, 16, 12, 11, 34, 10, 10, 9, 15, 14, 44], rows,
  };
}

export function customersSheet(db: DB): SheetSpec {
  const rows: Cell[][] = db.customers.map((c) => {
    const all = db.orders.filter((o) => o.uid === c.uid);
    const ok = all.filter(paid);
    const sum = ok.reduce((n, o) => n + o.total, 0);
    return [c.name || "Ismsiz mehmon", c.phone, c.lang === "ru" ? "Ruscha" : "Oʻzbekcha", ok.length, sum, ok.length ? Math.round(sum / ok.length) : null,
      all[0] ? `${day(all[0].at)} ${clock(all[0].at)}` : "", day(c.firstSeen), `${day(c.lastSeen)} ${clock(c.lastSeen)}`, c.uid];
  }).sort((a, b) => (b[4] as number) - (a[4] as number));
  return {
    name: "Mijozlar", title: ["Billur Bakery · Mijozlar", made()],
    headers: ["Ism", "Telefon", "Til", "Buyurtmalar", "Jami xarid, soʻm", "Oʻrtacha chek", "Oxirgi buyurtma", "Birinchi kirish", "Oxirgi kirish", "ID"],
    styles: ["text", "text", "text", "number", "money", "money", "text", "text", "text", "text"],
    widths: [26, 19, 12, 13, 17, 14, 18, 14, 18, 14], rows,
  };
}

/** Revenue by day for the last `days` days (cancelled orders excluded). */
export function dailySheet(db: DB, days = 30): SheetSpec {
  const now = new Date();
  const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const rows: Cell[][] = [];
  let count = 0, total = 0;
  for (let i = days - 1; i >= 0; i--) {
    const from = t0 - i * 86400000;
    const list = db.orders.filter((o) => o.at >= from && o.at < from + 86400000 && paid(o));
    const sum = list.reduce((n, o) => n + o.total, 0);
    rows.push([day(from), list.length, sum, list.length ? Math.round(sum / list.length) : null]);
    count += list.length; total += sum;
  }
  rows.push(["Jami", count, total, count ? Math.round(total / count) : null]);
  return {
    name: "Kunlik tushum", title: [`Billur Bakery · Soʻnggi ${days} kun`, made()],
    headers: ["Sana", "Buyurtmalar", "Tushum, soʻm", "Oʻrtacha chek"], styles: ["text", "number", "money", "money"], widths: [14, 13, 16, 15], rows, totalRow: true,
  };
}

// ---- downloads --------------------------------------------------------------
export const downloadOrders = (db: DB, orders: Order[], label?: string) =>
  downloadWorkbook(`billur-buyurtmalar-${stamp()}`, [ordersSheet(db, orders, label), linesSheet(orders)]);
export const downloadProducts = (db: DB) => downloadWorkbook(`billur-mahsulotlar-${stamp()}`, [productsSheet(db)]);
export const downloadCustomers = (db: DB) => downloadWorkbook(`billur-mijozlar-${stamp()}`, [customersSheet(db)]);
export const downloadReport = (db: DB) =>
  downloadWorkbook(`billur-hisobot-${stamp()}`, [dailySheet(db), ordersSheet(db, db.orders), linesSheet(db.orders), productsSheet(db), customersSheet(db)]);
