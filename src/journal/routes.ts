/** Routes: trips linked into one multi-city journey (Lisbon, then Porto, then Seville). */
import { db, patch, save, uuid } from "./db";
import type { Route, Trip } from "./types";

export async function createRoute(title: string, tripIds: string[] = []): Promise<Route> {
  const route = await save("routes", { id: uuid(), title: title.trim() || "My route", note: "" });
  for (const [i, id] of tripIds.entries()) await patch("trips", id, { routeId: route.id, routeOrder: i + 1 });
  return route;
}

export function routeTrips(trips: Trip[], routeId: string): Trip[] {
  return trips
    .filter((t) => !t.deleted && t.routeId === routeId)
    .sort((a, b) => (a.routeOrder ?? 99) - (b.routeOrder ?? 99) || (a.startDate || "~").localeCompare(b.startDate || "~"));
}

/** Adds a trip at the end of a route, or takes it out (routeId null). */
export async function setTripRoute(tripId: string, routeId: string | null) {
  if (!routeId) return patch("trips", tripId, { routeId: null, routeOrder: null });
  const all = await db().trips.toArray();
  const last = Math.max(0, ...routeTrips(all, routeId).filter((t) => t.id !== tripId).map((t) => t.routeOrder ?? 0));
  return patch("trips", tripId, { routeId, routeOrder: last + 1 });
}

/** Moves a trip one place earlier (-1) or later (+1) in its route. */
export async function moveInRoute(tripId: string, dir: -1 | 1) {
  const all = await db().trips.toArray();
  const me = all.find((t) => t.id === tripId);
  if (!me?.routeId) return;
  const list = routeTrips(all, me.routeId);
  const i = list.findIndex((t) => t.id === tripId);
  const j = i + dir;
  if (j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  for (const [k, t] of list.entries()) if (t.routeOrder !== k + 1) await patch("trips", t.id, { routeOrder: k + 1 });
}

/** The journey's span: first start date to last end date, when the trips have dates. */
export function routeSpan(trips: Trip[]): { start: string; end: string } | null {
  const dated = trips.filter((t) => t.startDate && t.endDate);
  if (!dated.length) return null;
  return {
    start: dated.map((t) => t.startDate).sort()[0],
    end: dated.map((t) => t.endDate).sort().at(-1)!,
  };
}
