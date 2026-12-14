"use client";

import { useCallback, useEffect, useState } from "react";
import { listTrips } from "@/lib/journal/store";
import TripList from "./TripList";
import TripView, { type Tab } from "./TripView";

type Route = { view: "list" } | { view: "trip"; id: string; tab: Tab; day: number | null };
const TABS: Tab[] = ["days", "inbox", "undated", "plan", "places", "docs", "note"];

/** #/trip/{id}/{tab}/{day} → a route. Everything runs in the browser, so the page itself stays static and works offline. */
function parse(hash: string): Route {
  const parts = hash.replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts[0] === "trip" && parts[1]) {
    const tab = TABS.includes(parts[2] as Tab) ? (parts[2] as Tab) : "days";
    const n = Number(parts[3]);
    return { view: "trip", id: parts[1], tab, day: Number.isInteger(n) && n > 0 ? n - 1 : null };
  }
  return { view: "list" };
}

export default function TripsApp() {
  const [route, setRoute] = useState<Route | null>(null);
  const [shared, setShared] = useState<string | undefined>();

  useEffect(() => {
    const sync = () => setRoute(parse(window.location.hash));
    sync();
    window.addEventListener("hashchange", sync);

    // Android share target: /trips?title=…&text=…&url=…
    const q = new URLSearchParams(window.location.search);
    const text = [q.get("title"), q.get("text"), q.get("url")].filter(Boolean).join(" ").trim();
    if (text) {
      setShared(text);
      history.replaceState(null, "", window.location.pathname + window.location.hash);
      listTrips().then((t) => {
        if (t.length === 1 && !window.location.hash) window.location.hash = `/trip/${t[0].id}`;
      });
    }
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  const go = useCallback((hash: string, replace = false) => {
    const url = `${window.location.pathname}${hash ? `#${hash}` : ""}`;
    if (replace) history.replaceState(null, "", url);
    else history.pushState(null, "", url);
    setRoute(parse(hash ? `#${hash}` : ""));
    if (!replace) window.scrollTo({ top: 0 });
  }, []);

  if (!route) return <div className="h-40 animate-pulse rounded-2xl bg-cream" />;
  if (route.view === "list") return <TripList go={go} shareBanner={!!shared} />;
  return <TripView key={route.id} id={route.id} tab={route.tab} day={route.day} go={go} sharedText={shared} clearShared={() => setShared(undefined)} />;
}
