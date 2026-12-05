// Thin wrapper over Telegram.WebApp. Every call is optional, so the app also runs in a normal browser.
/* eslint-disable @typescript-eslint/no-explicit-any */
const tg: any = (window as any).Telegram?.WebApp;
/** Signed by Telegram; the server checks it to know who is ordering. Empty in a plain browser. */
export const initData: string = tg?.initData || "";
export const inTelegram = Boolean(initData);

export function initTelegram() {
  if (!tg) return;
  try {
    tg.ready();
    tg.expand();
    tg.setHeaderColor?.("#FAF6F1");
    tg.setBackgroundColor?.("#FAF6F1");
    tg.disableVerticalSwipes?.();
  } catch { /* older clients */ }
}
export const tgUser = (): { id?: number; first_name?: string; last_name?: string; language_code?: string } | undefined => tg?.initDataUnsafe?.user;
export const haptic = (kind: "light" | "medium" | "success" | "error" = "light") => {
  try {
    if (kind === "success" || kind === "error") tg?.HapticFeedback?.notificationOccurred?.(kind);
    else tg?.HapticFeedback?.impactOccurred?.(kind);
  } catch { /* not supported */ }
};
export function setBackButton(visible: boolean, onClick: () => void) {
  const b = tg?.BackButton;
  if (!b || !inTelegram) return () => {};
  if (visible) { b.onClick(onClick); b.show(); } else b.hide();
  return () => { try { b.offClick(onClick); } catch { /* ignore */ } };
}
