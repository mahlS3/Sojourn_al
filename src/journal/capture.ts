/**
 * Paste box and quick note (section 6.1). Every paste is kept as a raw link
 * plus the traveller's own words, so a blocked preview never loses anything.
 */
import { db, patch } from "./db";
import { findUrls, isShortMapsLink, linkKind, parseGoogleMapsUrl } from "./links";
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
  const p = await fetchPreview(url);
  if (!p || p.failed) return;
  const current = await db().items.get(item.id);
  if (!current) return;
  await patch("items", item.id, {
    preview: { url: p.url, title: p.title, description: p.description, image: p.image, siteName: p.siteName },
    ...(useTitle && p.title && current.title === item.title ? { title: p.title.slice(0, 120) } : {}),
  });
}
