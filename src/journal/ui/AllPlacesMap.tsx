"use client";

import "leaflet/dist/leaflet.css";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowLeft } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { db } from "../db";
import { clusterSpots, type Spot } from "../geo";
import { isBucketList } from "../trip";
import { go, useOnline } from "./hooks";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

type Pin = Spot & { tripTitle: string; itemId: string | null; done: boolean; bucket: boolean };

/** Every saved spot across all trips and bucket lists, grouped into clusters so an easy route stands out. */
export default function AllPlacesMap() {
  const online = useOnline();
  const [only, setOnly] = useState<"all" | "bucket" | "todo">("all");
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<Leaflet.Map | null>(null);
  const layer = useRef<Leaflet.LayerGroup | null>(null);
  const L = useRef<typeof Leaflet | null>(null);
  const [ready, setReady] = useState(false);
  const [zoom, setZoom] = useState(3);
  const fitted = useRef(false);

  const pins = useLiveQuery(async () => {
    const d = db();
    const [places, items, trips] = await Promise.all([d.places.toArray(), d.items.toArray(), d.trips.toArray()]);
    const byTrip = new Map(trips.filter((t) => !t.deleted).map((t) => [t.id, t]));
    return places
      .filter((p) => !p.deleted && p.lat != null && p.lng != null && p.tripId && byTrip.has(p.tripId))
      .map((p): Pin => {
        const t = byTrip.get(p.tripId!)!;
        const it = items.find((i) => !i.deleted && i.placeId === p.id);
        return {
          id: p.id,
          name: p.name,
          lat: p.lat!,
          lng: p.lng!,
          tripId: t.id,
          tripTitle: t.title,
          itemId: it?.id ?? null,
          done: !!it?.doneAt || it?.status === "done",
          bucket: isBucketList(t),
        };
      });
  });

  const shown = (pins ?? []).filter((p) => only === "all" || (only === "bucket" ? p.bucket : !p.done));

  useEffect(() => {
    let dead = false;
    import("leaflet").then((mod) => {
      if (dead || !box.current || map.current) return;
      const lib = (mod as unknown as { default?: typeof Leaflet }).default ?? (mod as unknown as typeof Leaflet);
      L.current = lib;
      const m = lib.map(box.current).setView([20, 10], 2);
      lib
        .tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        })
        .addTo(m);
      layer.current = lib.layerGroup().addTo(m);
      m.on("zoomend", () => setZoom(m.getZoom()));
      map.current = m;
      setZoom(m.getZoom());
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
    const m = map.current;
    if (!ready || !lib || !m || !layer.current) return;
    if (!fitted.current && shown.length) {
      fitted.current = true;
      m.fitBounds(lib.latLngBounds(shown.map((p) => [p.lat, p.lng])), { padding: [30, 30], maxZoom: 14 });
      // zoomend draws again at the new zoom
    }
    layer.current.clearLayers();
    for (const c of clusterSpots(shown, zoom)) {
      if (c.spots.length === 1) {
        const p = c.spots[0] as Pin;
        const open = p.itemId ? `<a href="#/t/${p.tripId}/i/${p.itemId}">Open</a>` : `<a href="#/t/${p.tripId}">Open trip</a>`;
        lib
          .circleMarker([p.lat, p.lng], { radius: 8, color: "#fff", weight: 2, fillColor: p.done ? "#8a8f9c" : "#172b46", fillOpacity: 0.95 })
          .bindPopup(`<strong>${esc(p.name)}</strong><br/>${esc(p.tripTitle)} · ${open}`)
          .addTo(layer.current);
      } else {
        const n = c.spots.length;
        const size = Math.min(54, 26 + Math.log2(n) * 6);
        const trips = [...new Set((c.spots as Pin[]).map((s) => s.tripTitle))].slice(0, 3).map(esc).join(", ");
        lib
          .marker([c.lat, c.lng], {
            icon: lib.divIcon({
              className: "",
              html: `<div style="width:${size}px;height:${size}px;line-height:${size}px;border-radius:9999px;background:#172b46;color:#fff;text-align:center;font:600 13px system-ui;border:2px solid #fff;box-shadow:0 4px 10px rgba(23,43,70,.35)">${n}</div>`,
              iconSize: [size, size],
              iconAnchor: [size / 2, size / 2],
            }),
            title: `${n} saved places`,
          })
          .bindTooltip(`${n} saved · ${trips}`)
          .on("click", () => m.setView([c.lat, c.lng], Math.min(m.getZoom() + 2, 18)))
          .addTo(layer.current);
      }
    }
  }, [shown, ready, zoom]);

  return (
    <main className="mx-auto min-h-dvh max-w-md space-y-3 px-4 pb-16 pt-6">
      <button className="flex items-center gap-2 text-sm text-muted" onClick={() => go("trips")}>
        <ArrowLeft size={16} /> Trips
      </button>
      <h1 className="font-serif text-3xl">Everything I saved</h1>
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {(
          [
            ["all", "All"],
            ["bucket", "Bucket lists"],
            ["todo", "Not done yet"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            onClick={() => setOnly(k)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-sm ${only === k ? "border-ink bg-ink text-paper" : "border-ink/15 bg-card/80"}`}
          >
            {l}
          </button>
        ))}
      </div>
      {!online && <p className="text-sm text-muted">You&apos;re offline, so new map tiles won&apos;t load. Pins still show.</p>}
      <div ref={box} className="h-[65vh] w-full overflow-hidden rounded-2xl border border-ink/10" />
      <p className="text-xs text-muted">
        {shown.length} place{shown.length === 1 ? "" : "s"} with a pin. Tap a number to zoom in. Saves without a location don&apos;t show.
      </p>
    </main>
  );
}
