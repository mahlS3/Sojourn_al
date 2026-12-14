import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

/**
 * Link previews for the capture paste box (section 6.1): fetch a page and read its Open Graph tags.
 * Instagram and TikTok often block this, so the app always keeps the raw link and the user's note too.
 * Only public http(s) addresses are fetched, so the server can't be pointed at private networks.
 */

const MAX_BYTES = 600_000;
const TIMEOUT_MS = 6000;

function privateIp(ip: string): boolean {
  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 || a === 10 || a === 127 || (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 198 && (b === 18 || b === 19)) || a >= 224
    );
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith("::ffff:")) return privateIp(v6.slice(7));
  return v6 === "::" || v6 === "::1" || v6.startsWith("fc") || v6.startsWith("fd") || v6.startsWith("fe8") || v6.startsWith("fe9") || v6.startsWith("fea") || v6.startsWith("feb") || v6.startsWith("ff");
}

async function safeUrl(raw: string): Promise<URL | null> {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  if (u.username || u.password) return null;
  if (u.port && u.port !== "80" && u.port !== "443") return null;
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) return null;
  try {
    const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
    if (!addrs.length || addrs.some((a) => privateIp(a.address))) return null;
  } catch {
    return null;
  }
  return u;
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .trim();
}

function meta(html: string, keys: string[]): string | undefined {
  for (const key of keys) {
    const re = new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*>`, "i");
    const tag = re.exec(html)?.[0];
    const content = tag && /content=["']([^"']*)["']/i.exec(tag)?.[1];
    if (content) return decodeEntities(content);
  }
  return undefined;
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
    total += value.length;
  }
  reader.cancel().catch(() => {});
  return new TextDecoder("utf-8", { fatal: false }).decode(Buffer.concat(chunks));
}

export async function GET(request: Request) {
  const target = new URL(request.url).searchParams.get("url") ?? "";
  let url = await safeUrl(target);
  if (!url) return Response.json({ error: "That link can't be previewed." }, { status: 400 });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    let res: Response | null = null;
    for (let hop = 0; hop < 5; hop++) {
      res = await fetch(url, {
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "user-agent": "Mozilla/5.0 (compatible; SojournalLinkPreview/1.0)",
          accept: "text/html,application/xhtml+xml",
          "accept-language": "en",
        },
      });
      const loc = res.status >= 300 && res.status < 400 ? res.headers.get("location") : null;
      if (!loc) break;
      const next = await safeUrl(new URL(loc, url).toString());
      if (!next) return Response.json({ url: url.toString(), finalUrl: url.toString() });
      url = next;
    }
    if (!res || !res.ok || !(res.headers.get("content-type") ?? "").includes("html")) {
      return Response.json({ url: target, finalUrl: url.toString() });
    }
    const html = await readCapped(res);
    const title = meta(html, ["og:title", "twitter:title"]) ?? (/<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ? decodeEntities(/<title[^>]*>([^<]*)<\/title>/i.exec(html)![1]) : undefined);
    let image = meta(html, ["og:image", "og:image:url", "twitter:image"]);
    if (image) {
      try {
        image = new URL(image, url).toString();
        if (!image.startsWith("https://")) image = undefined;
      } catch {
        image = undefined;
      }
    }
    return Response.json(
      {
        url: target,
        finalUrl: url.toString(),
        title: title?.slice(0, 200),
        description: meta(html, ["og:description", "description", "twitter:description"])?.slice(0, 400),
        image,
        siteName: meta(html, ["og:site_name"]),
      },
      { headers: { "cache-control": "public, max-age=3600" } },
    );
  } catch {
    return Response.json({ url: target, finalUrl: url.toString() });
  } finally {
    clearTimeout(timer);
  }
}
