// Small map on the customer's order page: where the courier is now and where the order goes
// (the MUSA shop's LiveTrackSheet, simplified). The courier's app sends its position every ~25 s.
import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const dot = (cls: string, html = "") => L.divIcon({ className: "", html: `<span class="tm-dot ${cls}">${html}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] });

export default function TrackMap({ courier, home }: { courier: { lat: number; lng: number }; home: { lat: number; lng: number } | null }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const marker = useRef<L.Marker | null>(null);
  useEffect(() => {
    const m = L.map(box.current!, { zoomControl: false, attributionControl: true, dragging: true, scrollWheelZoom: false });
    m.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(m);
    marker.current = L.marker([courier.lat, courier.lng], { icon: dot("courier", "🛵") }).addTo(m);
    if (home) L.marker([home.lat, home.lng], { icon: dot("home", "🏠") }).addTo(m);
    map.current = m;
    return () => { m.remove(); map.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    marker.current?.setLatLng([courier.lat, courier.lng]);
    if (home) m.fitBounds(L.latLngBounds([[courier.lat, courier.lng], [home.lat, home.lng]]), { padding: [36, 36], maxZoom: 16 });
    else m.setView([courier.lat, courier.lng], 15);
  }, [courier.lat, courier.lng, home?.lat, home?.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className="trackmap" ref={box} />;
}
