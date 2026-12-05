// Small building blocks of the admin panel.
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ICONS, type IconName } from "../components/icons";
import type { L } from "../data/catalog";
import type { Order, Status } from "../lib/db";

export function Icon({ name, size = 18, stroke = 1.8, fill = false, className = "" }:
  { name: IconName; size?: number; stroke?: number; fill?: boolean; className?: string }) {
  return (
    <svg className={"a-ic " + className} width={size} height={size} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"} stroke="currentColor"
      strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[name] }} />
  );
}

// ---- formatting -------------------------------------------------------------
export const num = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
export const money = (n: number) => `${num(n)} soʻm`;
const p2 = (x: number) => String(x).padStart(2, "0");
export const time = (ts: number) => { const d = new Date(ts); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
export function dateTime(ts: number) {
  const d = new Date(ts), now = new Date();
  const same = d.toDateString() === now.toDateString();
  const yest = new Date(now.getTime() - 86400000).toDateString() === d.toDateString();
  return (same ? "Bugun" : yest ? "Kecha" : `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()}`) + ", " + time(ts);
}

// ---- order status -----------------------------------------------------------
export const stLabel = (st: Status, o?: Pick<Order, "mode">) =>
  st === "new" ? "Yangi" : st === "cooking" ? "Tayyorlanmoqda" : st === "way" ? (o?.mode === "pickup" ? "Olib ketishga tayyor" : "Yoʻlda")
    : st === "done" ? (o?.mode === "pickup" ? "Topshirildi" : "Yetkazildi") : "Bekor qilindi";
/** Label of the button that moves an order to its next status. */
export const nextLabel = (o: Order) =>
  o.status === "new" ? "Qabul qilish" : o.status === "cooking" ? (o.mode === "pickup" ? "Tayyor boʻldi" : "Kuryerga berish")
    : o.status === "way" ? (o.mode === "pickup" ? "Topshirildi" : "Yetkazildi") : "";
export function StatusPill({ o }: { o: Order }) {
  return <span className={"a-pill a-st-" + o.status}>{stLabel(o.status, o)}</span>;
}

// ---- toast ------------------------------------------------------------------
let msg: { text: string; bad: boolean; id: number } | null = null;
const subs = new Set<() => void>();
let timer = 0;
export function toast(text: string, bad = false) {
  msg = { text, bad, id: Date.now() };
  subs.forEach((f) => f());
  clearTimeout(timer);
  timer = window.setTimeout(() => { msg = null; subs.forEach((f) => f()); }, 2600);
}
export function ToastHost() {
  const m = useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => msg);
  return m ? <div className={"a-toast" + (m.bad ? " bad" : "")} key={m.id} role="status"><Icon name={m.bad ? "info" : "circle-check"} size={16} />{m.text}</div> : null;
}
/** Shows the result of a save: the browser storage can be full when many photos are uploaded. */
export function saved(ok: boolean, text = "Saqlandi") {
  if (ok) toast(text);
  else toast("Saqlanmadi: brauzer xotirasi toʻldi. Rasmlarni kichraytiring yoki kamaytiring.", true);
  return ok;
}

// ---- modal ------------------------------------------------------------------
export function Modal({ open, title, onClose, children, footer, wide = false }:
  { open: boolean; title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="a-modal-wrap" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={"a-modal" + (wide ? " wide" : "")} role="dialog" aria-label={title}>
        <header><h2>{title}</h2><button type="button" className="a-iconbtn" aria-label="Yopish" onClick={onClose}><Icon name="x" /></button></header>
        <div className="a-modal-body">{children}</div>
        {footer && <footer>{footer}</footer>}
      </div>
    </div>
  );
}

// ---- form pieces ------------------------------------------------------------
export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return <label className={"a-field " + className}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}
export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" className={"a-toggle" + (on ? " on" : "")} role="switch" aria-checked={on} onClick={(e) => { e.stopPropagation(); onChange(!on); }}>
      <i />{label && <span>{label}</span>}
    </button>
  );
}
/** Two inputs side by side: Uzbek and Russian text of the same field. */
export function Pair({ label, value, onChange, area = false, required = false }:
  { label: string; value: L; onChange: (v: L) => void; area?: boolean; required?: boolean }) {
  const C = area ? "textarea" : "input";
  return (
    <div className="a-pair">
      <Field label={`${label} · oʻzbekcha`}><C value={value.uz} required={required} rows={2} onChange={(e) => onChange({ ...value, uz: e.target.value })} /></Field>
      <Field label={`${label} · ruscha`}><C value={value.ru} rows={2} onChange={(e) => onChange({ ...value, ru: e.target.value })} /></Field>
    </div>
  );
}
export function NumInput({ value, onChange, step = 1000, min = 0 }: { value: number; onChange: (n: number) => void; step?: number; min?: number }) {
  return <input type="number" inputMode="numeric" min={min} step={step} value={Number.isFinite(value) ? value : 0} onChange={(e) => onChange(Number(e.target.value) || 0)} />;
}

/** Reads a photo, scales it down and returns a WebP data URL small enough for the design-phase storage. */
function shrink(file: File, maxW: number, maxH: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, maxW / img.width, maxH / img.height);
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/webp", 0.8));
    };
    img.onerror = () => reject(new Error("bad image"));
    img.src = URL.createObjectURL(file);
  });
}
export function ImageInput({ value, onChange, hint, wide = false }: { value: string; onChange: (v: string) => void; hint: string; wide?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [value]);
  const pick = async (f?: File) => {
    if (!f) return;
    try { onChange(await shrink(f, wide ? 1104 : 900, wide ? 700 : 900)); } catch { toast("Rasmni oʻqib boʻlmadi", true); }
  };
  return (
    <div className={"a-image" + (wide ? " wide" : "")}>
      <div className="a-image-box" onClick={() => ref.current?.click()}>
        {value && !bad ? <img src={value} alt="" onError={() => setBad(true)} /> : <span><Icon name="image" size={26} stroke={1.4} />Rasm yoʻq</span>}
      </div>
      <div className="a-image-side">
        <button type="button" className="a-btn ghost sm" onClick={() => ref.current?.click()}><Icon name="upload" size={15} />Rasm yuklash</button>
        <small>{hint}</small>
      </div>
      <input ref={ref} type="file" accept="image/*" hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );
}

export function Empty({ icon, title, text }: { icon: IconName; title: string; text?: string }) {
  return <div className="a-empty"><Icon name={icon} size={30} stroke={1.4} /><b>{title}</b>{text && <span>{text}</span>}</div>;
}

export function PageHead({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="a-head">
      <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
      <div className="a-head-actions">{children}</div>
    </div>
  );
}
