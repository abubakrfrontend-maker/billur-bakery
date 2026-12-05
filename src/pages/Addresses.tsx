import { useEffect, useState } from "react";
import { deleteAddress, saveAddress, useStore, type Address } from "../lib/store";
import { useT } from "../i18n";
import { Empty, Icon, PageHead, Sheet } from "../components/ui";

export const addrText = (a: Address) => [a.street, a.flat].filter(Boolean).join(", ");

export function AddressSheet({ open, onClose, edit, onSaved }:
  { open: boolean; onClose: () => void; edit?: Address | null; onSaved?: () => void }) {
  const { t } = useT();
  const [f, setF] = useState({ title: "", street: "", flat: "", note: "" });
  const [bad, setBad] = useState(false);
  useEffect(() => {
    if (open) { setF(edit ? { title: edit.title, street: edit.street, flat: edit.flat, note: edit.note } : { title: "", street: "", flat: "", note: "" }); setBad(false); }
  }, [open, edit]);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (f.street.trim().length < 3) { setBad(true); return; }
    saveAddress({ ...f, street: f.street.trim(), title: f.title.trim(), id: edit?.id });
    onSaved?.();
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={t(edit ? "addr.edit" : "addr.add")}>
      <form className="form" onSubmit={submit}>
        <label className={"field" + (bad ? " bad" : "")}><span>{t("addr.street")}</span>
          <input value={f.street} onChange={(e) => { set("street")(e); setBad(false); }} placeholder={t("addr.streetPh")} autoFocus /></label>
        <div className="field-2">
          <label className="field"><span>{t("addr.flat")}</span><input value={f.flat} onChange={set("flat")} /></label>
          <label className="field"><span>{t("addr.name")}</span><input value={f.title} onChange={set("title")} placeholder={t("addr.namePh")} /></label>
        </div>
        <label className="field"><span>{t("addr.note")}</span><input value={f.note} onChange={set("note")} /></label>
        <button type="submit" className="btn btn-wide">{t("save")}</button>
      </form>
    </Sheet>
  );
}

export default function Addresses() {
  const { t } = useT();
  const s = useStore();
  const [sheet, setSheet] = useState(false);
  const [edit, setEdit] = useState<Address | null>(null);
  const open = (a: Address | null) => { setEdit(a); setSheet(true); };

  return (
    <div className="page">
      <PageHead title={t("addr.title")} fallback="/profile" />
      {s.addresses.length === 0
        ? <Empty icon="map-pin" title={t("addr.empty")} text={t("addr.emptyText")} />
        : (
          <ul className="rows">
            {s.addresses.map((a) => (
              <li key={a.id}>
                <span className="row-ic"><Icon name="map-pin" size={18} stroke={1.75} /></span>
                <div className="row-main"><b>{a.title || addrText(a)}</b><span>{a.title ? addrText(a) : a.note}</span></div>
                <button type="button" className="roundbtn roundbtn-sm" aria-label={t("edit")} onClick={() => open(a)}><Icon name="pencil" size={14} stroke={1.9} /></button>
                <button type="button" className="roundbtn roundbtn-sm danger" aria-label={t("delete")} onClick={() => deleteAddress(a.id)}><Icon name="trash-2" size={14} stroke={1.9} /></button>
              </li>
            ))}
          </ul>
        )}
      <div className="pad"><button type="button" className="btn btn-wide btn-outline" onClick={() => open(null)}><Icon name="plus" size={16} stroke={2.25} />{t("addr.add")}</button></div>
      <AddressSheet open={sheet} onClose={() => setSheet(false)} edit={edit} />
    </div>
  );
}
