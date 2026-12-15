/**
 * Paste box and quick note (section 6.1). Every paste is kept as a raw link
 * plus the traveller's own words, so a blocked preview never loses anything.
 */
import { db, patch } from "./db";
import { findUrls, isShortMapsLink, linkKind, parseGoogleMapsUrl } from "./links";
import { distanceMetres } from "./place-match";
import { searchPlaces } from "./services";
import { tidyPreviewText } from "./link-text";
import { guessPlace } from "./text-ideas";
import { addItem, addPlace } from "./trip";
import type { Item, LinkPreview } from "./types";

export async function fetchPreview(url: string): Promise<(LinkPreview & { failed?: boolean }) | null> {
  try {
    const res = await fetch(`/api/link-preview?url=${encodeURIComponent(url)}`);
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null; // offline: the raw link stays
  }
}

/** Turns pasted text into inbox (or day) items. Returns the new items. */
export async function capturePaste(tripId: string, dayId: string | null, text: string): Promise<Item[]> {
  const urls = findUrls(text);
  const note = urls.reduce((t, u) => t.replace(u, ""), text).replace(/\s+/g, " ").trim();
  const out: Item[] = [];

  if (!urls.length) {
    if (!note) return out;
    out.push(await addItem(tripId, dayId, { title: note.slice(0, 120), note: note.length > 120 ? note : "", type: "note" }));
    return out;
  }

  for (const url of urls) {
    const kind = linkKind(url);
    const label =
      kind === "instagram" ? "Instagram save" : kind === "tiktok" ? "TikTok save" : kind === "google_maps" ? "Place" : "Link";
    const item = await addItem(tripId, dayId, {
      title: note ? note.slice(0, 120) : label,
      note: note.length > 120 ? note : "",
      type: kind === "google_maps" ? "place" : "link",
      url,
    });
    out.push(item);
    // Fill in details in the background; failures leave the raw link.
    void enrich(item, url, kind === "google_maps", !note);
  }
  return out;
}

async function enrich(item: Item, url: string, isMaps: boolean, useTitle: boolean) {
  let finalUrl = url;
  if (isMaps) {
    let place = parseGoogleMapsUrl(url);
    if (!place && isShortMapsLink(url)) {
      const p = await fetchPreview(url);
      if (p?.url) {
        finalUrl = p.url;
        place = parseGoogleMapsUrl(p.url);
      }
    }
    if (place) {
      const pl = await addPlace(item.tripId, {
        name: place.name ?? "Pinned place",
        lat: place.lat,
        lng: place.lng,
        googleMapsUrl: url,
        sourceUrl: finalUrl,
      });
      await patch("items", item.id, {
        placeId: pl.id,
        ...(useTitle && place.name ? { title: place.name } : {}),
      });
    }
    return;
  }
  const fetched = await fetchPreview(url);
  if (!fetched || fetched.failed) return;
  const p = { ...fetched, ...tidyPreviewText(fetched.title, fetched.description) };
  const current = await db().items.get(item.id);
  if (!current) return;
  await patch("items", item.id, {
    preview: { url: p.url, title: p.title, description: p.description, image: p.image, siteName: p.siteName },
    ...(useTitle && p.title && current.title === item.title ? { title: p.title.slice(0, 120) } : {}),
  });
  await pinFromCaption(item, p.title, p.description, url);
}

/**
 * Reads a place out of a saved post's caption ("📍 Belém Tower, Lisbon") and
 * pins it, preferring a match near the trip's destination. Nothing is pinned
 * when the caption doesn't name a place.
 */
export async function pinFromCaption(item: Item, title: string | null, description: string | null, url: string) {
  const guess = guessPlace(title, description);
  if (!guess) return null;
  const [current, trip] = await Promise.all([db().items.get(item.id), db().trips.get(item.tripId)]);
  if (!current || current.placeId) return null;
  const dest = trip?.destination;
  const parts = guess.split(/\s*,\s*/);
  const tries = [...new Set([guess, parts.length > 2 ? `${parts[0]}, ${parts.at(-1)}` : "", parts[0]].filter(Boolean))];
  let hit = null;
  for (const q of tries) {
    const hits = (await searchPlaces(q)) ?? [];
    // Near the trip, or anywhere in its country: a country's centre can be far
    // from the place (China's middle is 700 km from Zhangjiajie).
    hit = dest
      ? (hits.find((h) => (dest.countryCode && h.countryCode === dest.countryCode) || distanceMetres(dest, h) < 300_000) ?? null)
      : (hits[0] ?? null);
    if (hit) break;
  }
  if (!hit) return null;
  const pl = await addPlace(item.tripId, { name: hit.name, lat: hit.lat, lng: hit.lng, sourceUrl: url });
  await patch("items", item.id, { placeId: pl.id });
  return pl;
}

/**
 * Saves made before captions were tidied kept emoji codes and the whole
 * caption in the title. Tidies them once and tries to pin their place.
 */
export async function repairLinkTitles() {
  const items = await db().items.toArray();
  for (const it of items) {
    const pv = it.preview;
    if (!pv?.title || !(/&#|&amp;/.test(pv.title + (pv.description ?? "") + it.title) || / on (Instagram|TikTok)\s*:/.test(pv.title))) continue;
    const tidy = tidyPreviewText(pv.title, pv.description);
    const oldTitle = tidyPreviewText(it.title, null).title;
    const titleWasPreview = it.title === pv.title.slice(0, 120) || it.title === pv.title;
    await patch("items", it.id, {
      preview: { ...pv, title: tidy.title, description: tidy.description },
      title: (titleWasPreview ? tidy.title : oldTitle)?.slice(0, 120) ?? it.title,
    });
    if (!it.placeId && it.url) await pinFromCaption(it, tidy.title, tidy.description, it.url);
  }
}

/**
 * Adds imported saves to a bucket list as plain links straight away, then fills
 * in their titles, pictures and places two at a time, so a few hundred posts
 * don't all ask Instagram at once. Links already in the list are skipped.
 */
export async function importLinks(
  tripId: string,
  links: { url: string; who: string | null; source: "instagram" | "tiktok" }[],
  onProgress?: (done: number, total: number) => void,
): Promise<number> {
  const have = new Set((await db().items.where("tripId").equals(tripId).toArray()).map((i) => i.url).filter(Boolean));
  const fresh = links.filter((l) => !have.has(l.url));
  const made: Item[] = [];
  for (const l of fresh) {
    const site = l.source === "instagram" ? "Instagram" : "TikTok";
    made.push(
      await addItem(tripId, null, {
        title: l.who ? `${l.who} on ${site}` : `${site} save`,
        type: "link",
        url: l.url,
        tags: ["imported"],
      }),
    );
  }
  let done = 0;
  onProgress?.(0, made.length);
  const queue = [...made];
  const worker = async () => {
    for (let it = queue.shift(); it; it = queue.shift()) {
      await enrich(it, it.url ?? "", false, true).catch(() => {});
      onProgress?.(++done, made.length);
    }
  };
  void Promise.all([worker(), worker()]);
  return made.length;
}
