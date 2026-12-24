/**
 * The picture at the top of a trip (Mahlet, 24 Dec): a flat landscape like her mountain reference,
 * with a town or city in every scene, ending in light ground so it stands apart from the olive drawer.
 * Drawn for Sojournal as SVG, because free illustration packs need an account or a credit line and
 * don't come in the app's colours. One of three scenes is picked from the trip's place.
 */
import type { Trip } from "./types";

export type Scene = "mountains" | "city" | "coast";
export const GROUND = "#E7EAD8";

const COAST = /lisbon|porto|barcelona|nice|naples|amalfi|santorini|mykonos|dubrovnik|split|bali|phuket|krabi|zanzibar|cape town|rio|sydney|honolulu|miami|cancún|cancun|tulum|malibu|goa|maldives|havana|valletta|seychelles|mauritius|copacabana|algarve|positano|lagos/i;
const MOUNTAINS = /kyoto|chiang mai|kathmandu|pokhara|interlaken|zermatt|innsbruck|banff|queenstown|cusco|reykjav|tromsø|tromso|chamonix|lalibela|gondar|bhutan|thimphu|darjeeling|shimla|sapa|hallstatt|bled|patagonia|machu/i;
const MOUNTAIN_COUNTRIES = new Set(["CH", "AT", "NP", "BT", "IS", "NO", "NZ", "PE", "AD", "LI", "KG", "TJ"]);
const COAST_COUNTRIES = new Set(["MV", "SC", "MU", "FJ", "BS", "BB", "MT", "CV", "PF"]);

export function sceneFor(trip: Pick<Trip, "title"> & { destination?: Trip["destination"] }): Scene {
  const name = `${trip.destination?.name ?? ""} ${trip.title}`;
  const cc = trip.destination?.countryCode ?? "";
  if (COAST.test(name)) return "coast";
  if (MOUNTAINS.test(name)) return "mountains";
  if (MOUNTAIN_COUNTRIES.has(cc)) return "mountains";
  if (COAST_COUNTRIES.has(cc)) return "coast";
  return "city";
}

const W = 360;
const H = 420;
const rnd = (s: number) => {
  let x = s;
  return () => {
    x = (x * 16807) % 2147483647;
    return x / 2147483647;
  };
};
const f = (n: number) => n.toFixed(1);
const sky = (id: string, top: string, bot: string) =>
  `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`;
const peaks = (pts: number[][], fill: string) => `<path d="M0 ${H} L${pts.map((p) => p.join(" ")).join(" L")} L${W} ${H} Z" fill="${fill}"/>`;
const snow = (x: number, y: number, w: number) =>
  `<path d="M${x} ${y} L${f(x - w)} ${f(y + w * 0.9)} L${f(x - w * 0.45)} ${f(y + w * 0.7)} L${f(x - w * 0.15)} ${f(y + w * 1.05)} L${f(x + w * 0.25)} ${f(y + w * 0.65)} L${f(x + w * 0.6)} ${f(y + w * 0.95)} L${f(x + w)} ${f(y + w * 0.85)} Z" fill="#F4F7F8"/>`;
const pine = (x: number, base: number, h: number, fill: string) => {
  const w = h * 0.32;
  return `<path d="M${f(x)} ${f(base - h)} L${f(x - w * 0.55)} ${f(base - h * 0.55)} L${f(x - w * 0.3)} ${f(base - h * 0.55)} L${f(x - w)} ${f(base - h * 0.1)} L${f(x - w * 0.45)} ${f(base - h * 0.1)} L${f(x - w * 1.1)} ${base + 2} L${f(x + w * 1.1)} ${base + 2} L${f(x + w * 0.45)} ${f(base - h * 0.1)} L${f(x + w)} ${f(base - h * 0.1)} L${f(x + w * 0.3)} ${f(base - h * 0.55)} L${f(x + w * 0.55)} ${f(base - h * 0.55)} Z" fill="${fill}"/>`;
};
const forest = (seed: number, base: number, n: number, hmin: number, hmax: number, cols: string[]) => {
  const r = rnd(seed);
  let s = "";
  for (let i = 0; i < n; i++) s += pine(r() * W, base + r() * 10, hmin + r() * (hmax - hmin), cols[Math.floor(r() * cols.length)]);
  return s;
};
const sun = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const windows = (x: number, y: number, w: number, h: number, col: string, seed: number) => {
  const r = rnd(seed);
  let s = "";
  for (let yy = y + 6; yy < y + h - 6; yy += 9) for (let xx = x + 4; xx < x + w - 4; xx += 7) if (r() > 0.25) s += `<rect x="${f(xx)}" y="${f(yy)}" width="3" height="4" fill="${col}"/>`;
  return s;
};
const skyline = (seed: number, base: number, hmin: number, hmax: number, cols: string[], winCol: string, roof: string | null = null) => {
  const r = rnd(seed);
  let s = "";
  let x = -10;
  let i = 0;
  while (x < W) {
    const w = 16 + r() * 24;
    const h = hmin + r() * (hmax - hmin);
    const c = cols[Math.floor(r() * cols.length)];
    s += `<rect x="${f(x)}" y="${f(base - h)}" width="${f(w)}" height="${f(h + 60)}" fill="${c}"/>` + windows(x, base - h, w, h, winCol, seed + i);
    if (roof && r() > 0.4) s += `<path d="M${f(x - 3)} ${f(base - h)} L${f(x + w / 2)} ${f(base - h - 10)} L${f(x + w + 3)} ${f(base - h)} Z" fill="${roof}"/>`;
    if (!roof && r() > 0.8) s += `<rect x="${f(x + w / 2 - 1)}" y="${f(base - h - 14)}" width="2" height="14" fill="${c}"/>`;
    x += w + 1 + r() * 3;
    i++;
  }
  return s;
};
const houses = (seed: number, base: number) => {
  const r = rnd(seed);
  let s = "";
  let x = -20;
  while (x < W) {
    const w = 34 + r() * 24;
    const h = 24 + r() * 16;
    s += `<rect x="${f(x + 3)}" y="${f(base - h)}" width="${f(w - 6)}" height="${f(h + 40)}" fill="${r() > 0.5 ? "#F2EBDD" : "#E7DCC7"}"/><path d="M${f(x - 4)} ${f(base - h + 2)} Q ${f(x + w / 2)} ${f(base - h - 16)} ${f(x + w + 4)} ${f(base - h + 2)} L${f(x + w - 4)} ${f(base - h - 8)} L${f(x + 4)} ${f(base - h - 8)} Z" fill="#3E4B4A"/><rect x="${f(x + w * 0.3)}" y="${f(base - h + 8)}" width="${f(w * 0.4)}" height="6" fill="#C9B89A"/>`;
    x += w + 2;
  }
  return s;
};
const pagoda = (x: number, base: number, k: number, fill: string) => {
  let d = "";
  for (let i = 0; i < 5; i++) {
    const y = base - i * 20 * k;
    const w = (30 - i * 4.5) * k;
    d += `<rect x="${f(x - w * 0.5)}" y="${f(y - 14 * k)}" width="${f(w)}" height="${f(14 * k)}" fill="#E9DFCB"/><path d="M${f(x - w)} ${f(y - 12 * k)} Q ${x} ${f(y - 20 * k)} ${f(x + w)} ${f(y - 12 * k)} L${f(x + w * 0.75)} ${f(y - 16 * k)} L${f(x - w * 0.75)} ${f(y - 16 * k)} Z" fill="${fill}"/>`;
  }
  return d + `<rect x="${f(x - 1.5 * k)}" y="${f(base - 128 * k)}" width="${f(3 * k)}" height="${f(30 * k)}" fill="${fill}"/>`;
};
const church = (x: number, base: number, k: number) =>
  `<rect x="${f(x - 12 * k)}" y="${f(base - 70 * k)}" width="${f(24 * k)}" height="${f(70 * k)}" fill="#F2EBDD"/><path d="M${f(x - 14 * k)} ${f(base - 70 * k)} L${x} ${f(base - 118 * k)} L${f(x + 14 * k)} ${f(base - 70 * k)} Z" fill="#3E4B4A"/><rect x="${f(x - 4 * k)}" y="${f(base - 58 * k)}" width="${f(8 * k)}" height="${f(12 * k)}" fill="#C9B89A"/>`;
const stupa = (x: number, base: number, k: number, fill: string) =>
  `<path d="M${x} ${f(base - 90 * k)} L${f(x + 4 * k)} ${f(base - 62 * k)} Q ${f(x + 22 * k)} ${f(base - 50 * k)} ${f(x + 26 * k)} ${f(base - 30 * k)} L${f(x + 34 * k)} ${base} L${f(x - 34 * k)} ${base} L${f(x - 26 * k)} ${f(base - 30 * k)} Q ${f(x - 22 * k)} ${f(base - 50 * k)} ${f(x - 4 * k)} ${f(base - 62 * k)} Z" fill="${fill}"/>`;
const temple = (x: number, base: number, k: number, fill: string, trim: string) =>
  `<rect x="${f(x - 34 * k)}" y="${f(base - 26 * k)}" width="${f(68 * k)}" height="${f(26 * k)}" fill="${trim}"/><path d="M${f(x - 44 * k)} ${f(base - 24 * k)} L${x} ${f(base - 62 * k)} L${f(x + 44 * k)} ${f(base - 24 * k)} Z" fill="${fill}"/><path d="M${f(x - 30 * k)} ${f(base - 40 * k)} L${x} ${f(base - 80 * k)} L${f(x + 30 * k)} ${f(base - 40 * k)} Z" fill="${fill}"/>`;
const palm = (x: number, base: number, h: number, c: string) =>
  `<path d="M${x} ${base} Q ${x + 4} ${base - h / 2} ${x + 2} ${base - h}" stroke="${c}" stroke-width="3" fill="none"/>` +
  [[-18, -4], [-12, -12], [14, -10], [18, -2], [0, -16]]
    .map(([dx, dy]) => `<path d="M${x + 2} ${base - h} Q ${x + 2 + dx / 2} ${base - h + dy - 6} ${x + 2 + dx} ${f(base - h + 8 + dy / 3)}" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/>`)
    .join("");
const ground = (y: number) => `<path d="M0 ${y} Q ${W / 2} ${y - 8} ${W} ${y} L${W} ${H} L0 ${H} Z" fill="${GROUND}"/>`;
const CREAM = ["#F3E9D8", "#EADCC4", "#F7F0E4", "#E3D3BA"];
const GREYS = ["#7E97A4", "#6F8996", "#8CA3AE", "#9AAFB8"];
const TEAL = ["#2F5E5A", "#3F7470", "#4C7A63"];

const EAST_ASIA = new Set(["JP", "CN", "KR", "TW", "NP", "BT", "TH", "VN", "LA", "KH", "MM"]);

const SCENES: Record<Scene, (seed: number, cc: string) => string> = {
  mountains: (s, cc) =>
    sky("m", "#9FD3EA", "#F2C7AE") +
    peaks([[0, 200], [70, 120], [120, 160], [175, 60], [235, 140], [290, 85], [360, 160]], "#7C93AA") +
    snow(175, 60, 34) + snow(290, 85, 24) + snow(70, 120, 20) +
    peaks([[0, 240], [60, 195], [130, 225], [200, 175], [270, 220], [360, 195]], "#5F7F86") +
    forest(7 + s, 285, 26, 50, 95, TEAL) +
    (EAST_ASIA.has(cc) ? pagoda(262, 318, 1.05, "#3E4B4A") : church(262, 318, 1)) + houses(3 + s, 312) + houses(8 + s, 338) + houses(13 + s, 362) + ground(372),
  city: (s) =>
    sky("c", "#A9D7EA", "#F3CDB4") + sun(285, 90, 32, "#F7E3C6") +
    peaks([[0, 230], [80, 195], [160, 222], [240, 188], [360, 215]], "#8FAAB0") +
    skyline(5 + s, 300, 70, 170, GREYS, "#C9DCE3") +
    stupa(120, 330, 1.25, "#B9935A") + stupa(70, 330, 0.8, "#B9935A") + temple(250, 340, 1.1, "#A35F3E", "#F1E4CC") +
    skyline(9 + s, 350, 24, 52, CREAM, "#C7B8A0") + palm(30, 372, 56, "#4C7A63") + palm(330, 372, 48, "#4C7A63") + ground(372),
  coast: (s) =>
    sky("o", "#A6D8EC", "#F5D2B8") + sun(85, 90, 30, "#F8E6CC") +
    peaks([[0, 210], [90, 165], [180, 205], [260, 160], [360, 195]], "#89A3A8") +
    `<path d="M0 ${H} L0 230 Q 150 190 ${W} 225 L${W} ${H} Z" fill="#B7C79E"/>` +
    skyline(4 + s, 250, 18, 40, CREAM, "#B9A98F", "#C46E4E") + skyline(6 + s, 282, 20, 44, CREAM, "#B9A98F", "#C46E4E") + skyline(12 + s, 314, 22, 46, CREAM, "#B9A98F", "#C46E4E") +
    `<rect x="0" y="335" width="${W}" height="${H - 335}" fill="#5E97A6"/><path d="M0 352 q 30 -6 60 0 t 60 0 t 60 0 t 60 0 t 60 0 t 60 0" stroke="#BFDDE4" stroke-width="3" fill="none"/>` +
    ground(386),
};

/** The scene as an SVG data address for an <img>. The seed varies the buildings a little per trip. */
export function tripArt(scene: Scene, id = "", countryCode: string | null = null): string {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 97;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice">${SCENES[scene](h, (countryCode ?? "").toUpperCase())}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
