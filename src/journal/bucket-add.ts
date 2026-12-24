/**
 * The bucket list's one add box (Mahlet, 24 Dec): type a place, an idea, or paste a link.
 * "bungee jump in Kyoto" tags the idea to Kyoto. A place gets its own bucket list, with its
 * currency and time zone filled in from the country. Ideas with no place go in Someday.
 */
import { fetchPreview } from "./capture";
import { countryByCode } from "./countries";
import { db } from "./db";
import { findUrls } from "./links";
import type { PlaceHit } from "./services";
import { addItem, createTrip, guessTimeZone, isBucketList } from "./trip";
import type { Item, Trip } from "./types";

export const SOMEDAY = "Someday";
/** The old name of the no-place list, from the quicker save (23 Dec). */
const OLD_SOMEDAY = "Saved for later";

export type Parsed = { url: string | null; what: string; where: string | null };

/** Splits "bungee jump in Kyoto" into the idea and the place words. A link is kept apart. */
export function parseAdd(text: string): Parsed {
  const url = findUrls(text)[0] ?? null;
  const rest = (url ? text.replace(url, " ") : text).replace(/\s+/g, " ").trim();
  const m = rest.match(/^(.+?)\s*(?:\s(?:in|at|near)\s|,\s*)([^,]+?)\s*$/i);
  if (m && m[1].trim().length >= 2 && m[2].trim().length >= 2) return { url, what: m[1].trim(), where: m[2].trim() };
  return { url, what: rest, where: null };
}

/** The flag for a country code, from the country list (empty when unknown). */
export function flagOf(code: string | null | undefined) {
  return countryByCode(code)?.flag ?? "";
}

export function isSomeday(t: Pick<Trip, "title" | "startDate" | "endDate">) {
  return isBucketList(t) && (t.title === SOMEDAY || t.title === OLD_SOMEDAY);
}

const same = (a?: string | null, b?: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

async function bucketTrips() {
  return (await db().trips.toArray()).filter((t) => !t.deleted && isBucketList(t));
}

/** The list for ideas with no place, made the first time it's needed. */
export async function somedayList(): Promise<Trip> {
  const found = (await bucketTrips()).find(isSomeday);
  if (found) return found;
  const here = guessTimeZone();
  return createTrip({ title: SOMEDAY, startDate: "", endDate: "", timeZone: here, homeTimeZone: here });
}

/** The bucket list for a place, made if needed, with the country's currency and time zone. */
export async function listForPlace(hit: PlaceHit): Promise<{ trip: Trip; made: boolean }> {
  const found = (await bucketTrips()).find(
    (t) => (same(t.destination?.name, hit.name) && (t.destination?.countryCode ?? null) === (hit.countryCode ?? null)) || (!t.destination && same(t.title, hit.name)),
  );
  if (found) return { trip: found, made: false };
  const c = countryByCode(hit.countryCode);
  const here = guessTimeZone();
  const trip = await createTrip({
    title: hit.name,
    startDate: "",
    endDate: "",
    timeZone: c?.zone ?? here,
    homeTimeZone: here,
    currency: c?.currency ?? "USD",
    destination: { name: hit.name, lat: hit.lat, lng: hit.lng, country: hit.country, countryCode: hit.countryCode },
  });
  return { trip, made: true };
}

/** Adds an idea (and its link, with the post's picture when the site gives one). */
export async function addIdea(p: { what: string; url: string | null; where: PlaceHit | null }): Promise<{ trip: Trip; item: Item }> {
  const trip = p.where ? (await listForPlace(p.where)).trip : await somedayList();
  const preview = p.url ? await fetchPreview(p.url) : null;
  const title = p.what || preview?.title?.trim() || p.url || "Idea";
  const item = await addItem(trip.id, null, {
    title: title.slice(0, 140),
    url: p.url,
    preview: preview && !preview.failed ? { url: preview.url, title: preview.title, description: preview.description, image: preview.image, siteName: preview.siteName } : null,
  });
  return { trip, item };
}
