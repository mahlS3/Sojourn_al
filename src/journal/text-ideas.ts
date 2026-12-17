import { COUNTRIES } from "./countries";

/**
 * Reading text people paste: a list of places from a blog post or caption, and
 * a place name hidden in a reel's caption ("📍 Belém Tower, Lisbon").
 */

/** Splits a pasted list into separate ideas. One line, no list: returns []. */
export function ideasFromText(text: string): string[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) =>
      l
        .replace(/^\s*(?:[-*•·▪◦●○✔✓☐☑→>]+|\d{1,3}[.)\]:]|\(\d{1,3}\)|[a-z][.)])\s*/i, "")
        .replace(/\s+/g, " ")
        .trim(),
    )
    .filter((l) => l.length >= 2 && l.length <= 200 && !/^https?:\/\//i.test(l));
  return lines.length >= 2 ? [...new Set(lines)] : [];
}

const PIN = /(?:📍|📌|🗺️?|location\s*:|where\s*:|address\s*:)\s*([^\n#@|•]{2,80})/iu;
const AT = /\b(?:at|in|visiting)\s+((?:[A-Z][\p{L}'’.-]+)(?:\s+(?:[A-Z][\p{L}'’.-]+|de|da|do|del|la|le|of|the|di|du|von))*(?:,\s*[A-Z][\p{L}'’.-]+(?:\s+[A-Z][\p{L}'’.-]+)*)?)/u;

/**
 * Guesses a searchable place from a saved post's title and caption. Returns
 * null when nothing looks like a place; the traveller can still search by hand.
 */
export function guessPlace(title: string | null, description: string | null): string | null {
  const text = [description, title].filter(Boolean).join("\n");
  if (!text) return null;
  const pin = text.match(PIN);
  if (pin) return clean(pin[1]);
  const at = text.match(AT);
  if (at) return clean(at[1]);
  return null;
}

function clean(s: string) {
  let out = s
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
    .replace(/\s+/g, " ")
    // A caption runs on after the place: stop at a dash, a sentence end or "!".
    .split(/\s[—–-]\s|[!?¡¿]|\.\s/)[0];
  // "Zhangjiajie Grand Canyon, Hunan, China Forget ordinary sightseeing":
  // stop right after the first country named after a comma.
  for (const c of COUNTRIES) {
    const at = out.search(new RegExp(`,\\s*${c.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`));
    if (at >= 0) {
      out = out.slice(0, at + out.slice(at).indexOf(c.name) + c.name.length);
      break;
    }
  }
  out = out
    .replace(/[\s,.;:!-]+$/, "")
    .trim();
  return out.length >= 2 ? out : null;
}
