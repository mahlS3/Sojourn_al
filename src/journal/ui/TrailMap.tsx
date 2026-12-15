"use client";

import "leaflet/dist/leaflet.css";
import type * as Leaflet from "leaflet";
import { useEffect, useRef } from "react";
import type { Trip } from "../types";
import { useOnline } from "./hooks";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** A trail on one map: each place numbered in order, joined by a line. */
export default function TrailMap({ stops }: { stops: Trip[] }) {
  const online = useOnline();
  const box = useRef<HTMLDivElement>(null);
  const pinned = stops.filter((t) => t.destination);
  const key = pinned.map((t) => `${t.id}:${t.destination!.lat},${t.destination!.lng}`).join("|");

  useEffect(() => {
    if (!pinned.length) return;
    let dead = false;
    let map: Leaflet.Map | null = null;
    import("leaflet").then((mod) => {
      if (dead || !box.current) return;
      const L = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as unknown as typeof Leaflet);
      map = L.map(box.current, { zoomControl: true, attributionControl: true });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      const pts = pinned.map((t) => [t.destination!.lat, t.destination!.lng] as [number, number]);
      if (pts.length > 1) L.polyline(pts, { color: "#14253D", weight: 2, opacity: 0.6, dashArray: "6 6" }).addTo(map);
      pinned.forEach((t, i) => {
        L.marker(pts[i], {
          icon: L.divIcon({
            className: "",
            html: `<div style="width:26px;height:26px;border-radius:999px;background:#14253D;color:#fff;display:grid;place-items:center;font:600 13px sans-serif;border:2px solid #fff">${stops.indexOf(t) + 1}</div>`,
            iconSize: [26, 26],
            iconAnchor: [13, 13],
          }),
        })
          .bindPopup(`<strong>${esc(t.title)}</strong><br/><a href="#/t/${t.id}">Open</a>`)
          .addTo(map!);
      });
      if (pts.length === 1) map.setView(pts[0], 6);
      else map.fitBounds(L.latLngBounds(pts), { padding: [30, 30], maxZoom: 8 });
    });
    return () => {
      dead = true;
      map?.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (!pinned.length) return <p className="text-sm text-muted">Places show on a map once they have a destination.</p>;
  return (
    <div className="space-y-1">
      <div ref={box} className="h-64 w-full overflow-hidden rounded-2xl border border-ink/10" />
      {!online && <p className="text-xs text-muted">You&apos;re offline, so parts of the map you haven&apos;t seen won&apos;t load.</p>}
      {pinned.length < stops.length && <p className="text-xs text-muted">{stops.length - pinned.length} without a destination yet, so not on the map.</p>}
    </div>
  );
}
