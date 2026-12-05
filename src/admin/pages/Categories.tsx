import { useState } from "react";
import type { Category } from "../../data/catalog";
import type { IconName } from "../../components/icons";
import { deleteItem, moveItem, saveItem, uid, useDb } from "../../lib/db";
import { Empty, Icon, Modal, PageHead, Pair, Toggle, saved, toast } from "../kit";

const ICONS: IconName[] = ["wheat", "croissant", "sandwich", "cake", "cake-slice", "cookie", "donut", "dessert", "cup-soda", "coffee",
  "pizza", "ice-cream-cone", "candy", "egg-fried", "salad", "gift", "flame", "sparkles", "star", "package"];

function Editor({ start, onClose }: { start: Category; onClose: () => void }) {
  const [c, setC] = useState(start);
  const isNew = !start.id;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!c.name.uz.trim()) return toast("Nomini kiriting", true);
    const item = { ...c, id: c.id || "c-" + uid().slice(0, 6), name: { uz: c.name.uz.trim(), ru: c.name.ru.trim() || c.name.uz.trim() } };
    if (saved(await saveItem("categories", item), isNew ? "Kategoriya qoʻshildi" : "Saqlandi")) onClose();
  };
  return (
    <Modal open title={isNew ? "Yangi kategoriya" : c.name.uz} onClose={onClose}
      footer={<><span className="grow" /><button type="button" className="a-btn ghost" onClick={onClose}>Bekor qilish</button><button type="submit" form="cform" className="a-btn"><Icon name="check" size={16} />Saqlash</button></>}>
      <form id="cform" className="a-form" onSubmit={submit}>
        <Pair label="Nomi" value={c.name} onChange={(v) => setC({ ...c, name: v })} required />
        <div className="a-field"><span>Belgi</span>
          <div className="a-iconpick">
            {ICONS.map((i) => <button type="button" key={i} className={c.icon === i ? "on" : ""} onClick={() => setC({ ...c, icon: i })}><Icon name={i} size={22} stroke={1.5} /></button>)}
          </div>
        </div>
        <Toggle on={c.active !== false} onChange={(v) => setC({ ...c, active: v })} label="Mijozlarga koʻrinadi" />
      </form>
    </Modal>
  );
}

export default function Categories() {
  const db = useDb();
  const [edit, setEdit] = useState<Category | null>(null);
  const count = (id: string) => db.products.filter((p) => p.cat === id).length;

  return (
    <>
      <PageHead title="Kategoriyalar" sub="Tartib mini app'dagi tartibni belgilaydi">
        <button type="button" className="a-btn" onClick={() => setEdit({ id: "", icon: "croissant", name: { uz: "", ru: "" }, active: true })}><Icon name="plus" size={16} />Yangi kategoriya</button>
      </PageHead>
      <div className="a-card flush">
        {db.categories.length === 0 ? <Empty icon="layout-grid" title="Kategoriya yoʻq" /> : (
          <ul className="a-list">
            {db.categories.map((c, i) => {
              const n = count(c.id);
              return (
                <li key={c.id} className={c.active === false ? "off" : ""}>
                  <div className="a-order-btns">
                    <button type="button" className="a-iconbtn sm" aria-label="Yuqoriga" disabled={i === 0} onClick={() => moveItem("categories", c.id, -1)}><Icon name="chevron-up" size={15} /></button>
                    <button type="button" className="a-iconbtn sm" aria-label="Pastga" disabled={i === db.categories.length - 1} onClick={() => moveItem("categories", c.id, 1)}><Icon name="chevron-down" size={15} /></button>
                  </div>
                  <span className="a-catic"><Icon name={c.icon} size={20} stroke={1.5} /></span>
                  <div className="grow"><b>{c.name.uz}</b><small>{c.name.ru} · {n} ta mahsulot</small></div>
                  <Toggle on={c.active !== false} onChange={(v) => saveItem("categories", { ...c, active: v })} />
                  <button type="button" className="a-iconbtn" aria-label="Tahrirlash" onClick={() => setEdit(c)}><Icon name="pencil" size={16} /></button>
                  <button type="button" className="a-iconbtn danger" aria-label="Oʻchirish" disabled={n > 0} title={n > 0 ? "Avval ichidagi mahsulotlarni boshqa kategoriyaga oʻtkazing" : ""}
                    onClick={() => { if (confirm(`«${c.name.uz}» kategoriyasi oʻchirilsinmi?`)) { deleteItem("categories", c.id); toast("Oʻchirildi"); } }}><Icon name="trash-2" size={16} /></button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {edit && <Editor key={edit.id || "new"} start={edit} onClose={() => setEdit(null)} />}
    </>
  );
}
