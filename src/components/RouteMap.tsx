// The map at the top of the checkout: the delivery point, the branch it comes from and a dashed line
// between them. Display only (no dragging): the point is changed through the address picker.
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { LatLng } from "../lib/geo";
import { DEFAULT_CENTER } from "../lib/geo";

const STORE = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5"/><path d="M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244"/><path d="M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05"/></svg>';
const PIN = '<svg viewBox="0 0 24 24" width="42" height="42" fill="#B93A2B" stroke="#fff" stroke-width="1.6"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3" fill="#fff" stroke="none"/></svg>';
const storeIcon = L.divIcon({ className: "", html: `<span class="rm-store">${STORE}</span>`, iconSize: [38, 38], iconAnchor: [19, 19] });
const pinIcon = L.divIcon({ className: "", html: `<span class="rm-pin">${PIN}</span>`, iconSize: [42, 42], iconAnchor: [21, 40] });

export default function RouteMap({ to, from }: { to: LatLng | null; from: LatLng | null }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const m = L.map(box.current!, { zoomControl: false, attributionControl: true, dragging: false, touchZoom: false, scrollWheelZoom: false, doubleClickZoom: false, boxZoom: false, keyboard: false });
    m.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
    layer.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const m = map.current, g = layer.current;
    if (!m || !g) return;
    g.clearLayers();
    if (from) L.marker([from.lat, from.lng], { icon: storeIcon, interactive: false }).addTo(g);
    if (to) L.marker([to.lat, to.lng], { icon: pinIcon, interactive: false }).addTo(g);
    if (from && to) {
      L.polyline([[from.lat, from.lng], [to.lat, to.lng]], { color: "#C37B28", weight: 3.5, dashArray: "8 8", interactive: false }).addTo(g);
      // the sheet covers the bottom of the map: keep both points in the visible top part
      m.fitBounds(L.latLngBounds([[from.lat, from.lng], [to.lat, to.lng]]), { paddingTopLeft: [50, 70], paddingBottomRight: [50, 90], maxZoom: 16 });
    } else {
      const c = to ?? from ?? DEFAULT_CENTER;
      m.setView([c.lat, c.lng], to || from ? 15 : 12);
    }
  }, [to?.lat, to?.lng, from?.lat, from?.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div className="rm" ref={box} />;
}
