/**
 * Paste box helpers: find links in pasted text and read places out of
 * Google Maps links.
 */

export type LinkKind = "instagram" | "tiktok" | "google_maps" | "youtube" | "web";

export function findUrls(text: string): string[] {
  const out: string[] = [];
  const re = /\bhttps?:\/\/[^\s<>"'`]+/gi;
  for (const m of text.matchAll(re)) {
    const u = m[0].replace(/[).,!?;:\]]+$/, "");
    try {
      out.push(new URL(u).toString());
    } catch {
      /* not a URL */
    }
  }
  return [...new Set(out)];
}

export function linkKind(url: string): LinkKind {
  let host = "";
  let path = "";
  try {
    const u = new URL(url);
    host = u.hostname.toLowerCase().replace(/^www\./, "");
    path = u.pathname;
  } catch {
    return "web";
  }
  if (host.endsWith("instagram.com")) return "instagram";
  if (host.endsWith("tiktok.com")) return "tiktok";
  if (host === "youtu.be" || host.endsWith("youtube.com")) return "youtube";
  if (
    host === "maps.app.goo.gl" ||
    (host === "goo.gl" && path.startsWith("/maps")) ||
    host === "maps.google.com" ||
    ((host.startsWith("google.") || host.includes(".google.")) && path.startsWith("/maps")) ||
    (host === "google.com" && path.startsWith("/maps"))
  )
    return "google_maps";
  return "web";
}

export function isShortMapsLink(url: string): boolean {
  try {
    const u = new URL(url);
    return u.hostname === "maps.app.goo.gl" || (u.hostname === "goo.gl" && u.pathname.startsWith("/maps"));
  } catch {
    return false;
  }
}

export type MapsPlace = {
  name: string | null;
  lat: number | null;
  lng: number | null;
};

function num(s: string | undefined | null): number | null {
  if (s == null) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function validLatLng(lat: number | null, lng: number | null) {
  return lat != null && lng != null && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
}

/**
 * Reads a place name and coordinates from a full Google Maps URL, e.g.
 *   https://www.google.com/maps/place/Warehouse+30/@13.7256,100.5135,17z/data=...!3d13.7259!4d100.5144
 *   https://maps.google.com/?q=13.7563,100.5018
 *   https://www.google.com/maps/search/?api=1&query=Lumpini+Park
 * Short links (maps.app.goo.gl) must be expanded on the server first.
 */
export function parseGoogleMapsUrl(url: string): MapsPlace | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (linkKind(url) !== "google_maps") return null;

  let name: string | null = null;
  let lat: number | null = null;
  let lng: number | null = null;

  const decoded = decodeURIComponent(u.pathname.replace(/\+/g, " "));
  const placeName = /\/maps\/place\/([^/]+)/.exec(decoded);
  if (placeName) name = placeName[1].trim();

  // Exact pin: !3d<lat>!4d<lng> (more accurate than the @ viewport)
  const pin = /!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/.exec(url);
  if (pin) {
    lat = num(pin[1]);
    lng = num(pin[2]);
  }
  if (!validLatLng(lat, lng)) {
    const at = /@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/.exec(decoded);
    if (at) {
      lat = num(at[1]);
      lng = num(at[2]);
    }
  }

  const q = u.searchParams.get("q") ?? u.searchParams.get("query") ?? u.searchParams.get("ll");
  if (q) {
    const coords = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/.exec(q);
    if (coords && !validLatLng(lat, lng)) {
      lat = num(coords[1]);
      lng = num(coords[2]);
    } else if (!coords && !name) {
      name = q.trim();
    }
  }

  if (!validLatLng(lat, lng)) {
    lat = null;
    lng = null;
  }
  if (!name && lat == null) return null;
  return { name, lat, lng };
}

export function googleMapsLinkFor(place: {
  name?: string | null;
  lat?: number | null;
  lng?: number | null;
  googleMapsUrl?: string | null;
}): string | null {
  if (place.googleMapsUrl) return place.googleMapsUrl;
  if (place.lat != null && place.lng != null)
    return `https://www.google.com/maps/search/?api=1&query=${place.lat},${place.lng}`;
  if (place.name)
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name)}`;
  return null;
}
