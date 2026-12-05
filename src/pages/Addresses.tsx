import { deleteAddress, useStore, type Address, type Lang } from "../lib/store";
import { back, go, useRoute } from "../lib/router";
import { useT } from "../i18n";
import { Empty, Icon, PageHead } from "../components/ui";
import AddressPicker from "../components/AddressPicker";

/** One line for the address: street, flat, entrance, floor. Staff messages use Uzbek. */
export function addrText(a: Address, lang: Lang = "uz") {
  const ru = lang === "ru";
  return [
    a.street,
    a.flat && (ru ? `кв. ${a.flat}` : `${a.flat}-xonadon`),
    a.entrance && (ru ? `подъезд ${a.entrance}` : `${a.entrance}-podyezd`),
    a.floor && (ru ? `этаж ${a.floor}` : `${a.floor}-qavat`),
  ].filter(Boolean).join(", ");
}

/**
 * The picker is part of the page's address ("?map=new" or "?map=<id>"), so the Telegram back button
 * and the phone's back gesture close it instead of leaving the page.
 */
export function usePicker(page: string) {
  const route = useRoute();
  const which = new URLSearchParams(route.path.split("?")[1] ?? "").get("map");
  return {
    which,
    open: (id = "new") => go(`/${page}?map=${id}`),
    close: () => back("/" + page),
  };
}

export default function Addresses() {
  const { t, lang } = useT();
  const s = useStore();
  const picker = usePicker("addresses");
  const editing = picker.which && picker.which !== "new" ? s.addresses.find((a) => a.id === picker.which) ?? null : null;

  return (
    <div className="page">
      <PageHead title={t("addr.title")} fallback="/profile" />
      {s.addresses.length === 0
        ? <Empty icon="map-pin" title={t("addr.empty")} text={t("addr.emptyText")} />
        : (
          <ul className="rows">
            {s.addresses.map((a) => (
              <li key={a.id}>
                <span className="row-ic"><Icon name={a.lat !== undefined ? "map-pin" : "house"} size={18} stroke={1.75} /></span>
                <div className="row-main"><b>{a.title || a.street}</b><span>{a.title ? addrText(a, lang) : addrText({ ...a, street: "" }, lang) || a.note}</span></div>
                <button type="button" className="roundbtn roundbtn-sm" aria-label={t("edit")} onClick={() => picker.open(a.id)}><Icon name="pencil" size={14} stroke={1.9} /></button>
                <button type="button" className="roundbtn roundbtn-sm danger" aria-label={t("delete")} onClick={() => deleteAddress(a.id)}><Icon name="trash-2" size={14} stroke={1.9} /></button>
              </li>
            ))}
          </ul>
        )}
      <div className="pad"><button type="button" className="btn btn-wide btn-outline" onClick={() => picker.open()}><Icon name="plus" size={16} stroke={2.25} />{t("addr.add")}</button></div>
      {picker.which && <AddressPicker key={picker.which} edit={editing} onClose={picker.close} />}
    </div>
  );
}
