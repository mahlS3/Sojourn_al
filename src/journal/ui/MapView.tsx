"use client";

import "leaflet/dist/leaflet.css";
import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useMemo, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import { db } from "../db";
import { legBetween } from "../geo";
import { googleMapsLinkFor } from "../links";
import { prettyDate } from "../time";
import type { Trip, Verdict } from "../types";
import { useOnline } from "./hooks";

type Filter = "all" | Verdict | "none";
type Pin = { id: string; name: string; lat: number; lng: number; verdict: Verdict | null; itemId: string | null; maps: string | null };
type Stop = { name: string; lat: number; lng: number; itemId: string; time: string | null };

const COLORS: Record<string, string> = { go_back: "#172b46", fine: "#8a8f9c", avoid: "#7a2e2a", none: "#c9bba0" };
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
  const [dayId, setDayId] = useState("");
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

  const days = useLiveQuery(
    async () =>
      (await db().days.where("tripId").equals(trip.id).toArray()).filter((d) => !d.deleted).sort((a, b) => a.date.localeCompare(b.date)),
    [trip.id],
  );

  // One day's stops in timeline order, for the route line.
  const route = useLiveQuery(async () => {
    if (!dayId) return [] as Stop[];
    const d = db();
    const items = (await d.items.where("tripId").equals(trip.id).toArray())
      .filter((i) => !i.deleted && i.dayId === dayId && i.status !== "skipped" && i.placeId)
      .sort((a, b) => (a.startTime ?? "99:99").localeCompare(b.startTime ?? "99:99"));
    const out: Stop[] = [];
    for (const i of items) {
      const p = await d.places.get(i.placeId!);
      if (p && !p.deleted && p.lat != null && p.lng != null) out.push({ name: p.name, lat: p.lat, lng: p.lng, itemId: i.id, time: i.startTime });
    }
    return out;
  }, [trip.id, dayId]);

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
    const group = layer.current;
    group.clearLayers();
    if (dayId) {
      const stops = route ?? [];
      if (stops.length > 1)
        lib
          .polyline(stops.map((p) => [p.lat, p.lng] as [number, number]), { color: "#172b46", weight: 3, opacity: 0.8, dashArray: "6 6" })
          .addTo(group);
      stops.forEach((p, n) => {
        const leg = n > 0 ? legBetween(stops[n - 1], p).label : "";
        lib
          .circleMarker([p.lat, p.lng], { radius: 11, color: "#fff", weight: 2, fillColor: "#172b46", fillOpacity: 0.95 })
          .bindTooltip(String(n + 1), { permanent: true, direction: "center", className: "route-num" })
          .bindPopup(
            `<strong>${n + 1}. ${esc(p.name)}</strong>${p.time ? ` · ${esc(p.time)}` : ""}${leg ? `<br/>${esc(leg)} from the stop before` : ""}<br/><a href="#/t/${trip.id}/i/${p.itemId}">Open</a>`,
          )
          .addTo(group);
      });
      if (stops.length) map.current.fitBounds(lib.latLngBounds(stops.map((p) => [p.lat, p.lng])), { padding: [40, 40], maxZoom: 16 });
      return;
    }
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
        .addTo(group);
    }
    if (shown.length) map.current.fitBounds(lib.latLngBounds(shown.map((p) => [p.lat, p.lng])), { padding: [30, 30], maxZoom: 15 });
  }, [shown, ready, trip.id, dayId, route]);

  return (
    <div className="space-y-3">
      {(days?.length ?? 0) > 0 && (
        <label className="flex items-center gap-2 text-sm">
          <span className="shrink-0 text-muted">Show</span>
          <select
            value={dayId}
            onChange={(e) => setDayId(e.target.value)}
            className="min-w-0 flex-1 rounded-full border border-ink/15 bg-card/80 px-3 py-1.5"
          >
            <option value="">Every place on the trip</option>
            {days!.map((d, n) => (
              <option key={d.id} value={d.id}>
                Day {n + 1} route · {prettyDate(d.date)}
                {d.title ? ` · ${d.title}` : ""}
              </option>
            ))}
          </select>
        </label>
      )}
      {!dayId && (
      <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
        {FILTERS.map(([f, l]) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`shrink-0 rounded-full border px-3 py-1.5 text-sm ${filter === f ? "border-ink bg-ink text-paper" : "border-ink/15 bg-card/80"}`}
          >
            {f !== "all" && <span className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full" style={{ background: COLORS[f] }} />}
            {l}
          </button>
        ))}
      </div>
      )}
      {!online && <p className="text-sm text-muted">You&apos;re offline, so map tiles you haven&apos;t seen won&apos;t load. Pins still show.</p>}
      <div ref={box} className="h-[60vh] w-full overflow-hidden rounded-2xl border border-ink/10" />
      <p className="text-xs text-muted">
        {dayId
          ? (route?.length ?? 0) === 0
            ? "No stops with a location on this day yet."
            : `${route!.length} stop${route!.length === 1 ? "" : "s"} in the order of the day plan. Tap a stop for the time and the walk from the one before.`
          : `${shown.length} place${shown.length === 1 ? "" : "s"} with a pin. Places without coordinates don't show here.`}
      </p>
    </div>
  );
}
