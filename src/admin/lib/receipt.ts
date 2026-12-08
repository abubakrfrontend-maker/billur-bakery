// Kitchen / customer receipt for a 58 mm thermal printer (about 48 mm printable width).
// Printed through a hidden frame, so no pop-up window is needed. The browser shows its print dialog;
// to print without it, start Chrome with --kiosk-printing and make the thermal printer the default.
import { getDb, getProduct, optionOf, type Order } from "../../lib/db";
import { MARK_H, MARK_PATH, MARK_W } from "../../components/mark";

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const num = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
const p2 = (n: number) => String(n).padStart(2, "0");
const stamp = (ts: number) => { const d = new Date(ts); return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} ${p2(d.getHours())}:${p2(d.getMinutes())}`; };

export function receiptHtml(o: Order) {
  const db = getDb();
  const branch = db.branches.find((b) => b.id === o.place);
  const row = (a: string, b: string, cls = "") => `<div class="row ${cls}"><span>${a}</span><span>${b}</span></div>`;
  const lines = o.lines.map((l) => {
    const p = getProduct(l.id);
    const opt = p?.opts ? optionOf(p, l.opt)?.name.uz : "";
    return `<div class="item"><div>${esc(p?.name.uz ?? l.id)}${opt ? ` <i>(${esc(opt)})</i>` : ""}</div>${row(`${l.qty} × ${num(l.price)}`, num(l.price * l.qty))}</div>`;
  }).join("");
  const info = [
    ["Mijoz", `${esc(o.name)}<br>${esc(o.phone)}`],
    o.recipient ? ["Qabul qiladi", `${esc(o.recipient.name)}<br>${esc(o.recipient.phone)}`] : null,
    [o.mode === "delivery" ? "Manzil" : "Olib ketish", esc(branch ? `${branch.name.uz}, ${branch.addr.uz}` : o.place)],
    ["Vaqt", o.time === "asap" ? "Imkon qadar tez" : `Bugun, ${esc(o.time)}`],
    ["Toʻlov", o.pay === "cash" ? "Naqd pul" : "Karta (terminal)"],
    o.comment ? ["Izoh", esc(o.comment)] : null,
    o.gift ? ["Sovgʻa", `${esc(o.gift.uz)} (${o.gift.no}-buyurtma)`] : null,
  ].filter(Boolean) as string[][];

  return `<!doctype html><html><head><meta charset="utf-8"><title>Chek №${o.no}</title><style>
@page { size: 58mm auto; margin: 0; }
* { box-sizing: border-box; }
body { width: 58mm; margin: 0; padding: 3mm 4mm 6mm; font: 600 11px/1.35 Arial, Helvetica, sans-serif; color: #000; }
.c { text-align: center; }
svg { display: block; margin: 0 auto 1mm; }
h1 { margin: 0; font-size: 14px; letter-spacing: .08em; }
.small { font-size: 10px; font-weight: 500; }
hr { border: 0; border-top: 1px dashed #000; margin: 2mm 0; }
.no { font-size: 18px; font-weight: 800; margin: 1mm 0 0; }
.mode { display: inline-block; margin-top: 1mm; padding: 0 2mm; border: 1.5px solid #000; font-weight: 800; }
.row { display: flex; justify-content: space-between; gap: 2mm; }
.row span:last-child { white-space: nowrap; }
.item { margin-bottom: 1.5mm; }
.item > div:first-child { font-weight: 700; }
.item i { font-weight: 500; font-style: normal; }
.total { font-size: 15px; font-weight: 800; margin-top: 1mm; }
dl { margin: 0; } dt { font-size: 9.5px; font-weight: 500; text-transform: uppercase; margin-top: 1.2mm; } dd { margin: 0; font-weight: 700; word-break: break-word; }
</style></head><body>
<div class="c">
  <svg width="64" height="${Math.round((64 * MARK_H) / MARK_W)}" viewBox="0 0 ${MARK_W} ${MARK_H}" fill="#000" fill-rule="evenodd"><path d="${MARK_PATH}"/></svg>
  <h1>BILLUR BAKERY</h1>
  ${db.settings.phone ? `<div class="small">${esc(db.settings.phone)}</div>` : ""}
  <hr>
  <div class="no">№${o.no}</div>
  <div class="small">${stamp(o.at)}</div>
  <div class="mode">${o.mode === "delivery" ? "YETKAZISH" : "OLIB KETISH"}</div>
</div>
<hr>
${lines}
<hr>
${row("Mahsulotlar", num(o.subtotal))}
${o.discount ? row(`Chegirma${o.promo ? ` (${esc(o.promo)})` : ""}`, "−" + num(o.discount)) : ""}
${o.mode === "delivery" ? row("Yetkazish", o.delivery ? num(o.delivery) : "bepul") : ""}
${row("JAMI", num(o.total) + " soʻm", "total")}
<hr>
<dl>${info.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("")}</dl>
<hr>
<div class="c small">Xaridingiz uchun rahmat!</div>
</body></html>`;
}

/** Prints the receipt. Returns false when the browser refused (very rare). */
export function printReceipt(o: Order) {
  try {
    const f = document.createElement("iframe");
    f.setAttribute("aria-hidden", "true");
    f.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
    document.body.appendChild(f);
    const w = f.contentWindow!;
    w.document.open(); w.document.write(receiptHtml(o)); w.document.close();
    const go = () => { w.focus(); w.print(); setTimeout(() => f.remove(), 60000); };
    // give the logo a moment to lay out
    setTimeout(go, 150);
    return true;
  } catch { return false; }
}
