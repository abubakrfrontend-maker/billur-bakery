import { useState } from "react";
import type { Product, ProductOption } from "../../data/catalog";
import { deleteItem, productImg, saveItem, uid, useDb } from "../../lib/db";
import { Empty, Field, Icon, ImageInput, Modal, NumInput, PageHead, Pair, Toggle, money, saved, toast } from "../kit";
import { downloadProducts } from "../lib/export";

const blank = (cat: string): Product => ({
  id: "", cat, name: { uz: "", ru: "" }, desc: { uz: "", ru: "" }, price: 0, rating: 5, reviews: 0,
  unit: { uz: "1 dona", ru: "1 шт" }, active: true,
});
const slug = (s: string) => s.toLowerCase().replace(/[ʻʼ'`’‘]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 24);
const BADGES: [Product["badge"] | "", string][] = [["", "Yoʻq"], ["hit", "Xit"], ["new", "Yangi"], ["sale", "Chegirma"]];

function Editor({ start, onClose }: { start: Product; onClose: () => void }) {
  const db = useDb();
  const [p, setP] = useState<Product>(start);
  const isNew = !start.id;
  const set = <K extends keyof Product>(k: K, v: Product[K]) => setP((x) => ({ ...x, [k]: v }));
  const opts = p.opts ?? [];
  const setOpt = (i: number, o: ProductOption) => set("opts", opts.map((x, n) => (n === i ? o : x)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!p.name.uz.trim()) return toast("Nomini kiriting", true);
    const price = p.opts?.length ? p.opts[0].price : p.price;
    if (price <= 0) return toast("Narxni kiriting", true);
    const id = p.id || `${slug(p.name.uz) || "mahsulot"}-${uid().slice(0, 4)}`;
    const clean: Product = {
      ...p, id, price, name: { uz: p.name.uz.trim(), ru: p.name.ru.trim() || p.name.uz.trim() },
      old: p.old && p.old > price ? p.old : undefined, badge: p.badge || undefined, opts: p.opts?.length ? p.opts : undefined,
    };
    if (saved(await saveItem("products", clean), isNew ? "Mahsulot qoʻshildi" : "Saqlandi")) onClose();
  };

  return (
    <Modal open wide title={isNew ? "Yangi mahsulot" : p.name.uz} onClose={onClose}
      footer={<><span className="grow" /><button type="button" className="a-btn ghost" onClick={onClose}>Bekor qilish</button><button type="submit" form="pform" className="a-btn"><Icon name="check" size={16} />Saqlash</button></>}>
      <form id="pform" className="a-form" onSubmit={submit}>
        <div className="a-form-cols">
          <ImageInput value={p.img || (p.id ? productImg(p.id) : "")} onChange={(v) => set("img", v)} hint="Gorizontal surat, 4:3. Avtomatik kichraytiriladi." />
          <div className="a-form">
            <Pair label="Nomi" value={p.name} onChange={(v) => set("name", v)} required />
            <div className="a-row">
              <Field label="Kategoriya">
                <select value={p.cat} onChange={(e) => set("cat", e.target.value)}>{db.categories.map((c) => <option key={c.id} value={c.id}>{c.name.uz}</option>)}</select>
              </Field>
              <Field label="Nishon">
                <select value={p.badge ?? ""} onChange={(e) => set("badge", (e.target.value || undefined) as Product["badge"])}>{BADGES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              </Field>
            </div>
          </div>
        </div>
        <Pair label="Qisqa tavsif (nom ostida)" value={p.desc} onChange={(v) => set("desc", v)} area />
        <Pair label="Batafsil tavsif (ixtiyoriy)" value={p.long ?? { uz: "", ru: "" }} onChange={(v) => set("long", v.uz.trim() || v.ru.trim() ? v : undefined)} area />
        <div className="a-row">
          <Field label="Ogʻirligi" hint="Masalan: 150 g"><input value={p.weight ?? ""} onChange={(e) => set("weight", e.target.value || undefined)} maxLength={20} /></Field>
          <Field label="Kaloriya, kkal"><NumInput value={p.kcal ?? 0} step={10} onChange={(v) => set("kcal", v || undefined)} /></Field>
          <Field label="Saqlash muddati, kun"><NumInput value={p.shelf ?? 0} step={1} onChange={(v) => set("shelf", v || undefined)} /></Field>
        </div>

        {opts.length === 0 ? (
          <div className="a-row">
            <Field label="Narx, soʻm"><NumInput value={p.price} onChange={(v) => set("price", v)} /></Field>
            <Field label="Eski narx" hint="Chegirma boʻlsa, ustidan chizib koʻrsatiladi"><NumInput value={p.old ?? 0} onChange={(v) => set("old", v || undefined)} /></Field>
            <Field label="Hajmi · oʻzbekcha"><input value={p.unit.uz} onChange={(e) => set("unit", { ...p.unit, uz: e.target.value })} /></Field>
            <Field label="Hajmi · ruscha"><input value={p.unit.ru} onChange={(e) => set("unit", { ...p.unit, ru: e.target.value })} /></Field>
          </div>
        ) : (
          <div className="a-opts">
            <b>Turlari (masalan: boʻlak, butun tort)</b>
            {opts.map((o, i) => (
              <div className="a-row end" key={o.id}>
                <Field label="Nomi · oʻzbekcha"><input value={o.name.uz} onChange={(e) => setOpt(i, { ...o, name: { ...o.name, uz: e.target.value } })} /></Field>
                <Field label="Nomi · ruscha"><input value={o.name.ru} onChange={(e) => setOpt(i, { ...o, name: { ...o.name, ru: e.target.value } })} /></Field>
                <Field label="Narx, soʻm"><NumInput value={o.price} onChange={(v) => setOpt(i, { ...o, price: v })} /></Field>
                <button type="button" className="a-iconbtn danger" aria-label="Oʻchirish" onClick={() => set("opts", opts.filter((_, n) => n !== i))}><Icon name="trash-2" size={16} /></button>
              </div>
            ))}
          </div>
        )}
        <button type="button" className="a-link" onClick={() => set("opts", [...opts, { id: uid().slice(0, 5), name: { uz: "", ru: "" }, price: opts.length ? 0 : p.price }])}>
          <Icon name="plus" size={15} />Tur qoʻshish
        </button>

        <div className="a-row a-checks">
          <Toggle on={p.active !== false} onChange={(v) => set("active", v)} label="Sotuvda (mijozlarga koʻrinadi)" />
          <Toggle on={Boolean(p.popular)} onChange={(v) => set("popular", v)} label="Bosh sahifadagi «Ommabop»da" />
        </div>
      </form>
    </Modal>
  );
}

export default function Products() {
  const db = useDb();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [edit, setEdit] = useState<Product | null>(null);
  const needle = q.trim().toLowerCase();
  const list = db.products.filter((p) => (!cat || p.cat === cat) && (!needle || (p.name.uz + " " + p.name.ru).toLowerCase().includes(needle)));
  const catName = (id: string) => db.categories.find((c) => c.id === id)?.name.uz ?? "—";

  return (
    <>
      <PageHead title="Mahsulotlar" sub={`${db.products.length} ta mahsulot, ${db.products.filter((p) => p.active !== false).length} tasi sotuvda`}>
        <label className="a-search"><Icon name="search" size={16} /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Mahsulot qidirish" /></label>
        <select className="a-select" value={cat} onChange={(e) => setCat(e.target.value)}>
          <option value="">Barcha kategoriyalar</option>{db.categories.map((c) => <option key={c.id} value={c.id}>{c.name.uz}</option>)}
        </select>
        <button type="button" className="a-btn ghost" onClick={() => { downloadProducts(db); toast("Mahsulotlar yuklab olindi"); }}><Icon name="download" size={16} />Excel</button>
        <button type="button" className="a-btn" disabled={!db.categories.length} onClick={() => setEdit(blank(cat || db.categories[0].id))}><Icon name="plus" size={16} />Yangi mahsulot</button>
      </PageHead>

      <div className="a-card flush">
        {list.length === 0 ? <Empty icon="package" title="Mahsulot topilmadi" /> : (
          <div className="a-table-wrap"><table className="a-table cards a-t-products">
            <thead><tr><th>Mahsulot</th><th>Kategoriya</th><th className="r">Narx</th><th>Nishon</th><th>Sotuvda</th><th /></tr></thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id} className={"click" + (p.active === false ? " off" : "")} onClick={() => setEdit(p)}>
                  <td className="c-main"><div className="a-prod"><img src={productImg(p.id, true)} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
                    <span><b>{p.name.uz}{p.popular && <Icon name="star" size={13} fill stroke={0} className="gold" />}</b><small>{p.name.ru}</small></span></div></td>
                  <td className="c-cat">{catName(p.cat)}{p.badge && <span className={"only-m a-pill a-b-" + p.badge}>{BADGES.find((b) => b[0] === p.badge)![1]}</span>}</td>
                  <td className="r c-price"><b>{money(p.opts ? p.opts[0].price : p.price)}</b>{p.old && <small><s>{money(p.old)}</s></small>}{p.opts && <small>{p.opts.length} ta tur</small>}</td>
                  <td className="c-badge">{p.badge ? <span className={"a-pill a-b-" + p.badge}>{BADGES.find((b) => b[0] === p.badge)![1]}</span> : <span className="muted">—</span>}</td>
                  <td className="c-toggle"><Toggle on={p.active !== false} onChange={(v) => saveItem("products", { ...p, active: v })} /></td>
                  <td className="r nowrap c-act">
                    <button type="button" className="a-iconbtn" aria-label="Tahrirlash" onClick={(e) => { e.stopPropagation(); setEdit(p); }}><Icon name="pencil" size={16} /></button>
                    <button type="button" className="a-iconbtn danger" aria-label="Oʻchirish"
                      onClick={(e) => { e.stopPropagation(); if (confirm(`«${p.name.uz}» oʻchirilsinmi? Eski buyurtmalarda nomi koʻrinmay qoladi, shuning uchun odatda sotuvdan olib qoʻyish yetarli.`)) { deleteItem("products", p.id); toast("Oʻchirildi"); } }}>
                      <Icon name="trash-2" size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </div>
      {edit && <Editor key={edit.id || "new"} start={edit} onClose={() => setEdit(null)} />}
    </>
  );
}
