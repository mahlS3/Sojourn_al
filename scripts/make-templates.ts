// Generates printable A4 PDFs, PNG thumbnails and SVG assets.
// Run: npm run templates   (thumbnails need `pdftoppm` from poppler-utils)
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const W = 595, H = 842;
const T = "public/templates", A = "public/assets";
fs.mkdirSync(T, { recursive: true }); fs.mkdirSync(A, { recursive: true });

const themes: Record<string, { bg: string; ink: string; accent: string; soft: string }> = {
  // plum was replaced by the Canva "My trip in review" kit
  // plum:    { bg: "#f6eef4", ink: "#3b1d3a", accent: "#7b3f6e", soft: "#e4cde0" },
  vintage: { bg: "#f3e6c8", ink: "#4a3426", accent: "#a4472f", soft: "#e0cfa6" },
  cream:   { bg: "#fbf7ee", ink: "#2f2a24", accent: "#b08d57", soft: "#efe6d2" },
  mocha:   { bg: "#e9ddd0", ink: "#3a2a22", accent: "#7a5340", soft: "#cdb9a6" },
};
const hex = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);

type Th = (typeof themes)[string];
type D = {
  rect(x: number, y: number, w: number, h: number, o?: { fill?: string; stroke?: string; dash?: boolean }): void;
  line(x1: number, y1: number, x2: number, y2: number, c: string, w?: number): void;
  text(s: string, x: number, y: number, size: number, c: string, bold?: boolean): void;
};

// All coordinates are top-left based; `d` converts for pdf-lib.
const layouts: Record<string, (d: D, t: Th) => void> = {
  trip(d, t) {
    d.text("Trip at a glance", 48, 80, 30, t.ink, true);
    d.line(48, 94, W - 48, 94, t.accent, 2);
    ["Where", "When", "Travelling with"].forEach((l, i) => {
      d.text(l, 48, 135 + i * 40, 11, t.accent, true);
      d.line(150, 137 + i * 40, W - 48, 137 + i * 40, t.soft, 1);
    });
    d.text("Route / map", 48, 270, 11, t.accent, true);
    d.rect(48, 280, 250, 200, { fill: t.soft });
    d.text("Three things I can't miss", 320, 270, 11, t.accent, true);
    [0, 1, 2].forEach((i) => { d.rect(320, 290 + i * 34, 12, 12, { stroke: t.accent }); d.line(342, 301 + i * 34, W - 48, 301 + i * 34, t.soft, 1); });
    d.text("One moment to keep", 48, 520, 11, t.accent, true);
    d.rect(48, 530, 300, 230, { stroke: t.accent, dash: true });
    d.line(370, 560, W - 48, 560, t.soft, 1); for (let i = 1; i < 7; i++) d.line(370, 560 + i * 30, W - 48, 560 + i * 30, t.soft, 1);
  },
  today(d, t) {
    d.text("Today", 48, 80, 30, t.ink, true);
    d.text("Date ________________   Place ______________________", 48, 118, 11, t.ink);
    d.line(48, 130, W - 48, 130, t.accent, 2);
    d.rect(48, 150, 235, 230, { stroke: t.accent, dash: true });
    d.rect(312, 150, 235, 230, { stroke: t.accent, dash: true });
    d.text("Weather", 48, 410, 11, t.accent, true); d.rect(110, 398, 80, 18, { fill: t.soft });
    d.text("Mood", 220, 410, 11, t.accent, true); d.rect(262, 398, 80, 18, { fill: t.soft });
    d.text("Best bite", 372, 410, 11, t.accent, true); d.rect(430, 398, 117, 18, { fill: t.soft });
    for (let i = 0; i < 13; i++) d.line(48, 450 + i * 27, W - 48, 450 + i * 27, t.soft, 1);
  },
  expenses(d, t) {
    d.text("Expense log", 48, 80, 30, t.ink, true);
    d.line(48, 94, W - 48, 94, t.accent, 2);
    const cols = [48, 130, 360, 470]; const heads = ["Date", "What", "Where", "Amount"];
    d.rect(48, 112, W - 96, 24, { fill: t.soft });
    heads.forEach((h, i) => d.text(h, cols[i] + 6, 128, 11, t.accent, true));
    for (let r = 0; r < 20; r++) d.line(48, 160 + r * 30, W - 48, 160 + r * 30, t.soft, 1);
    cols.slice(1).forEach((x) => d.line(x, 112, x, 760, t.soft, 1));
    d.text("Total", 390, 800, 13, t.ink, true); d.rect(440, 784, 107, 24, { stroke: t.accent });
  },
  packing(d, t) {
    d.text("Packing list", 48, 80, 30, t.ink, true);
    d.line(48, 94, W - 48, 94, t.accent, 2);
    ["Documents", "Clothes", "Toiletries", "Tech", "Comfort", "Souvenir space"].forEach((g, i) => {
      const x = 48 + (i % 2) * 262, y = 135 + Math.floor(i / 2) * 215;
      d.rect(x, y - 20, 237, 190, { fill: t.soft });
      d.text(g, x + 12, y, 13, t.accent, true);
      for (let r = 0; r < 6; r++) { d.rect(x + 12, y + 18 + r * 24, 11, 11, { stroke: t.accent }); d.line(x + 32, y + 28 + r * 24, x + 225, y + 28 + r * 24, t.bg, 1); }
    });
  },
};

async function render(theme: string, layout: string) {
  const t = themes[theme];
  const doc = await PDFDocument.create();
  const page = doc.addPage([W, H]);
  const font = await doc.embedFont(StandardFonts.Helvetica), bold = await doc.embedFont(StandardFonts.HelveticaBold);
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: hex(t.bg) });
  const d: D = {
    rect: (x, y, w, h, o = {}) => page.drawRectangle({ x, y: H - y - h, width: w, height: h,
      color: o.fill ? hex(o.fill) : undefined, borderColor: o.stroke ? hex(o.stroke) : undefined, borderWidth: o.stroke ? 1.5 : 0,
      borderDashArray: o.dash ? [5, 4] : undefined }),
    line: (x1, y1, x2, y2, c, w = 1) => page.drawLine({ start: { x: x1, y: H - y1 }, end: { x: x2, y: H - y2 }, thickness: w, color: hex(c) }),
    text: (s, x, y, size, c, b) => page.drawText(s, { x, y: H - y, size, font: b ? bold : font, color: hex(c) }),
  };
  layouts[layout](d, t);
  d.text("sojournal", W - 100, H - 22, 9, t.accent);
  const pdf = `${T}/${theme}-${layout}.pdf`;
  fs.writeFileSync(pdf, await doc.save());
  execFileSync("pdftoppm", ["-png", "-r", "50", "-singlefile", pdf, `${T}/${theme}-${layout}`]);
}

// ---- SVG assets ----
const wrap = (w: number, h: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 2}" height="${h * 2}">${body}</svg>`;
const tape = (c: string) => wrap(200, 60, `<g transform="rotate(-3 100 30)"><path d="M6 8l6 4-6 4 6 4-6 4 6 4-6 4 6 4-6 4 6 4H194l-6-4 6-4-6-4 6-4-6-4 6-4-6-4 6-4-6-4 6-4H6z" fill="${c}" opacity=".85"/><path d="M20 14h160M20 46h160" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-dasharray="6 8"/></g>`);
const assets: Record<string, string> = {
  star: wrap(120, 120, `<path d="M60 4l10 22 22-12-6 24 24 6-20 14 14 20-24-2-4 24-16-18-16 18-4-24-24 2 14-20-20-14 24-6-6-24 22 12z" fill="#f2b632" stroke="#4a3426" stroke-width="3" stroke-linejoin="round"/>`),
  heart: wrap(120, 110, `<path d="M60 104C14 70 6 44 22 26c14-14 30-8 38 6 8-14 24-20 38-6 16 18 8 44-38 78z" fill="#d94f70" stroke="#4a2030" stroke-width="3" stroke-linejoin="round"/><path d="M30 34c6-6 12-4 16 2" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>`),
  sun: wrap(120, 120, `<g stroke="#e0872a" stroke-width="6" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return `<path d="M${60 + Math.cos(a) * 36} ${60 + Math.sin(a) * 36}L${60 + Math.cos(a) * 52} ${60 + Math.sin(a) * 52}"/>`; }).join("")}</g><circle cx="60" cy="60" r="28" fill="#f7c948" stroke="#e0872a" stroke-width="4"/>`),
  plane: wrap(140, 100, `<path d="M8 50L132 8 96 92 66 60z" fill="#fff" stroke="#3b1d3a" stroke-width="3" stroke-linejoin="round"/><path d="M132 8L66 60l-4 26 18-20" fill="#e4cde0" stroke="#3b1d3a" stroke-width="3" stroke-linejoin="round"/>`),
  camera: wrap(140, 110, `<rect x="8" y="26" width="124" height="76" rx="12" fill="#7a5340" stroke="#3a2a22" stroke-width="3"/><path d="M44 26l8-14h36l8 14" fill="#3a2a22"/><circle cx="70" cy="64" r="26" fill="#e9ddd0" stroke="#3a2a22" stroke-width="4"/><circle cx="70" cy="64" r="14" fill="#7a5340"/><circle cx="114" cy="42" r="5" fill="#f2b632"/>`),
  ticket: wrap(180, 90, `<path d="M8 8h164v26a11 11 0 000 22v26H8V56a11 11 0 000-22z" fill="#f3e6c8" stroke="#a4472f" stroke-width="3"/><path d="M124 12v66" stroke="#a4472f" stroke-width="3" stroke-dasharray="5 5"/><path d="M26 34h80M26 50h56" stroke="#a4472f" stroke-width="5" stroke-linecap="round"/>`),
  stamp: wrap(110, 130, `<path d="M6 6h8l4 4 4-4h8l4 4 4-4h8l4 4 4-4h8l4 4 4-4h8l4 4 4-4h8v8l-4 4 4 4v8l-4 4 4 4v8l-4 4 4 4v8l-4 4 4 4v8l-4 4 4 4v8l-4 4 4 4v8h-8l-4-4-4 4h-8l-4-4-4 4h-8l-4-4-4 4h-8l-4-4-4 4h-8l-4-4-4 4H6v-8l4-4-4-4v-8l4-4-4-4v-8l4-4-4-4v-8l4-4-4-4v-8l4-4-4-4v-8z" fill="#fbf7ee" stroke="#b08d57" stroke-width="2"/><rect x="20" y="20" width="70" height="86" fill="#7b3f6e"/><circle cx="55" cy="52" r="16" fill="#f2b632"/><path d="M20 106l22-28 16 18 12-12 20 22z" fill="#e4cde0"/>`),
  polaroid: wrap(130, 160, `<rect x="6" y="6" width="118" height="148" rx="3" fill="#fff" stroke="#00000022" stroke-width="2"/><rect x="16" y="16" width="98" height="98" fill="#e9ddd0"/>`),
  tag: wrap(160, 80, `<path d="M8 40L30 8h122v64H30z" fill="#fbf7ee" stroke="#7a5340" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="40" r="6" fill="none" stroke="#7a5340" stroke-width="3"/><path d="M52 32h80M52 48h56" stroke="#cdb9a6" stroke-width="4" stroke-linecap="round"/>`),
  "tape-plum": tape("#a97ca0"), "tape-mustard": tape("#e3b341"), "tape-sage": tape("#9fb596"), "tape-mocha": tape("#a07c66"),
};

(async () => {
  for (const th of Object.keys(themes)) for (const l of Object.keys(layouts)) await render(th, l);
  for (const [k, v] of Object.entries(assets)) fs.writeFileSync(`${A}/${k}.svg`, v);
  console.log("done");
})();
