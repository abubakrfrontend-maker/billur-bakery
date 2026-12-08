import { useState } from "react";
import type { Branch } from "../../data/catalog";
import { REMOTE, deleteItem, resetDb, saveItem, setDb, uid, useDb } from "../../lib/db";
import { Field, Icon, Modal, NumInput, PageHead, Pair, Toggle, saved, toast } from "../kit";

function BranchEditor({ start, onClose }: { start: Branch; onClose: () => void }) {
  const [b, setB] = useState(start);
  const [pt, setPt] = useState(start.lat !== undefined ? `${start.lat}, ${start.lng}` : "");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!b.name.uz.trim() || !b.addr.uz.trim()) return toast("Nomi va manzilini kiriting", true);
    if (saved(await saveItem("branches", { ...b, id: b.id || "b-" + uid().slice(0, 6) }))) onClose();
  };
  return (
    <Modal open title={start.id ? b.name.uz : "Yangi filial"} onClose={onClose}
      footer={<><span className="grow" /><button type="button" className="a-btn ghost" onClick={onClose}>Bekor qilish</button><button type="submit" form="bform" className="a-btn"><Icon name="check" size={16} />Saqlash</button></>}>
      <form id="bform" className="a-form" onSubmit={submit}>
        <Pair label="Nomi" value={b.name} onChange={(v) => setB({ ...b, name: v })} required />
        <Pair label="Manzil" value={b.addr} onChange={(v) => setB({ ...b, addr: v })} required />
        <Field label="Ish vaqti"><input value={b.hours} onChange={(e) => setB({ ...b, hours: e.target.value })} placeholder="07:00 – 22:00" /></Field>
        <Field label="Xaritadagi joyi (ixtiyoriy)" hint="Google yoki Yandex xaritadan nusxalang, masalan: 41.311081, 69.240562. Checkout xaritasida yoʻl va masofa shu nuqtadan chiziladi.">
          <input value={pt} placeholder="41.311081, 69.240562"
            onChange={(e) => {
              setPt(e.target.value);
              const m = /(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)/.exec(e.target.value);
              setB(m ? { ...b, lat: Number(m[1]), lng: Number(m[2]) } : { ...b, lat: undefined, lng: undefined });
            }} />
        </Field>
      </form>
    </Modal>
  );
}

export default function Settings() {
  const db = useDb();
  const [s, setS] = useState(db.settings);
  const [branch, setBranch] = useState<Branch | null>(null);
  const dirty = JSON.stringify(s) !== JSON.stringify(db.settings);
  const set = <K extends keyof typeof s>(k: K, v: (typeof s)[K]) => setS((x) => ({ ...x, [k]: v }));

  return (
    <>
      <PageHead title="Sozlamalar" sub="Doʻkon, yetkazish va filiallar">
        <button type="button" className="a-btn" disabled={!dirty} onClick={() => saved(setDb({ settings: s }))}><Icon name="check" size={16} />Saqlash</button>
      </PageHead>

      <section className="a-card">
        <div className="a-card-head"><h2>Buyurtma qabul qilish</h2>
          <Toggle on={s.open} onChange={(v) => { set("open", v); setDb({ settings: { ...db.settings, open: v } }); toast(v ? "Buyurtma qabul qilish yoqildi" : "Buyurtma qabul qilish toʻxtatildi"); }} label={s.open ? "Yoqilgan" : "Toʻxtatilgan"} />
        </div>
        <p className="muted">Toʻxtatilganda mijozlar menyuni koʻra oladi, lekin buyurtma bera olmaydi. Masalan, tunda yoki mahsulot tugaganda.</p>
      </section>

      <section className="a-card">
        <h2>Doʻkon</h2>
        <div className="a-form">
          <div className="a-row">
            <Field label="Nomi"><input value={s.name} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="Aloqa telefoni"><input value={s.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
            <Field label="Ish vaqti"><input value={s.workHours} onChange={(e) => set("workHours", e.target.value)} /></Field>
          </div>
        </div>
      </section>

      <section className="a-card">
        <h2>Yetkazish</h2>
        <div className="a-form">
          <div className="a-row">
            <Field label="Yetkazish narxi, soʻm"><NumInput value={s.deliveryFee} onChange={(v) => set("deliveryFee", v)} /></Field>
            <Field label="Bepul yetkazish, soʻmdan" hint="Shu summadan boshlab yetkazish bepul"><NumInput value={s.freeDeliveryFrom} onChange={(v) => set("freeDeliveryFrom", v)} /></Field>
            <Field label="Eng kam buyurtma, soʻm"><NumInput value={s.minOrder} onChange={(v) => set("minOrder", v)} /></Field>
            <Field label="Yetkazish vaqti, daqiqa"><NumInput value={s.deliveryMinutes} step={5} min={5} onChange={(v) => set("deliveryMinutes", v)} /></Field>
          </div>
        </div>
      </section>

      <section className="a-card">
        <h2>Sodiqlik kartasi</h2>
        <p className="muted">Mijoz profilida shtamplar: har yetkazilgan buyurtma bitta shtamp. Har N-buyurtmada sovgʻa beriladi, buyurtma kelganda bot xodimlarga eslatadi. 0 yozilsa, karta oʻchadi.</p>
        <div className="a-form">
          <div className="a-row">
            <Field label="Har nechanchi buyurtmada sovgʻa"><NumInput value={s.loyaltyEvery ?? 0} step={1} onChange={(v) => set("loyaltyEvery", v)} /></Field>
            <Field label="Sovgʻa · oʻzbekcha"><input value={s.loyaltyGift?.uz ?? ""} placeholder="tort boʻlagi" onChange={(e) => set("loyaltyGift", { uz: e.target.value, ru: s.loyaltyGift?.ru ?? "" })} /></Field>
            <Field label="Sovgʻa · ruscha"><input value={s.loyaltyGift?.ru ?? ""} placeholder="кусок торта" onChange={(e) => set("loyaltyGift", { uz: s.loyaltyGift?.uz ?? "", ru: e.target.value })} /></Field>
          </div>
        </div>
      </section>

      <section className="a-card flush">
        <div className="a-card-head pad"><h2>Filiallar (olib ketish joylari)</h2>
          <button type="button" className="a-btn ghost sm" onClick={() => setBranch({ id: "", name: { uz: "", ru: "" }, addr: { uz: "", ru: "" }, hours: s.workHours })}><Icon name="plus" size={15} />Filial qoʻshish</button></div>
        <ul className="a-list">
          {db.branches.map((b) => (
            <li key={b.id}>
              <span className="a-catic"><Icon name="store" size={19} stroke={1.5} /></span>
              <div className="grow"><b>{b.name.uz}</b><small>{b.addr.uz} · {b.hours}</small></div>
              <button type="button" className="a-iconbtn" aria-label="Tahrirlash" onClick={() => setBranch(b)}><Icon name="pencil" size={16} /></button>
              <button type="button" className="a-iconbtn danger" aria-label="Oʻchirish" disabled={db.branches.length < 2} title={db.branches.length < 2 ? "Kamida bitta filial qolishi kerak" : ""}
                onClick={() => { if (confirm(`«${b.name.uz}» oʻchirilsinmi?`)) { deleteItem("branches", b.id); toast("Oʻchirildi"); } }}><Icon name="trash-2" size={16} /></button>
            </li>
          ))}
        </ul>
      </section>

      <section className="a-card a-danger">
        <h2>Namuna maʼlumotlar</h2>
        {REMOTE ? (
          <>
            <p className="muted">Baza boʻsh boʻlsa yoki namunaga qaytmoqchi boʻlsangiz: tugma namuna katalog, bannerlar, promokodlar, filiallar va sozlamalarni bazaga yozadi. Hozirgi katalog oʻrniga yoziladi; buyurtmalar va mijozlarga tegmaydi.</p>
            <button type="button" className="a-btn danger ghost" onClick={() => { if (confirm("Hozirgi katalog namuna bilan almashtiriladi. Davom etasizmi?")) resetDb().then(() => toast("Namuna katalog yozildi"), () => toast("Yozilmadi", true)); }}>
              <Icon name="refresh-cw" size={16} />Namuna katalogni yozish</button>
          </>
        ) : (
          <>
            <p className="muted">Hozir hamma narsa shu brauzer xotirasida saqlanadi (backend ulanmagan). Tugma katalog, bannerlar va sozlamalarni boshlangʻich namunaga qaytaradi, buyurtmalar va mijozlar roʻyxatini tozalaydi.</p>
            <button type="button" className="a-btn danger ghost" onClick={() => { if (confirm("Hamma maʼlumot boshlangʻich holatga qaytadi. Davom etasizmi?")) void resetDb().then(() => location.reload()); }}>
              <Icon name="refresh-cw" size={16} />Boshlangʻich holatga qaytarish</button>
          </>
        )}
      </section>

      {branch && <BranchEditor key={branch.id || "new"} start={branch} onClose={() => setBranch(null)} />}
    </>
  );
}
