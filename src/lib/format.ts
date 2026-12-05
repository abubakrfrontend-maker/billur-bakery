import type { Lang } from "./store";

const NBSP = "\u00A0";
export const num = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
export const cur = (lang: Lang) => (lang === "ru" ? "сум" : "soʻm");
export const money = (n: number, lang: Lang) => `${num(n)}${NBSP}${cur(lang)}`;

export function compact(n: number) {
  return n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "K+" : n + "+";
}

export function dateTime(ts: number, lang: Lang) {
  const d = new Date(ts);
  const p = (x: number) => String(x).padStart(2, "0");
  const mUz = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
  const mRu = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"];
  const day = lang === "ru" ? `${d.getDate()} ${mRu[d.getMonth()]}` : `${d.getDate()}-${mUz[d.getMonth()]}`;
  return `${day}, ${p(d.getHours())}:${p(d.getMinutes())}`;
}

// "+998 90 123 45 67" while typing; keeps only digits, always starts with 998.
export function formatPhone(raw: string) {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("998")) d = d.slice(3);
  d = d.slice(0, 9);
  const parts = [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean);
  return "+998" + (parts.length ? " " + parts.join(" ") : "");
}
export const phoneValid = (v: string) => v.replace(/\D/g, "").length === 12;
