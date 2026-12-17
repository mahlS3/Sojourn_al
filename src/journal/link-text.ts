/**
 * Tidies the words a link preview brings back. Instagram and TikTok send their
 * captions with emoji written as codes (&#x1f4cd;) and pack the account name,
 * likes and caption into one long title.
 */

export function decodeEntities(s: string): string {
  let out = s;
  // Some pages encode twice ("&amp;#x1f631;"), so undo &amp; first.
  for (let i = 0; i < 2 && out.includes("&amp;"); i++) out = out.replace(/&amp;/g, "&");
  return out
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#x([0-9a-f]{1,6});/gi, (m, h) => safeChar(parseInt(h, 16), m))
    .replace(/&#(\d{1,7});/g, (m, n) => safeChar(Number(n), m))
    .trim();
}

function safeChar(code: number, fallback: string) {
  try {
    return String.fromCodePoint(code);
  } catch {
    return fallback;
  }
}

const SOCIAL_TITLE = /^(.{1,80}?) on (Instagram|TikTok|Facebook|Threads)\s*:\s*["“]?([\s\S]*?)["”]?\s*$/;
const LIKES_PREFIX = /^[\d.,]+[KkMm]?\s+likes?,\s*[\d.,]+[KkMm]?\s+comments?\s*-\s*[^:]{1,100}:\s*/;

export type PreviewText = { title: string | null; description: string | null };

/** Short title ("STAY HUNAN on Instagram") and the caption on its own. */
export function tidyPreviewText(title: string | null, description: string | null): PreviewText {
  let t = title ? decodeEntities(title) : null;
  let d = description ? decodeEntities(description) : null;
  if (d) d = d.replace(LIKES_PREFIX, "").replace(/^["“]|["”]\.?$/g, "").trim() || null;
  const m = t ? SOCIAL_TITLE.exec(t) : null;
  if (m) {
    const caption = m[3].trim();
    t = `${m[1].trim()} on ${m[2]}`;
    // Keep whichever copy of the caption is longer; titles are often cut short.
    if (caption && (!d || caption.length > d.length)) d = caption;
  }
  if (d && t && d === t) d = null;
  return { title: t, description: d };
}
