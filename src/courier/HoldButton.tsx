// Press-and-hold confirmation (from the MUSA shop's src/courier/HoldButton.tsx): "Delivered" must not
// fire by accident. The button fills left to right while held; letting go early rolls it back.
// A timer (not requestAnimationFrame) drives it, because some WebViews slow frames down in power saving.
import { useEffect, useRef, useState } from "react";
import { haptic } from "../lib/telegram";
import { Icon } from "../components/ui";

export default function HoldButton({ label, holdingLabel, duration = 2000, busy = false, onComplete }:
  { label: string; holdingLabel: (secondsLeft: number) => string; duration?: number; busy?: boolean; onComplete: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  const timer = useRef(0);
  const startedAt = useRef(0);
  const done = useRef(false);
  const [holding, setHolding] = useState(false);
  const [left, setLeft] = useState(Math.ceil(duration / 1000));
  const paint = (v: number) => ref.current?.style.setProperty("--p", String(v));
  const stop = () => window.clearInterval(timer.current);

  const tick = () => {
    const p = Math.min(1, (performance.now() - startedAt.current) / duration);
    paint(p);
    const s = Math.ceil((duration - (performance.now() - startedAt.current)) / 1000);
    setLeft((x) => (s > 0 && s !== x ? (haptic("light"), s) : x));
    if (p >= 1) { stop(); done.current = true; setHolding(false); haptic("success"); onComplete(); }
  };
  const start = () => {
    if (busy || done.current) return;
    stop();
    ref.current?.classList.remove("releasing");
    startedAt.current = performance.now();
    setLeft(Math.ceil(duration / 1000));
    setHolding(true);
    haptic("medium");
    timer.current = window.setInterval(tick, 16);
  };
  const release = () => {
    if (done.current || !holding) return;
    stop();
    setHolding(false);
    ref.current?.classList.add("releasing");
    paint(0);
  };
  // The server refused after a completed hold: allow another try.
  useEffect(() => { if (!busy && done.current) { done.current = false; paint(0); } }, [busy]);
  useEffect(() => stop, []);

  const content = <><Icon name={busy ? "refresh-cw" : "package"} size={19} stroke={2} className={busy ? "spin" : ""} /><span>{busy || !holding ? label : holdingLabel(left)}</span></>;
  return (
    <button ref={ref} type="button" className={"hold" + (holding ? " holding" : "")} aria-busy={busy}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); start(); }}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
      onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); start(); } }}
      onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") release(); }}
      onContextMenu={(e) => e.preventDefault()}>
      <span className="hold-base">{content}</span>
      <span className="hold-fill" aria-hidden="true">{content}</span>
    </button>
  );
}
