// Home banners (hero carousel) and promo codes.
import { useState } from "react";
import type { Promo, Slide } from "../../data/catalog";
import { deleteItem, imgUrl, moveItem, saveItem, uid, useDb } from "../../lib/db";
import { Empty, Field, Icon, ImageInput, Modal, NumInput, PageHead, Pair, Toggle, money, saved, toast } from "../kit";

const L0 = { uz: "", ru: "" };

// ---- banners ----------------------------------------------------------------
function SlideEditor({ start, onClose }: { start: Slide; onClose: () => void }) {
  const db = useDb();
  const [s, setS] = useState(start);
  const isNew = !start.id;
  const set = <K extends keyof Slide>(k: K, v: Slide[K]) => setS((x) => ({ ...x, [k]: v }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!s.title.uz.trim()) return toast("Sarlavhani kiriting", true);
    if (saved(await saveItem("slides", { ...s, id: s.id || "s-" + uid().slice(0, 6) }), isNew ? "Banner qoʻshildi" : "Saqlandi")) onClose();
  };
  return (
    <Modal open wide title={isNew ? "Yangi banner" : s.title.uz} onClose={onClose}
      footer={<><span className="grow" /><button type="button" className="a-btn ghost" onClick={onClose}>Bekor qilish</button><button type="submit" form="sform" className="a-btn"><Icon name="check" size={16} />Saqlash</button></>}>
      <form id="sform" className="a-form" onSubmit={submit}>
        <ImageInput wide value={s.img ? imgUrl(s.img) : ""} onChange={(v) => set("img", v)} hint="Toʻq fonli gorizontal surat, 1104 × 636. Mahsulot oʻng yarmida tursin: chap tomonga matn tushadi." />
        <Pair label="Kichik yozuv (tepada, kursiv)" value={s.accent} onChange={(v) => set("accent", v)} />
        <Pair label="Sarlavha (qisqa, 1 qator)" value={s.title} onChange={(v) => set("title", v)} required />
        <Pair label="Matn (3 qatorgacha)" value={s.text} onChange={(v) => set("text", v)} area />
        <Pair label="Tugma yozuvi" value={s.cta} onChange={(v) => set("cta", v)} />
        <div className="a-row">
          <Field label="Bosilganda ochiladi">
            <select value={s.to} onChange={(e) => set("to", e.target.value)}>
              <option value="/catalog">Menyu (hammasi)</option>
              {db.categories.map((c) => <option key={c.id} value={"/catalog/" + c.id}>Kategoriya: {c.name.uz}</option>)}
              <option value="/promos">Aksiyalar</option>
            </select>
          </Field>
          <div className="a-field"><span>Holati</span><Toggle on={s.active !== false} onChange={(v) => set("active", v)} label="Koʻrsatiladi" /></div>
        </div>
      </form>
    </Modal>
  );
}

export function Banners() {
  const db = useDb();
  const [edit, setEdit] = useState<Slide | null>(null);
  return (
    <>
      <PageHead title="Bannerlar" sub="Bosh sahifadagi aylanuvchi katta bannerlar">
        <button type="button" className="a-btn" onClick={() => setEdit({ id: "", img: "", accent: L0, title: L0, text: L0, cta: { uz: "Buyurtma berish", ru: "Заказать" }, to: "/catalog", active: true })}>
          <Icon name="plus" size={16} />Yangi banner</button>
      </PageHead>
      {db.slides.length === 0 ? <div className="a-card"><Empty icon="image" title="Banner yoʻq" /></div> : (
        <div className="a-banners">
          {db.slides.map((s, i) => (
            <article key={s.id} className={"a-card flush a-banner" + (s.active === false ? " off" : "")}>
              <div className="a-banner-img" style={s.img ? { backgroundImage: `url("${imgUrl(s.img)}")` } : undefined} onClick={() => setEdit(s)}>
                <div><em>{s.accent.uz}</em><b>{s.title.uz}</b><span>{s.text.uz}</span></div>
              </div>
              <footer>
                <button type="button" className="a-iconbtn sm" aria-label="Oldinga" disabled={i === 0} onClick={() => moveItem("slides", s.id, -1)}><Icon name="arrow-left" size={15} /></button>
                <button type="button" className="a-iconbtn sm" aria-label="Orqaga" disabled={i === db.slides.length - 1} onClick={() => moveItem("slides", s.id, 1)}><Icon name="arrow-right" size={15} /></button>
                <span className="grow" />
                <Toggle on={s.active !== false} onChange={(v) => saveItem("slides", { ...s, active: v })} />
                <button type="button" className="a-iconbtn" aria-label="Tahrirlash" onClick={() => setEdit(s)}><Icon name="pencil" size={16} /></button>
                <button type="button" className="a-iconbtn danger" aria-label="Oʻchirish" onClick={() => { if (confirm(`«${s.title.uz}» banneri oʻchirilsinmi?`)) { deleteItem("slides", s.id); toast("Oʻchirildi"); } }}><Icon name="trash-2" size={16} /></button>
              </footer>
            </article>
          ))}
        </div>
      )}
      {edit && <SlideEditor key={edit.id || "new"} start={edit} onClose={() => setEdit(null)} />}
    </>
  );
}

// ---- promo codes ------------------------------------------------------------
function PromoEditor({ start, onClose }: { start: Promo; onClose: () => void }) {
  const db = useDb();
  const [p, setP] = useState(start);
  const isNew = !start.id;
  const set = <K extends keyof Promo>(k: K, v: Promo[K]) => setP((x) => ({ ...x, [k]: v }));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = p.code.trim().toUpperCase();
    if (!/^[A-Z0-9]{3,16}$/.test(code)) return toast("Promokod 3–16 ta lotin harfi yoki raqamdan iborat boʻlsin", true);
    if (db.promos.some((x) => x.code === code && x.id !== p.id)) return toast("Bunday promokod allaqachon bor", true);
    if (p.kind === "percent" && (p.value < 1 || p.value > 90)) return toast("Chegirma 1 dan 90 foizgacha boʻlsin", true);
    if (!p.title.uz.trim()) return toast("Sarlavhani kiriting", true);
    if (saved(await saveItem("promos", { ...p, code, id: p.id || "p-" + uid().slice(0, 6), value: p.kind === "percent" ? p.value : 0 }), isNew ? "Promokod qoʻshildi" : "Saqlandi")) onClose();
  };
  return (
    <Modal open wide title={isNew ? "Yangi promokod" : p.code} onClose={onClose}
      footer={<><span className="grow" /><button type="button" className="a-btn ghost" onClick={onClose}>Bekor qilish</button><button type="submit" form="prform" className="a-btn"><Icon name="check" size={16} />Saqlash</button></>}>
      <form id="prform" className="a-form" onSubmit={submit}>
        <div className="a-row">
          <Field label="Promokod"><input value={p.code} maxLength={16} style={{ textTransform: "uppercase", letterSpacing: ".06em", fontWeight: 800 }} onChange={(e) => set("code", e.target.value.toUpperCase())} /></Field>
          <Field label="Turi">
            <select value={p.kind} onChange={(e) => set("kind", e.target.value as Promo["kind"])}><option value="percent">Foizli chegirma</option><option value="delivery">Bepul yetkazish</option></select>
          </Field>
          {p.kind === "percent" && <Field label="Chegirma, %"><NumInput value={p.value} step={1} onChange={(v) => set("value", v)} /></Field>}
          <Field label="Eng kam summa, soʻm"><NumInput value={p.minTotal} onChange={(v) => set("minTotal", v)} /></Field>
        </div>
        <div className="a-row a-checks">
          <Toggle on={p.active !== false} onChange={(v) => set("active", v)} label="Faol" />
          <Toggle on={Boolean(p.firstOrderOnly)} onChange={(v) => set("firstOrderOnly", v)} label="Faqat birinchi buyurtmaga" />
          <Toggle on={Boolean(p.weekendOnly)} onChange={(v) => set("weekendOnly", v)} label="Faqat shanba va yakshanba" />
        </div>
        <Pair label="Yorliq (kichik yozuv)" value={p.tag} onChange={(v) => set("tag", v)} />
        <Pair label="Sarlavha" value={p.title} onChange={(v) => set("title", v)} required />
        <Pair label="Qisqa matn (bannerda)" value={p.text} onChange={(v) => set("text", v)} />
        <Pair label="Toʻliq shart (Aksiyalar sahifasida)" value={p.long} onChange={(v) => set("long", v)} area />
        <ImageInput wide value={p.img ? imgUrl(p.img) : ""} onChange={(v) => set("img", v)} hint="Och bej fonli surat (#EAD6C3), 640 × 285. Banner oʻng tomonida koʻrinadi." />
      </form>
    </Modal>
  );
}

export function Promos() {
  const db = useDb();
  const [edit, setEdit] = useState<Promo | null>(null);
  const used = (code: string) => db.orders.filter((o) => o.promo === code && o.status !== "cancelled").length;
  return (
    <>
      <PageHead title="Promokodlar" sub="Birinchi faol promokod bosh sahifadagi aksiya bannerida koʻrinadi">
        <button type="button" className="a-btn" onClick={() => setEdit({ id: "", img: "", code: "", kind: "percent", value: 10, minTotal: 0, tag: L0, title: L0, text: L0, long: L0, active: true })}>
          <Icon name="plus" size={16} />Yangi promokod</button>
      </PageHead>
      <div className="a-card flush">
        {db.promos.length === 0 ? <Empty icon="ticket-percent" title="Promokod yoʻq" /> : (
          <div className="a-table-wrap"><table className="a-table cards a-t-promos">
            <thead><tr><th>Promokod</th><th>Chegirma</th><th>Shartlar</th><th className="r">Ishlatilgan</th><th>Faol</th><th /></tr></thead>
            <tbody>
              {db.promos.map((p, i) => (
                <tr key={p.id} className={"click" + (p.active === false ? " off" : "")} onClick={() => setEdit(p)}>
                  <td className="c-main"><b className="a-code">{p.code}</b><small>{p.title.uz}</small></td>
                  <td className="c-disc">{p.kind === "percent" ? `${p.value}%` : "Bepul yetkazish"}</td>
                  <td className="c-cond">{[p.minTotal ? `${money(p.minTotal)} dan` : "", p.firstOrderOnly ? "birinchi buyurtma" : "", p.weekendOnly ? "dam olish kunlari" : ""].filter(Boolean).join(", ") || <span className="muted">shartsiz</span>}</td>
                  <td className="r c-used">{used(p.code)} marta</td>
                  <td className="c-toggle"><Toggle on={p.active !== false} onChange={(v) => saveItem("promos", { ...p, active: v })} /></td>
                  <td className="r nowrap c-act">
                    <button type="button" className="a-iconbtn sm" aria-label="Yuqoriga" disabled={i === 0} onClick={(e) => { e.stopPropagation(); moveItem("promos", p.id, -1); }}><Icon name="chevron-up" size={15} /></button>
                    <button type="button" className="a-iconbtn" aria-label="Tahrirlash" onClick={(e) => { e.stopPropagation(); setEdit(p); }}><Icon name="pencil" size={16} /></button>
                    <button type="button" className="a-iconbtn danger" aria-label="Oʻchirish" onClick={(e) => { e.stopPropagation(); if (confirm(`${p.code} promokodi oʻchirilsinmi?`)) { deleteItem("promos", p.id); toast("Oʻchirildi"); } }}><Icon name="trash-2" size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
      {edit && <PromoEditor key={edit.id || "new"} start={edit} onClose={() => setEdit(null)} />}
    </>
  );
}
