import { COUNTRIES } from "./countries";
import { decodeEntities, tidyPreviewText } from "./link-text";
import { guessPlace } from "./text-ideas";

/**
 * Reads a likely place out of a saved post, for the Saved place page (26 Dec mockup, frame 9:
 * "From the caption · Place found: Warehouse 30, Charoen Krung 30"). Pure, so it is unit-tested.
 *
 * In order: a pinned line (📍, "Location:"), "at X" / "in X" (both from guessPlace, which the
 * save flow already uses), then a known city or country named in the text, then a hashtag that
 * spells one (#bangkok). Returns null when nothing looks like a place.
 */
export function placeFromCaption(src: {
  title?: string | null;
  description?: string | null;
  note?: string | null;
}): string | null {
  const { title, description } = tidyPreviewText(src.title ?? null, src.description ?? null);
  // "STAY HUNAN on Instagram" names the account, not a place.
  const ownTitle = title && /\son (Instagram|TikTok|Facebook|Threads)$/.test(title) ? null : title;
  const note = src.note ? decodeEntities(src.note) : null;
  const texts = [description, ownTitle, note].filter((t): t is string => !!t && !!t.trim());
  if (!texts.length) return null;

  for (const t of texts) {
    const hit = guessPlace(null, t);
    if (hit && !isJustAnAccount(hit)) return hit;
  }
  const all = texts.join("\n");
  return knownName(all) ?? hashtagName(all);
}

/** "@someone" or a lone handle is not a place. */
function isJustAnAccount(s: string) {
  return /^@/.test(s) || (/^[a-z0-9_.]+$/.test(s) && /[_.\d]/.test(s));
}

// Words that are also country or capital names but usually mean something else in a caption.
const AMBIGUOUS = new Set(["Chad", "Jordan", "Georgia", "Male", "Victoria", "Turkey", "Nice", "Santiago", "Kingston", "Hamilton", "Valletta"]);

type Named = { name: string; country: string; city: boolean };
let named: Named[] | null = null;
function names(): Named[] {
  if (named) return named;
  const out: Named[] = [];
  for (const c of COUNTRIES) {
    if (c.capital && c.capital.length >= 4 && !AMBIGUOUS.has(c.capital))
      out.push({ name: c.capital, country: c.name, city: true });
    if (c.name.length >= 4 && !AMBIGUOUS.has(c.name)) out.push({ name: c.name, country: c.name, city: false });
  }
  // Longer names first, so "South Korea" wins over "Korea" and "Kuala Lumpur" is read whole.
  named = out.sort((a, b) => b.name.length - a.name.length);
  return named;
}

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A capital city or a country written out in the text, city first ("Lisbon, Portugal"). */
function knownName(text: string): string | null {
  const plain = text.replace(/#[\p{L}\p{N}_]+/gu, " ");
  let city: Named | null = null;
  let country: Named | null = null;
  for (const n of names()) {
    if (city && country) break;
    if (n.city ? city : country) continue;
    if (new RegExp(`(^|[^\\p{L}])${escape(n.name)}(?![\\p{L}])`, "u").test(plain)) {
      if (n.city) city = n;
      else country = n;
    }
  }
  if (city) return city.country === country?.name || !country ? withCountry(city) : city.name;
  return country?.name ?? null;
}

function withCountry(city: Named) {
  return city.name === city.country ? city.name : `${city.name}, ${city.country}`;
}

/** A hashtag that spells a capital or a country: #kualalumpur → Kuala Lumpur, Malaysia. */
function hashtagName(text: string): string | null {
  const tags = [...text.matchAll(/#([\p{L}\p{N}_]{4,})/gu)].map((m) => m[1].toLowerCase());
  if (!tags.length) return null;
  const squash = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  for (const tag of tags)
    for (const n of names()) if (squash(n.name) === tag) return n.city ? withCountry(n) : n.name;
  return null;
}

/** Instagram post or reel links (instagram.com, instagr.am). */
export function isInstagramUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const h = new URL(url).hostname.toLowerCase().replace(/^www\./, "");
    return h === "instagram.com" || h.endsWith(".instagram.com") || h === "instagr.am";
  } catch {
    return false;
  }
}

/** A short site name for "Open the link": the preview's site name, else the host without www. */
export function siteLabel(url: string, siteName?: string | null): string {
  if (siteName?.trim()) return siteName.trim();
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "the site";
  }
}

/**
 * The name a save goes by on the Saved list and its page (Mahlet's mockup, 26 Dec: "named for the
 * place"): its pinned place, else a place read from a saved post's caption, else its own title.
 * Only saved posts (a link with a preview) are read, so a typed idea keeps its own words.
 */
export function savedName(
  item: {
    title: string;
    url?: string | null;
    note?: string | null;
    preview?: { title: string | null; description: string | null } | null;
  },
  placeName?: string | null,
): { name: string; from: "place" | "caption" | "title"; captionPlace: string | null } {
  const captionPlace =
    item.url && item.preview
      ? placeFromCaption({ title: item.preview.title, description: item.preview.description, note: item.note })
      : null;
  if (placeName?.trim()) return { name: placeName.trim(), from: "place", captionPlace };
  if (captionPlace) return { name: captionPlace, from: "caption", captionPlace };
  return { name: item.title, from: "title", captionPlace };
}
