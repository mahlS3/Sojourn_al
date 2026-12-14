"use client";

import "leaflet/dist/leaflet.css";
import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useMemo, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { db } from "../db";
import { googleMapsLinkFor } from "../links";
import type { Trip, Verdict } from "../types";
import { useOnline } from "./hooks";

type Filter = "all" | Verdict | "none";
type Pin = { id: string; name: string; lat: number; lng: number; verdict: Verdict | null; itemId: string | null; maps: string | null };

const COLORS: Record<string, string> = { go_back: "#1f8a4c", fine: "#2f5bd3", avoid: "#c0392b", none: "#6b645b" };
const FILTERS: [Filter, string][] = [
  ["all", "All"],
  ["go_back", "Go back"],
  ["fine", "Fine"],
  ["avoid", "Avoid"],
  ["none", "Not rated"],
];

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export default function MapView({ trip }: { trip: Trip }) {
  const online = useOnline();
  const [filter, setFilter] = useState<Filter>("all");
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const layer = useRef<Leaflet.LayerGroup | null>(null);
  const L = useRef<typeof Leaflet | null>(null);
  const [ready, setReady] = useState(false);

  const pins = useLiveQuery(async () => {
    const d = db();
    const [places, items, reviews] = await Promise.all([
      d.places.where("tripId").equals(trip.id).toArray(),
      d.items.where("tripId").equals(trip.id).toArray(),
      d.reviews.where("tripId").equals(trip.id).toArray(),
    ]);
    const liveItems = items.filter((i) => !i.deleted && i.placeId);
    const verdictByItem = new Map(reviews.filter((r) => !r.deleted).map((r) => [r.itemId, r.verdict]));
    return places
      .filter((p) => !p.deleted && p.lat != null && p.lng != null)
      .map((p): Pin => {
        const its = liveItems.filter((i) => i.placeId === p.id);
        const v = its.map((i) => verdictByItem.get(i.id)).find(Boolean) ?? null;
        return { id: p.id, name: p.name, lat: p.lat!, lng: p.lng!, verdict: v, itemId: its[0]?.id ?? null, maps: googleMapsLinkFor(p) };
      });
  }, [trip.id]);

  const shown = useMemo(
    () => (pins ?? []).filter((p) => filter === "all" || (filter === "none" ? !p.verdict : p.verdict === filter)),
    [pins, filter],
  );

  useEffect(() => {
    let dead = false;
    import("leaflet").then((mod) => {
      if (dead || !box.current || map.current) return;
      const lib = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as unknown as typeof Leaflet);
      L.current = lib;
      const m = lib.map(box.current, { zoomControl: true, attributionControl: true }).setView([13.75, 100.5], 12);
      lib
        .tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        })
        .addTo(m);
      layer.current = lib.layerGroup().addTo(m);
      map.current = m;
      setReady(true);
    });
    return () => {
      dead = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const lib = L.current;
    if (!ready || !lib || !map.current || !layer.current) return;
    layer.current.clearLayers();
    for (const p of shown) {
      const color = COLORS[p.verdict ?? "none"];
      const links = [
        p.itemId ? `<a href="#/t/${trip.id}/i/${p.itemId}">Open</a>` : "",
        p.maps ? `<a href="${esc(p.maps)}" target="_blank" rel="noreferrer">Directions</a>` : "",
      ]
        .filter(Boolean)
        .join(" · ");
      lib
        .circleMarker([p.lat, p.lng], { radius: 9, color: "#fff", weight: 2, fillColor: color, fillOpacity: 0.95 })
        .bindPopup(`<strong>${esc(p.name)}</strong><br/>${links}`)
        .addTo(layer.current);
    }
    if (shown.length) map.current.fitBounds(lib.latLngBounds(shown.map((p) => [p.lat, p.lng])), { padding: [30, 30], maxZoom: 15 });
  }, [shown, ready, trip.id]);

  return (
    <div className="space-y-3">
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {FILTERS.map(([f, l]) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-sm ${filter === f ? "border-ink bg-ink text-paper" : "border-ink/15 bg-white/70"}`}
          >
            {f !== "all" && <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLORS[f] }} />}
            {l}
          </button>
        ))}
      </div>
      {!online && <p className="text-sm text-muted">You&apos;re offline, so map tiles you haven&apos;t seen won&apos;t load. Pins still show.</p>}
      <div ref={box} className="h-[60vh] w-full overflow-hidden rounded-2xl border border-ink/10" />
      <p className="text-xs text-muted">
        {shown.length} place{shown.length === 1 ? "" : "s"} with a pin. Places without coordinates don&apos;t show here.
      </p>
    </div>
  );
}
