/** Spotting links in pasted text, and turning Google Maps links into places (section 6.1). */

export function findUrl(text: string): string | null {
  const m = /https?:\/\/[^\s<>"']+/i.exec(text);
  return m ? m[0].replace(/[),.;!?]+$/, "") : null;
}

export type LinkKind = "maps" | "instagram" | "tiktok" | "youtube" | "booking" | "web";

export function linkKind(url: string): LinkKind {
  let host = "";
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "web";
  }
  if (/(^|\.)google\.[a-z.]+$/.test(host) && url.includes("/maps")) return "maps";
  if (host === "maps.app.goo.gl" || host === "goo.gl" || host === "maps.google.com") return "maps";
  if (host.endsWith("instagram.com")) return "instagram";
  if (host.endsWith("tiktok.com")) return "tiktok";
  if (host.endsWith("youtube.com") || host === "youtu.be") return "youtube";
  if (/(booking|agoda|airbnb|expedia|klook|getyourguide|trip)\.com$/.test(host) || host.endsWith("12go.asia")) return "booking";
  return "web";
}

export interface MapsPlace {
  name?: string;
  lat?: number;
  lng?: number;
}

/** Reads a place name and coordinates out of a full Google Maps URL. Short links need resolving first. */
export function parseGoogleMaps(url: string): MapsPlace | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  const out: MapsPlace = {};
  const path = decodeURIComponent(u.pathname);
  const placeName = /\/maps\/place\/([^/]+)/.exec(path);
  if (placeName) out.name = placeName[1].replace(/\+/g, " ").trim();

  // The pin itself: !3d{lat}!4d{lng}
  const pin = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(url);
  // The map's centre: /@lat,lng,zoom
  const at = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(path);
  const q = u.searchParams.get("q") ?? u.searchParams.get("query") ?? u.searchParams.get("destination") ?? u.searchParams.get("ll");
  const qCoords = q ? /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/.exec(q) : null;

  const pair = pin ?? qCoords ?? at;
  if (pair) {
    out.lat = Number(pair[1]);
    out.lng = Number(pair[2]);
  }
  if (!out.name && q && !qCoords) out.name = q.replace(/\+/g, " ").trim();
  return out.name || out.lat != null ? out : null;
}

export function mapsLink(p: { name?: string; lat?: number; lng?: number; googleMapsUrl?: string }): string {
  if (p.googleMapsUrl) return p.googleMapsUrl;
  if (p.lat != null && p.lng != null) return `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name ?? "")}`;
}

export function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
