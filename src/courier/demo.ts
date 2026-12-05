// Dev only (like the MUSA shop's src/courier/demo.ts): sample courier data for screenshots without a server.
// Used when the app runs with "?local&courier" on the Vite dev server.
import type { CourierOrder, Overview } from "./api";

const now = Date.now();
const line = (id: string, uz: string, ru: string, qty: number, price: number) => ({ id, qty, price, name: { uz, ru }, optName: null });
const order = (no: number, status: CourierOrder["status"], place: string, lat: number, lng: number, extra: Partial<CourierOrder> = {}): CourierOrder => ({
  id: "d" + no, no, at: now - (1030 - no) * 60000, status, mode: "delivery", place, lat, lng, name: "Aziza Karimova", phone: "+998 90 123 45 67",
  recipient: null, comment: "", time: "asap", pay: "cash", total: 86000,
  lines: [line("somsa", "Goʻshtli somsa", "Самса с мясом", 3, 10000), line("medovik", "Medovik", "Медовик", 1, 22000), line("kapuchino", "Kapuchino", "Капучино", 2, 18000)],
  assignedToMe: false, takenAt: null, arrivedAt: null, deliveredAt: null, cashStatus: null, problems: [], ...extra,
});
let state: Overview = {
  profile: { id: "1", name: "Jasur Toʻxtayev", phone: "+998 91 234 56 78", onShift: true, locationAt: now },
  available: [
    order(1027, "cooking", "Amir Temur koʻchasi, 15, 24-xonadon, 3-podyezd", 41.3111, 69.2797, { assignedToMe: true, recipient: { name: "Dilnoza", phone: "+998 97 700 44 55" } }),
    order(1028, "cooking", "Chilonzor 9-kvartal, 12-uy", 41.2856, 69.2034, { pay: "card", total: 54000, comment: "Domofon ishlamaydi" }),
  ],
  active: [order(1025, "way", "Yunusobod 4-kvartal, 7-uy, 15-xonadon", 41.3647, 69.2848, { assignedToMe: true, takenAt: now - 900000 })],
  done: [order(1021, "done", "Mirobod koʻchasi, 3", 41.2995, 69.2797, { assignedToMe: true, deliveredAt: now - 3600000, cashStatus: "held" })],
  recent: [],
  stats: { today: { count: 4, cash: 212000, card: 96000 }, week: { count: 31, cash: 1640000, card: 820000 }, month: { count: 118, cash: 6120000, card: 3240000 }, total: 402 },
  cash: { held: { count: 2, amount: 172000 }, pending: { count: 0, amount: 0 } },
  serverTime: now,
};
state.recent = state.done;

export async function demoCourierApi<T>(action: string, extra: Record<string, unknown>): Promise<T> {
  await new Promise((r) => setTimeout(r, 200));
  const id = extra.id as string;
  if (action === "shift") state = { ...state, profile: { ...state.profile, onShift: extra.on === true } };
  if (action === "take") {
    const o = state.available.find((x) => x.id === id)!;
    state = { ...state, available: state.available.filter((x) => x.id !== id), active: [...state.active, { ...o, status: "way", assignedToMe: true, takenAt: Date.now() }] };
    return { outcome: "claimed" } as T;
  }
  if (action === "arrived") { state = { ...state, active: state.active.map((x) => (x.id === id ? { ...x, arrivedAt: Date.now() } : x)) }; return { outcome: "done" } as T; }
  if (action === "deliver") {
    const o = state.active.find((x) => x.id === id)!;
    state = { ...state, active: state.active.filter((x) => x.id !== id), done: [{ ...o, status: "done", deliveredAt: Date.now() }, ...state.done] };
    return { outcome: "done" } as T;
  }
  if (action === "problem") return { ok: true, customerNotified: extra.code === "no_answer" } as T;
  if (action === "cash") { state = { ...state, cash: { held: { count: 0, amount: 0 }, pending: state.cash.held } }; return state.cash.pending as T; }
  return structuredClone(state) as T;
}
