/**
 * "Import saved posts": reads the download Instagram or TikTok gives you
 * (Download your information / Download your data) and finds the saved posts,
 * grouped the way you saved them. Nothing leaves the phone while reading.
 */
import { unzipSync, strFromU8 } from "fflate";

export type ImportLink = { url: string; who: string | null; savedAt: number | null };
export type ImportGroup = { key: string; name: string; source: "instagram" | "tiktok"; links: ImportLink[] };

const IG_POST = /https?:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(?:p|reel|reels|tv)\/[\w-]+\/?/gi;
const TT_VIDEO = /https?:\/\/(?:www\.|m\.)?tiktok(?:v)?\.com\/(?:@[\w.-]+\/video\/\d+|share\/video\/\d+|v\/\d+)[^\s"'<>]*/gi;

/** Files worth reading inside the download; photos and videos are skipped. */
export function isUsefulName(name: string) {
  const n = name.toLowerCase();
  if (!/\.(json|html?|txt)$/.test(n)) return false;
  return /saved|collection|favou?rite|user_data/.test(n);
}

export function normaliseUrl(url: string) {
  const u = url.replace(/[).,;]+$/, "");
  const ig = /instagram\.com\/(?:[\w.]+\/)?(p|reel|reels|tv)\/([\w-]+)/i.exec(u);
  if (ig) return `https://www.instagram.com/${ig[1].toLowerCase() === "reels" ? "reel" : ig[1].toLowerCase()}/${ig[2]}/`;
  return u;
}

function walk(v: unknown, visit: (o: Record<string, unknown>) => void) {
  if (Array.isArray(v)) v.forEach((x) => walk(x, visit));
  else if (v && typeof v === "object") {
    visit(v as Record<string, unknown>);
    Object.values(v).forEach((x) => walk(x, visit));
  }
}

function linksIn(v: unknown, re: RegExp): string[] {
  const text = typeof v === "string" ? v : JSON.stringify(v);
  return [...new Set((text.match(re) ?? []).map(normaliseUrl))];
}

function timeIn(v: unknown): number | null {
  let t: number | null = null;
  walk(v, (o) => {
    if (t == null && typeof o.timestamp === "number" && o.timestamp > 0) t = o.timestamp * 1000;
  });
  return t;
}

function nameIn(o: Record<string, unknown>): string | null {
  const smd = o.string_map_data as Record<string, { value?: string }> | undefined;
  const v = smd?.Name?.value ?? (o.label_values as { label?: string; value?: string }[] | undefined)?.find((l) => l.label === "Name")?.value;
  return typeof v === "string" && v.trim() ? v.trim() : null;
}

type Acc = Map<string, ImportGroup>;

function add(acc: Acc, key: string, name: string, source: ImportGroup["source"], link: ImportLink) {
  const g = acc.get(key) ?? { key, name, source, links: [] };
  if (!g.links.some((l) => l.url === link.url)) g.links.push(link);
  acc.set(key, g);
}

/** Instagram's saved_collections.json lists a "Collection" row, then its posts. */
function readIgCollections(data: unknown, acc: Acc) {
  const rows = (data as Record<string, unknown>)?.saved_saved_collections;
  if (!Array.isArray(rows)) return false;
  let current = "Instagram collection";
  for (const row of rows as Record<string, unknown>[]) {
    const urls = linksIn(row, IG_POST);
    if (!urls.length && (row.title === "Collection" || nameIn(row))) {
      current = nameIn(row) ?? current;
      continue;
    }
    const who = typeof row.title === "string" && row.title !== "Collection" ? row.title : null;
    for (const url of urls) add(acc, `ig:${current}`, current, "instagram", { url, who, savedAt: timeIn(row) });
  }
  return true;
}

function readIgSaved(data: unknown, acc: Acc) {
  const rows = (data as Record<string, unknown>)?.saved_saved_media;
  if (!Array.isArray(rows)) return false;
  for (const row of rows as Record<string, unknown>[]) {
    const who = typeof row.title === "string" ? row.title : null;
    for (const url of linksIn(row, IG_POST)) add(acc, "ig:*", "Instagram saved posts", "instagram", { url, who, savedAt: timeIn(row) });
  }
  return true;
}

function readTikTok(data: unknown, acc: Acc) {
  let found = false;
  walk(data, (o) => {
    const list = o.FavoriteVideoList ?? o.favoriteVideoList;
    if (!Array.isArray(list)) return;
    found = true;
    for (const row of list as Record<string, unknown>[]) {
      const link = typeof row.Link === "string" ? row.Link : typeof row.link === "string" ? row.link : null;
      if (!link) continue;
      const when = typeof row.Date === "string" ? Date.parse(row.Date.replace(" ", "T") + "Z") : NaN;
      add(acc, "tt:*", "TikTok favourites", "tiktok", { url: normaliseUrl(link), who: null, savedAt: Number.isFinite(when) ? when : null });
    }
  });
  return found;
}

/** Reads every file of the download. Returns the groups, biggest first. */
export function readExportFiles(files: { name: string; text: string }[]): ImportGroup[] {
  const acc: Acc = new Map();
  const loose: { name: string; text: string }[] = [];
  for (const f of files) {
    let data: unknown = null;
    if (/\.json$/i.test(f.name)) {
      try {
        data = JSON.parse(f.text);
      } catch {
        data = null;
      }
    }
    const handled = data != null && (readIgCollections(data, acc) || readIgSaved(data, acc) || readTikTok(data, acc));
    if (!handled) loose.push(f);
  }
  // Anything else (the HTML or text versions): pick out the post links.
  for (const f of loose) {
    const favourites = /favou?rite/i.test(f.name);
    for (const url of linksIn(f.text, IG_POST)) add(acc, "ig:*", "Instagram saved posts", "instagram", { url, who: null, savedAt: null });
    if (favourites || /saved|user_data/i.test(f.name)) {
      for (const url of linksIn(f.text, TT_VIDEO)) add(acc, "tt:*", "TikTok favourites", "tiktok", { url, who: null, savedAt: null });
    }
  }
  // A post in a collection also shows in "all saved posts": keep it once.
  const all = acc.get("ig:*");
  if (all) {
    const inCollections = new Set([...acc.values()].filter((g) => g.key !== "ig:*" && g.source === "instagram").flatMap((g) => g.links.map((l) => l.url)));
    all.links = all.links.filter((l) => !inCollections.has(l.url));
    if (inCollections.size) all.name = "Saved, not in a collection";
    if (!all.links.length) acc.delete("ig:*");
  }
  return [...acc.values()].sort((a, b) => b.links.length - a.links.length);
}

/** Opens what the traveller picked: the .zip itself, or files taken out of it. */
export async function readImportFile(file: File): Promise<{ name: string; text: string }[]> {
  const buf = new Uint8Array(await file.arrayBuffer());
  const isZip = buf[0] === 0x50 && buf[1] === 0x4b;
  if (!isZip) return [{ name: file.name, text: new TextDecoder().decode(buf) }];
  const files = unzipSync(buf, { filter: (f) => isUsefulName(f.name) && f.originalSize < 50_000_000 });
  return Object.entries(files).map(([name, data]) => ({ name, text: strFromU8(data) }));
}
