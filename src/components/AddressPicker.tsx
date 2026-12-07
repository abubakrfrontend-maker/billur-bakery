// Full-screen address picker: the map moves under a fixed pin (as in taxi apps), with
// "my location", search for another place, and then the flat / entrance / floor details.
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { saveAddress, type Address } from "../lib/store";
import { inTashkent } from "../lib/zone";
import { DEFAULT_CENTER, inUz, myLocation, reverse, search, type LatLng, type Place } from "../lib/geo";
import { haptic } from "../lib/telegram";
import { useT } from "../i18n";
import { Icon, toast } from "./ui";

const TITLES = ["home", "work", "other"] as const;
const round = (n: number) => Math.round(n * 1e6) / 1e6;

export default function AddressPicker({ edit, onClose, onSaved }:
  { edit?: Address | null; onClose: () => void; onSaved?: (id: string) => void }) {
  const { t, lang } = useT();
  const hasPoint = edit?.lat !== undefined && edit?.lng !== undefined;
  const [step, setStep] = useState<"map" | "details">(edit ? "details" : "map");
  const [center, setCenter] = useState<LatLng>(hasPoint ? { lat: edit!.lat!, lng: edit!.lng! } : DEFAULT_CENTER);
  const [place, setPlace] = useState<Place | null>(hasPoint ? { lat: edit!.lat!, lng: edit!.lng!, title: edit!.street, sub: "" } : null);
  const [resolving, setResolving] = useState(false);
  const [moving, setMoving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Place[] | null>(null);
  const [f, setF] = useState({
    street: edit?.street ?? "", flat: edit?.flat ?? "", entrance: edit?.entrance ?? "", floor: edit?.floor ?? "",
    note: edit?.note ?? "", title: edit?.title ?? "",
  });
  const [bad, setBad] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const skipReverse = useRef(false);

  // ---- map ----
  useEffect(() => {
    if (!box.current) return;
    const m = L.map(box.current, { zoomControl: false, attributionControl: true }).setView([center.lat, center.lng], hasPoint ? 17 : 13);
    m.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
    m.on("movestart", () => setMoving(true));
    m.on("moveend", () => { setMoving(false); const c = m.getCenter(); setCenter({ lat: c.lat, lng: c.lng }); });
    map.current = m;
    const fix = window.setTimeout(() => m.invalidateSize(), 60); // the overlay had no size on the first frame
    return () => { window.clearTimeout(fix); m.remove(); map.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // The map container is hidden during the details step: give Leaflet its size back when we return.
  useEffect(() => { if (step === "map") window.setTimeout(() => map.current?.invalidateSize(), 30); }, [step]);

  // Address under the pin, once the map has stopped (Nominatim allows one request per second).
  useEffect(() => {
    if (step !== "map") return;
    if (skipReverse.current) { skipReverse.current = false; return; }
    const ctl = new AbortController();
    setResolving(true);
    const id = window.setTimeout(() => {
      reverse(center, lang, ctl.signal)
        .then((p) => { setPlace(p); setResolving(false); })
        .catch((e) => { if (e.name !== "AbortError") { setPlace({ ...center, title: "", sub: "" }); setResolving(false); } });
    }, 650);
    return () => { window.clearTimeout(id); ctl.abort(); };
  }, [center.lat, center.lng, lang, step]); // eslint-disable-line react-hooks/exhaustive-deps

  const flyTo = (p: LatLng, zoom = 17) => map.current?.flyTo([p.lat, p.lng], zoom, { duration: 0.6 });

  const locate = async (silent = false) => {
    setLocating(true);
    try {
      const p = await myLocation();
      if (!inUz(p)) { if (!silent) toast(t("map.outside")); return; }
      flyTo(p);
      haptic("light");
    } catch {
      if (!silent) toast(t("map.denied"));
    } finally { setLocating(false); }
  };
  // A new address starts from where the user is (if they allow it).
  useEffect(() => { if (!edit) void locate(true); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- search ----
  useEffect(() => {
    const text = q.trim();
    if (text.length < 3) { setResults(null); return; }
    const ctl = new AbortController();
    const id = window.setTimeout(() => {
      search(text, center, ctl.signal).then(setResults).catch((e) => { if (e.name !== "AbortError") setResults([]); });
    }, 400);
    return () => { window.clearTimeout(id); ctl.abort(); };
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  const choose = (p: Place) => {
    skipReverse.current = true; // the search result already has a name
    setPlace(p); setResolving(false);
    setQ(""); setResults(null);
    (document.activeElement as HTMLElement | null)?.blur();
    flyTo(p);
  };

  // ---- steps ----
  const outside = !inTashkent(center.lat, center.lng); // delivery works only inside Tashkent city for now
  const confirmPoint = () => {
    if (outside) return;
    const p = place ?? { ...center, title: "", sub: "" };
    setF((x) => ({ ...x, street: p.title ? [p.title, p.sub].filter(Boolean).join(", ") : x.street }));
    setPlace(p);
    setStep("details");
    haptic("light");
  };
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (f.street.trim().length < 3) { setBad(true); return; }
    const point = place ?? (hasPoint ? { lat: edit!.lat!, lng: edit!.lng! } : null);
    const id = saveAddress({
      id: edit?.id, title: f.title.trim(), street: f.street.trim(), flat: f.flat.trim(), entrance: f.entrance.trim(), floor: f.floor.trim(), note: f.note.trim(),
      ...(point ? { lat: round(point.lat), lng: round(point.lng) } : {}),
    });
    haptic("success");
    onSaved?.(id);
    onClose();
  };

  const titleChip = (k: (typeof TITLES)[number]) => t(`addr.${k}`);

  return (
    <div className={"picker" + (step === "details" ? " picker-details" : "")}>
      <div className="picker-map" ref={box} />

      {step === "map" && (
        <>
          <div className="picker-top">
            <button type="button" className="roundbtn" aria-label="Back" onClick={onClose}><Icon name="chevron-left" size={20} stroke={2} /></button>
            <label className="search picker-search">
              <Icon name="search" size={17} stroke={2} />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("map.search")} enterKeyHint="search" />
              {q && <button type="button" aria-label="Clear" onClick={() => setQ("")}><Icon name="x" size={15} stroke={2} /></button>}
            </label>
          </div>
          {results && (
            <ul className="picker-results">
              {results.length === 0 ? <li className="none">{t("map.noResults")}</li> : results.map((r, i) => (
                <li key={i}><button type="button" onClick={() => choose(r)}>
                  <Icon name="map-pin" size={17} stroke={1.75} /><span><b>{r.title}</b>{r.sub && <small>{r.sub}</small>}</span>
                </button></li>
              ))}
            </ul>
          )}

          <div className={"picker-pin" + (moving ? " up" : "")} aria-hidden="true">
            <svg viewBox="0 0 40 52" width="40" height="52"><path d="M20 51s17-17.6 17-30A17 17 0 0 0 3 21c0 12.4 17 30 17 30z" fill="#58280F" /><circle cx="20" cy="20" r="7" fill="#fff" /></svg>
            <i />
          </div>

          <div className="picker-bottom">
            <button type="button" className={"roundbtn picker-locate" + (locating ? " busy" : "")} aria-label={t("map.locate")} onClick={() => void locate()}>
              <Icon name="locate-fixed" size={20} stroke={2} />
            </button>
            <div className="picker-card">
              <div className="picker-place">
                <Icon name="map-pin" size={18} stroke={1.9} />
                <span>
                  {moving ? <b className="muted-b">{t("map.move")}</b>
                    : resolving ? <b className="muted-b">{t("map.finding")}</b>
                      : <><b>{place?.title || t("map.unknown")}</b>{place?.sub && <small>{place.sub}</small>}</>}
                </span>
              </div>
              {!moving && outside && <p className="zone-out"><Icon name="info" size={16} stroke={2} />{t("zone.out")}</p>}
              <button type="button" className="btn btn-wide" disabled={moving || outside} onClick={confirmPoint}>{t("map.here")}</button>
            </div>
          </div>
        </>
      )}

      {step === "details" && (
        <div className="picker-sheet">
          <div className="sheet-head">
            <h2>{t(edit ? "addr.edit" : "map.details")}</h2>
            <button type="button" className="roundbtn roundbtn-sm" aria-label="Close" onClick={onClose}><Icon name="x" size={16} stroke={2} /></button>
          </div>
          <form className="form" onSubmit={save}>
            <button type="button" className="picker-point" onClick={() => setStep("map")}>
              <Icon name="map-pin" size={18} stroke={1.9} />
              <span><b>{place || hasPoint ? t("map.onMap") : t("map.noPoint")}</b><small>{t("addr.change")}</small></span>
              <Icon name="chevron-right" size={16} stroke={2} />
            </button>
            <label className={"field" + (bad ? " bad" : "")}><span>{t("addr.street")}</span>
              <input value={f.street} onChange={(e) => { set("street")(e); setBad(false); }} placeholder={t("addr.streetPh")} /></label>
            {bad && <p className="field-err">{t("need.addr")}</p>}
            <div className="field-3">
              <label className="field"><span>{t("addr.flatShort")}</span><input value={f.flat} onChange={set("flat")} inputMode="numeric" maxLength={10} /></label>
              <label className="field"><span>{t("addr.entrance")}</span><input value={f.entrance} onChange={set("entrance")} inputMode="numeric" maxLength={4} /></label>
              <label className="field"><span>{t("addr.floor")}</span><input value={f.floor} onChange={set("floor")} inputMode="numeric" maxLength={3} /></label>
            </div>
            <label className="field"><span>{t("addr.note")}</span><input value={f.note} onChange={set("note")} placeholder={t("addr.notePh")} maxLength={120} /></label>
            <div className="chips-row">
              {TITLES.map((k) => (
                <button type="button" key={k} className={f.title === titleChip(k) ? "on" : ""} onClick={() => setF({ ...f, title: f.title === titleChip(k) ? "" : titleChip(k) })}>
                  <Icon name={k === "home" ? "house" : k === "work" ? "store" : "map-pin"} size={14} stroke={1.9} />{titleChip(k)}
                </button>
              ))}
            </div>
            <button type="submit" className="btn btn-wide">{t("save")}</button>
          </form>
        </div>
      )}
    </div>
  );
}
