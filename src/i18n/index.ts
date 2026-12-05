import { useStore, type Lang } from "../lib/store";
import type { L } from "../data/catalog";
import { uz } from "./uz";
import { ru } from "./ru";

export type Key = keyof typeof uz;
const dict: Record<Lang, Record<Key, string>> = { uz, ru };

export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>) {
  let s: string = dict[lang][key] ?? uz[key];
  if (vars) for (const k in vars) s = s.replace(`{${k}}`, String(vars[k]));
  return s;
}

export function useT() {
  const { lang } = useStore();
  return {
    lang,
    t: (key: Key, vars?: Record<string, string | number>) => translate(lang, key, vars),
    l: (o: L) => o[lang],
  };
}
