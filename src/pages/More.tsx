// Favourites, promotions and profile: the smaller screens.
import { useEffect, useState } from "react";
import { PRODUCTS, PROMOS, SHOP, getProduct, imgUrl } from "../lib/db";
import { setLang, setProfile, setState, unreadOrders, useStore, type Lang } from "../lib/store";
import { go } from "../lib/router";
import { haptic } from "../lib/telegram";
import { formatPhone, money, phoneValid } from "../lib/format";
import { useT } from "../i18n";
import { Empty, Icon, Mark, PageHead, Photo, Sheet, toast, useTopTitle } from "../components/ui";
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
  useTopTitle(t("promos.title"));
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

/** Loyalty card numbers: every delivered order is a stamp; every `every`-th order comes with the gift. */
export function loyalty(done: number, every: number) {
  const k = every > 1 ? done % every : 0;
  return { stamps: k, left: every - k, level: done >= 20 ? 2 : done >= 5 ? 1 : 0 };
}

export function Profile() {
  const { t, l, lang } = useT();
  useTopTitle(t("pr.title"));
  const mode = useMode();
  const s = useStore();
  const [sheet, setSheet] = useState(false);
  const name = s.profile.name || t("pr.guest");
  const unread = unreadOrders(s).length;
  const every = SHOP.loyaltyEvery ?? 0;
  const gift = SHOP.loyaltyGift ? l(SHOP.loyaltyGift) : "";
  const done = s.orders.filter((o) => o.status === "done").length;
  const card = loyalty(done, every);
  const quick: [IconName, string, string, boolean][] = [
    ["receipt-text", t("pf.orders"), "/orders", unread > 0],
    ["heart", t("fav.title"), "/favorites", false],
    ["map-pin", t("pf.addresses"), "/addresses", false],
    ["ticket-percent", t("nav.promos"), "/promos", false],
  ];

  return (
    <div className="page profile pf">
      <div className="pf-ttl"><h1>{t("pr.title")}</h1>
        <button type="button" className="tb-btn" aria-label={t("orders.title")} onClick={() => go("/orders")}><Icon name="bell" size={22} stroke={1.8} />{unread > 0 && <i className="hb-dot" />}</button></div>

      <div className="pf-card">
        <Mark width={220} className="pf-card-bg" />
        <button type="button" className="pf-top" onClick={() => setSheet(true)}>
          <span className="pf-av">{name.trim().charAt(0).toUpperCase()}</span>
          <span className="pf-who"><b>{name}</b><small>{s.profile.phone || t("pr.noPhone")}</small></span>
          <span className="pf-lvl"><Icon name="crown" size={13} stroke={2.2} />{t(`pf.lvl${card.level}` as "pf.lvl0")}</span>
        </button>
        {every > 1 && <>
          <div className="pf-stamps" style={{ gridTemplateColumns: `repeat(${Math.min(5, every)}, 1fr)` }}>
            {Array.from({ length: every }, (_, i) => i === every - 1
              ? <span key={i} className="gift"><Icon name="gift" size={18} stroke={2} /></span>
              : <span key={i} className={i < card.stamps ? "on" : ""}><Icon name="croissant" size={18} stroke={i < card.stamps ? 2 : 1.6} /></span>)}
          </div>
          <p>{card.left === 1
            ? <>{t("pf.next")} <b>{gift} {t("pf.giftWord")}</b>!</>
            : <>{t("pf.rule")} {t("pf.more")} <b>{t("pf.n", { n: card.left })}</b> {t("pf.after")} <b>{gift} {t("pf.giftWord")}</b>.</>}</p>
        </>}
      </div>

      <div className="pf-body">
        <div className="pf-quick">
          {quick.map(([ic, label, to, dot]) => (
            <button type="button" key={to} onClick={() => go(to)}><Icon name={ic} size={22} stroke={1.9} />{label}{dot && <i />}</button>
          ))}
        </div>

        <h2 className="pf-lbl">{t("pf.settings")}</h2>
        <div className="pf-list">
          <button type="button" onClick={() => setSheet(true)}><span className="pf-ri"><Icon name="pencil" size={19} stroke={2} /></span>
            <span><b>{t("pf.namePhone")}</b><small>{[s.profile.name, s.profile.phone].filter(Boolean).join(" · ") || t("pr.noPhone")}</small></span>
            <Icon name="chevron-right" size={18} stroke={2.2} className="pf-chev" /></button>
          <div className="pf-row"><span className="pf-ri"><Icon name="bell" size={19} stroke={2} /></span>
            <span><b>{t("pf.notify")}</b><small>{t("pf.notifyText")}</small></span></div>
          <button type="button" onClick={() => { location.href = "tel:" + SHOP.phone.replace(/\s/g, ""); }}><span className="pf-ri"><Icon name="headset" size={19} stroke={2} /></span>
            <span><b>{t("pf.help")}</b><small>{SHOP.phone}</small></span>
            <Icon name="chevron-right" size={18} stroke={2.2} className="pf-chev" /></button>
        </div>

        <h2 className="pf-lbl">{t("pr.lang")}</h2>
        <LangSwitch />
        <div className="pf-foot"><span><Icon name="clock" size={13} stroke={2} />{SHOP.workHours}</span><span><Icon name="phone" size={13} stroke={2} />{SHOP.phone}</span></div>

        {mode.courier && <button type="button" className="btn btn-wide pf-courier" onClick={() => showView("courier")}><Icon name="bike" size={16} stroke={2} />{lang === "ru" ? "Режим курьера" : "Kuryer rejimi"}</button>}
      </div>
      <ProfileSheet open={sheet} onClose={() => setSheet(false)} />
    </div>
  );
}
