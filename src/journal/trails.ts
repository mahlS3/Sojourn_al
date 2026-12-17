/**
 * Trails: a growing list of places you mean to go, in order. Each stop is a trip or a
 * bucket list, so bucket lists can be collected into a trail and given dates later.
 * Stored in the "routes" table (trip.routeId / trip.routeOrder), which kept its first name.
 */
import { countryByCode } from "./countries";
import { distanceMetres } from "./place-match";
import { daysInclusive } from "./time";
import { patch } from "./db";
import { createRoute, setTripRoute } from "./routes";
import { searchPlaces } from "./services";
import { createTrip, guessTimeZone } from "./trip";
import type { Trip, TripDestination } from "./types";

export { routeTrips as trailStops, moveInRoute as moveInTrail, setTripRoute as setTripTrail, routeSpan as trailSpan } from "./routes";

export function createTrail(title: string, tripIds: string[] = []) {
  return createRoute(title.trim() || "My trail", tripIds);
}

/** Where a new trip or stop is headed: the country's centre until the city is found. */
export function roughDestination(countryCode: string | null, place: string): TripDestination | null {
  const c = countryByCode(countryCode);
  if (!c || c.lat == null || c.lng == null) return null;
  return { name: place.trim() || c.name, lat: c.lat, lng: c.lng, country: c.name, countryCode: c.code };
}

/** Looks the city up (when online) and pins the trip to it, keeping to the chosen country. */
export async function refineDestination(trip: Trip, countryCode: string | null, place: string) {
  const name = place.trim();
  if (!name) return;
  const c = countryByCode(countryCode);
  const hits = (await searchPlaces(c ? `${name}, ${c.name}` : name)) ?? [];
  const hit = hits.find((h) => !c || h.countryCode === c.code);
  if (!hit) return;
  await patch("trips", trip.id, {
    destination: { name: hit.name, lat: hit.lat, lng: hit.lng, country: hit.country, countryCode: hit.countryCode },
  });
}

/** Starts a trip or bucket list for a country (and city), with its time zone and currency. */
export async function startTrip(input: {
  countryCode: string | null;
  place: string;
  startDate?: string;
  endDate?: string;
  timeZone?: string;
  homeTimeZone?: string;
  currency?: string;
  trailId?: string | null;
}): Promise<Trip> {
  const c = countryByCode(input.countryCode);
  const trip = await createTrip({
    title: input.place.trim() || c?.name || "Untitled trip",
    startDate: input.startDate ?? "",
    endDate: input.endDate ?? "",
    timeZone: input.timeZone ?? c?.zone ?? guessTimeZone(),
    homeTimeZone: input.homeTimeZone ?? guessTimeZone(),
    currency: input.currency ?? c?.currency ?? "USD",
    destination: roughDestination(input.countryCode, input.place),
  });
  if (input.trailId) await setTripRoute(trip.id, input.trailId);
  void refineDestination(trip, input.countryCode, input.place).catch(() => undefined);
  return trip;
}


/** Words for the gap between two dated places on a trail. */
export function gapWords(gap: number | null): string | null {
  if (gap == null) return null;
  if (gap === -1) return "same day";
  if (gap === 0) return "next day";
  if (gap > 0) return `${gap} free day${gap > 1 ? "s" : ""} between`;
  const n = -gap - 1;
  return `dates overlap by ${n} day${n > 1 ? "s" : ""}`;
}

/**
 * What lies between two places on a trail: how far apart they are, and for dated trips
 * whether there are free days between them or the dates overlap.
 */
export function legBetween(a: Trip, b: Trip): { km: number | null; gapDays: number | null } {
  const km =
    a.destination && b.destination ? Math.round(distanceMetres(a.destination, b.destination) / 1000) : null;
  // -1 = b starts the day a ends; 0 = the next day; above 0 = free days between; below -1 = the dates overlap.
  const gapDays = a.endDate && b.startDate ? daysInclusive(a.endDate, b.startDate) - 2 : null;
  return { km, gapDays };
}
