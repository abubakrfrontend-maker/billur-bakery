// Favourites, promotions and profile: the smaller screens.
import { useEffect, useState } from "react";
import { PRODUCTS, PROMOS, SHOP, getProduct, imgUrl } from "../lib/db";
import { setLang, setProfile, setState, unreadOrders, useStore, type Lang } from "../lib/store";
import { go } from "../lib/router";
import { haptic } from "../lib/telegram";
import { formatPhone, money, phoneValid } from "../lib/format";
import { useT } from "../i18n";
import { Empty, Icon, PageHead, Photo, Sheet, toast } from "../components/ui";
import type { IconName } from "../components/icons";
import { GridCard } from "../components/cards";
import { showView, useMode } from "../courier/mode";

export function Favorites() {
  const { t } = useT();
  const s = useStore();
  const list = s.favs.map(getProduct).filter((p) => p !== undefined);
  return (
    <div className="page">
      <PageHead title={t("fav.title")} fallback="/" />
      {list.length
        ? <div className="grid">{list.map((p) => <GridCard key={p.id} p={p} />)}</div>
        : <Empty icon="heart" title={t("fav.empty")} text={t("fav.emptyText")}
            action={<button type="button" className="btn" onClick={() => go("/catalog")}>{t("toMenu")}</button>} />}
    </div>
  );
}

export function Promos() {
  const { t, l, lang } = useT();
  const s = useStore();
  const sale = PRODUCTS.filter((p) => p.old);

  const use = (code: string) => {
    setState({ promo: code });
    navigator.clipboard?.writeText(code).catch(() => { /* clipboard blocked: the code is applied anyway */ });
    haptic("success");
    toast(t("promo.copied"));
  };

  return (
    <div className="page promos">
      <h1 className="bigtitle">{t("promos.title")}</h1>
      <div className="promolist">
        {PROMOS.map((p) => (
          <article key={p.id} className="pcard">
            <div className="pcard-top">
              <Photo src={imgUrl(p.img)} icon="gift" />
              <div className="pcard-text">
                <span className="promo-tag">{l(p.tag)}</span>
                <strong>{l(p.title)}</strong>
              </div>
            </div>
            <p>{l(p.long)}</p>
            <div className="pcard-code">
              <span><small>{t("promo.code")}</small><b>{p.code}</b></span>
              <button type="button" className={"btn btn-sm" + (s.promo === p.code ? " btn-outline" : "")} onClick={() => use(p.code)}>
                <Icon name={s.promo === p.code ? "check" : "copy"} size={13} stroke={2.25} />{t("promo.use")}
              </button>
            </div>
            {p.minTotal > 0 && <small className="pcard-min">{t("promo.min", { sum: money(p.minTotal, lang) })}</small>}
          </article>
        ))}
      </div>
      {sale.length > 0 && (
        <>
          <div className="sechead"><h2>{t("promos.sale")}</h2></div>
          <div className="grid">{sale.map((p) => <GridCard key={p.id} p={p} />)}</div>
        </>
      )}
    </div>
  );
}

function ProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useT();
  const s = useStore();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("+998");
  const [bad, setBad] = useState(false);
  useEffect(() => { if (open) { setName(s.profile.name); setPhone(s.profile.phone || "+998"); setBad(false); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const filled = phone.replace(/\D/g, "").length > 3;
    if (filled && !phoneValid(phone)) { setBad(true); return; }
    setProfile({ name: name.trim(), phone: filled ? phone : "" });
    toast(t("pr.saved"));
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title={t("pr.edit")}>
      <form className="form" onSubmit={submit}>
        <label className="field"><span>{t("name")}</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoFocus /></label>
        <label className={"field" + (bad ? " bad" : "")}><span>{t("phone")}</span>
          <input value={phone} onChange={(e) => { setPhone(formatPhone(e.target.value)); setBad(false); }} inputMode="tel" /></label>
        {bad && <p className="field-err">{t("need.phone")}</p>}
        <button type="submit" className="btn btn-wide">{t("save")}</button>
      </form>
    </Sheet>
  );
}

export function LangSwitch() {
  const { lang } = useT();
  const opts: [Lang, string][] = [["uz", "Oʻzbekcha"], ["ru", "Русский"]];
  return (
    <div className="langsw">
      {opts.map(([k, label]) => <button type="button" key={k} className={lang === k ? "on" : ""} onClick={() => { setLang(k); haptic("light"); }}>{label}</button>)}
    </div>
  );
}

export function MenuRows({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useT();
  const s = useStore();
  const unread = unreadOrders(s).length;
  const rows: [IconName, string, string, number][] = [
    ["receipt", t("orders.title"), "/orders", s.orders.length],
    ["heart", t("fav.title"), "/favorites", s.favs.length],
    ["map-pin", t("addr.title"), "/addresses", s.addresses.length],
    ["gift", t("promos.title"), "/promos", 0],
  ];
  return (
    <ul className="rows rows-nav">
      {rows.map(([ic, label, to, n]) => (
        <li key={to} onClick={() => { onNavigate?.(); go(to); }}>
          <span className="row-ic"><Icon name={ic} size={18} stroke={1.75} />{to === "/orders" && unread > 0 && <i className="dot" />}</span>
          <div className="row-main"><b>{label}</b></div>
          {to === "/orders" && unread > 0 ? <em className="em-new">{unread}</em> : n > 0 && <em>{n}</em>}
          <Icon name="chevron-right" size={16} stroke={2} className="row-chev" />
        </li>
      ))}
    </ul>
  );
}

export function Profile() {
  const { t, lang } = useT();
  const mode = useMode();
  const s = useStore();
  const [sheet, setSheet] = useState(false);
  const name = s.profile.name || t("pr.guest");

  return (
    <div className="page profile">
      <h1 className="bigtitle">{t("pr.title")}</h1>
      <button type="button" className="usercard" onClick={() => setSheet(true)}>
        <span className="avatar">{name.trim().charAt(0).toUpperCase()}</span>
        <span className="user-main"><b>{name}</b><small>{s.profile.phone || t("pr.noPhone")}</small></span>
        <Icon name="pencil" size={16} stroke={1.9} />
      </button>

      <MenuRows />

      <h2 className="label pad-x">{t("pr.lang")}</h2>
      <div className="pad-x"><LangSwitch /></div>

      <ul className="rows rows-info">
        <li><span className="row-ic"><Icon name="clock" size={17} stroke={1.75} /></span>
          <div className="row-main"><span>{t("pr.hours")}</span><b>{SHOP.workHours}</b></div></li>
        <li onClick={() => { location.href = "tel:" + SHOP.phone.replace(/\s/g, ""); }}><span className="row-ic"><Icon name="phone" size={17} stroke={1.75} /></span>
          <div className="row-main"><span>{t("pr.support")}</span><b>{SHOP.phone}</b></div></li>
      </ul>

      {mode.courier && <div className="pad"><button type="button" className="btn btn-wide" onClick={() => showView("courier")}><Icon name="bike" size={16} stroke={2} />{lang === "ru" ? "Режим курьера" : "Kuryer rejimi"}</button></div>}
      <ProfileSheet open={sheet} onClose={() => setSheet(false)} />
    </div>
  );
}
