import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { ICONS, type IconName } from "./icons";
import { back, useRoute } from "../lib/router";
import { useFullscreen } from "../lib/telegram";
import { useT } from "../i18n";
import { num, cur } from "../lib/format";
import { productImg } from "../lib/db";
import { MARK_H, MARK_PATH, MARK_W } from "./mark";

// ---- Icon -------------------------------------------------------------------
// `size` is in design pixels (390-wide screen) and scales with the root font size.
export function Icon({ name, size = 20, stroke = 1.75, className = "", fill = false }:
  { name: IconName; size?: number; stroke?: number; className?: string; fill?: boolean }) {
  const s = size / 16 + "rem";
  return (
    <svg className={"ic " + className} style={{ width: s, height: s }} viewBox="0 0 24 24" fill={fill ? "currentColor" : "none"}
      stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ICONS[name] }} />
  );
}

// Solid home glyph for the active tab (the reference shows a filled house).
export function HomeFill({ size = 22 }: { size?: number }) {
  const s = size / 16 + "rem";
  return (
    <svg className="ic" style={{ width: s, height: s }} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M10.8 2.65a1.9 1.9 0 0 1 2.4 0l7.1 5.9c.44.36.7.9.7 1.47V19a2 2 0 0 1-2 2h-3.5a.5.5 0 0 1-.5-.5V15a1.5 1.5 0 0 0-1.5-1.5h-3A1.5 1.5 0 0 0 9 15v5.5a.5.5 0 0 1-.5.5H5a2 2 0 0 1-2-2v-8.98c0-.57.26-1.1.7-1.47z" />
    </svg>
  );
}

export function MenuGlyph({ size = 25 }: { size?: number }) {
  const s = size / 16 + "rem";
  return (
    <svg className="ic" style={{ width: s, height: s }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden="true">
      <path d="M3 6h18M3 12h18M3 18h12" />
    </svg>
  );
}

// ---- Logo -------------------------------------------------------------------
/** The bread "BB" mark alone, sized by width in design pixels. */
export function Mark({ width, className = "" }: { width: number; className?: string }) {
  return (
    <svg className={"mark " + className} style={{ width: width / 16 + "rem", height: (width * MARK_H) / MARK_W / 16 + "rem" }}
      viewBox={`0 0 ${MARK_W} ${MARK_H}`} fill="currentColor" fillRule="evenodd" aria-hidden="true">
      <path d={MARK_PATH} />
    </svg>
  );
}

/** Mark + BILLUR BAKERY, as in the logo file. `big` for the splash and the side menu. */
export function Logo({ small = false, big = false }: { small?: boolean; big?: boolean }) {
  return (
    <div className={"logo" + (small ? " logo-sm" : big ? " logo-big" : "")} role="img" aria-label="Billur Bakery">
      <Mark width={small ? 34 : big ? 104 : 48} />
      <span className="logo-name">Billur Bakery</span>
    </div>
  );
}

// ---- Photo with placeholder -------------------------------------------------
export const pImg = productImg;
export function Photo({ src, alt = "", icon = "croissant", className = "" }:
  { src: string; alt?: string; icon?: IconName; className?: string }) {
  const [bad, setBad] = useState(false);
  useEffect(() => setBad(false), [src]);
  return (
    <div className={"photo " + className}>
      {bad
        ? <div className="photo-ph"><Icon name={icon} size={30} stroke={1.2} /></div>
        : <img src={src} alt={alt} loading="lazy" decoding="async" draggable={false} onError={() => setBad(true)} />}
    </div>
  );
}

// ---- Price ------------------------------------------------------------------
export function Price({ value, old, className = "" }: { value: number; old?: number; className?: string }) {
  const { lang } = useT();
  return (
    <span className={"price " + className}>
      <b>{num(value)}</b><small>{cur(lang)}</small>
      {old ? <s>{num(old)}</s> : null}
    </span>
  );
}

// ---- Quantity stepper -------------------------------------------------------
export function Stepper({ qty, onChange, size = "md" }: { qty: number; onChange: (q: number) => void; size?: "sm" | "md" | "lg" }) {
  return (
    <div className={"stepper stepper-" + size} onClick={(e) => e.stopPropagation()}>
      <button type="button" aria-label="−" onClick={() => onChange(qty - 1)}><Icon name="minus" size={size === "lg" ? 18 : 14} stroke={2.25} /></button>
      <span>{qty}</span>
      <button type="button" aria-label="+" onClick={() => onChange(qty + 1)}><Icon name="plus" size={size === "lg" ? 18 : 14} stroke={2.25} /></button>
    </div>
  );
}

// ---- Full-screen top bar ----------------------------------------------------
// In Telegram full screen the strip between Telegram's close and menu buttons shows the logo (home)
// or the page title; the page then hides its own title and back button (Telegram shows a back button).
const top = { path: "", title: "", v: 0 };
const topListeners = new Set<() => void>();
/** The title the full-screen top bar shows on this page. Without it the bar shows the logo. */
export function useTopTitle(title: string) {
  const { path } = useRoute();
  useEffect(() => {
    Object.assign(top, { path, title, v: top.v + 1 });
    topListeners.forEach((f) => f());
  }, [path, title]);
}
export function TopBar() {
  const fs = useFullscreen();
  const { path } = useRoute();
  useSyncExternalStore((l) => { topListeners.add(l); return () => topListeners.delete(l); }, () => top.v);
  if (!fs) return null;
  const title = top.path === path ? top.title : "";
  return (
    <div className="tgbar">
      {title ? <b>{title}</b> : <span className="tgbar-logo" role="img" aria-label="Billur Bakery"><Mark width={34} /><span>BILLUR BAKERY</span></span>}
    </div>
  );
}

// ---- Inner page header ------------------------------------------------------
export function PageHead({ title, fallback = "/", right }: { title: string; fallback?: string; right?: ReactNode }) {
  useTopTitle(title);
  return (
    <header className="pagehead">
      <button type="button" className="roundbtn" aria-label="Back" onClick={() => back(fallback)}><Icon name="chevron-left" size={20} stroke={2} /></button>
      <h1>{title}</h1>
      <div className="pagehead-right">{right}</div>
    </header>
  );
}

// ---- Empty state ------------------------------------------------------------
export function Empty({ icon, title, text, action }: { icon: IconName; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-ic"><Icon name={icon} size={34} stroke={1.4} /></div>
      <h2>{title}</h2>
      <p>{text}</p>
      {action}
    </div>
  );
}

// ---- Bottom sheet -----------------------------------------------------------
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    document.body.classList.add("lock");
    return () => document.body.classList.remove("lock");
  }, [open]);
  if (!open) return null;
  return (
    <div className="sheet-wrap" onClick={onClose}>
      <div className="sheet" role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" />
        <div className="sheet-head">
          <h2>{title}</h2>
          <button type="button" className="roundbtn roundbtn-sm" aria-label="Close" onClick={onClose}><Icon name="x" size={16} stroke={2} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

// ---- Toast ------------------------------------------------------------------
let toastMsg: { text: string; id: number } | null = null;
const toastSubs = new Set<() => void>();
let toastTimer = 0;
export function toast(text: string) {
  toastMsg = { text, id: Date.now() };
  toastSubs.forEach((f) => f());
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => { toastMsg = null; toastSubs.forEach((f) => f()); }, 1900);
}
export function ToastHost() {
  const m = useSyncExternalStore((f) => { toastSubs.add(f); return () => toastSubs.delete(f); }, () => toastMsg);
  return m ? <div className="toast" key={m.id} role="status"><Icon name="circle-check" size={16} stroke={2} />{m.text}</div> : null;
}

// ---- Totals rows ------------------------------------------------------------
export function SumRows({ subtotal, discount, delivery, total, showDelivery = true }:
  { subtotal: number; discount: number; delivery: number; total: number; showDelivery?: boolean }) {
  const { t, lang } = useT();
  const m = (n: number) => `${num(n)} ${cur(lang)}`;
  return (
    <div className="sumrows">
      <div><span>{t("sum.items")}</span><span>{m(subtotal)}</span></div>
      {discount > 0 && <div className="sum-disc"><span>{t("sum.discount")}</span><span>−{m(discount)}</span></div>}
      {showDelivery && <div><span>{t("sum.delivery")}</span><span>{delivery ? m(delivery) : t("sum.free")}</span></div>}
      <div className="sum-total"><span>{t("sum.total")}</span><span>{m(total)}</span></div>
    </div>
  );
}

// Re-render every `ms` (used by the demo order tracker).
export function useTick(ms: number, active = true) {
  const [, set] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => set((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [ms, active]);
}
