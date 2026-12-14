/**
 * Link previews (section 6.1): fetches a pasted page's Open Graph tags on the
 * server. Instagram and TikTok often block this; the app always keeps the raw
 * link and the traveller's note as the fallback. Also expands short Google
 * Maps links so the app can read the place from them.
 *
 * Guarded against server-side request forgery: http(s) only, standard ports,
 * public addresses only (checked on every redirect), small timeouts and a size cap.
 */
import { lookup } from "node:dns/promises";
import net from "node:net";

const MAX_BYTES = 600_000;
const TIMEOUT_MS = 7000;
const MAX_REDIRECTS = 5;

function isPrivateIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  const v = ip.toLowerCase();
  if (v.startsWith("::ffff:")) return isPrivateIp(v.slice(7));
  return v === "::" || v === "::1" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe8") || v.startsWith("fe9") || v.startsWith("fea") || v.startsWith("feb");
}

async function assertPublic(url: URL) {
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("bad scheme");
  if (url.port && url.port !== "80" && url.port !== "443") throw new Error("bad port");
  if (url.username || url.password) throw new Error("credentials in url");
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) throw new Error("private host");
  const addrs = net.isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) throw new Error("private address");
}

function decodeEntities(s: string) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .trim();
}

function meta(html: string, keys: string[]): string | null {
  for (const key of keys) {
    const re1 = new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*content=["']([^"']*)["']`, "i");
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${key}["']`, "i");
    const m = re1.exec(html) ?? re2.exec(html);
    if (m?.[1]) return decodeEntities(m[1]);
  }
  return null;
}

async function readCapped(res: Response): Promise<string> {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (total < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done || !value) break;
    chunks.push(value);
    total += value.byteLength;
    // Open Graph tags live in <head>; stop once it's over.
    const tail = new TextDecoder().decode(value);
    if (/<\/head>/i.test(tail)) break;
  }
  reader.cancel().catch(() => {});
  const all = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    all.set(c, off);
    off += c.byteLength;
  }
  return new TextDecoder().decode(all);
}

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("url");
  if (!raw || raw.length > 2048) return Response.json({ error: "missing url" }, { status: 400 });

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return Response.json({ error: "bad url" }, { status: 400 });
  }

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    let res: Response | null = null;
    for (let i = 0; i <= MAX_REDIRECTS; i++) {
      await assertPublic(url);
      res = await fetch(url, {
        redirect: "manual",
        signal: ctrl.signal,
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; SojournalLinkPreview/1.0)",
          accept: "text/html,application/xhtml+xml",
          "accept-language": "en",
        },
      });
      const loc = res.headers.get("location");
      if (res.status >= 300 && res.status < 400 && loc) {
        url = new URL(loc, url);
        res.body?.cancel().catch(() => {});
        continue;
      }
      break;
    }
    if (!res) throw new Error("no response");

    const finalUrl = url.toString();
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.includes("html")) {
      res.body?.cancel().catch(() => {});
      return Response.json({ url: finalUrl, title: null, description: null, image: null, siteName: null });
    }
    const html = await readCapped(res);
    const title =
      meta(html, ["og:title", "twitter:title"]) ??
      (/<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ? decodeEntities(/<title[^>]*>([^<]*)<\/title>/i.exec(html)![1]) : null);
    let image = meta(html, ["og:image", "og:image:url", "twitter:image"]);
    if (image) {
      try {
        const img = new URL(image, finalUrl);
        image = img.protocol === "https:" ? img.toString() : null;
      } catch {
        image = null;
      }
    }
    return Response.json(
      {
        url: finalUrl,
        title: title?.slice(0, 300) ?? null,
        description: meta(html, ["og:description", "description", "twitter:description"])?.slice(0, 500) ?? null,
        image,
        siteName: meta(html, ["og:site_name"]),
      },
      { headers: { "cache-control": "private, max-age=3600" } },
    );
  } catch {
    return Response.json({ url: url.toString(), title: null, description: null, image: null, siteName: null, failed: true });
  } finally {
    clearTimeout(timer);
  }
}
