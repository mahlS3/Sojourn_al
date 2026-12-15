// Generates the three "vibe" sets of printable A4 pages: Matcha, Nightlife and Nature.
// Each vibe has three pages plus a full set (cover + the three pages in one PDF).
// Run: npx tsx scripts/make-vibe-templates.ts   (thumbnails need `pdftoppm` from poppler-utils)
// It only writes public/templates/vibes/, so the other templates are left as they are.
import { PDFDocument, PDFFont, PDFPage, StandardFonts, degrees, rgb } from "pdf-lib";
import fs from "node:fs";
import { execFileSync } from "node:child_process";

const W = 595, H = 842, M = 44;
const OUT = "public/templates/vibes";
fs.mkdirSync(OUT, { recursive: true });

type Pal = { bg: string; ink: string; accent: string; soft: string; pop: string; card: string; night?: string };
const hex = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);

// Small seeded random so the paper grain is the same on every run.
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

type Fonts = { serif: PDFFont; serifBold: PDFFont; serifItal: PDFFont; type: PDFFont; typeBold: PDFFont; sans: PDFFont };
type Shape = { fill?: string; stroke?: string; width?: number; dash?: boolean | number[]; opacity?: number };

/** Drawing kit. Every coordinate is measured from the top-left corner of the page. */
class Kit {
  constructor(public page: PDFPage, public f: Fonts, public p: Pal) {}

  path(d: string, o: Shape = {}) {
    this.page.drawSvgPath(d, {
      x: 0, y: H,
      color: o.fill ? hex(o.fill) : undefined,
      borderColor: o.stroke ? hex(o.stroke) : undefined,
      borderWidth: o.stroke ? (o.width ?? 1.2) : 0,
      borderDashArray: o.dash ? (o.dash === true ? [4, 3] : o.dash) : undefined,
      opacity: o.opacity, borderOpacity: o.opacity,
    });
  }
  rect(x: number, y: number, w: number, h: number, o: Shape & { rot?: number } = {}) {
    if (o.rot) return this.path(this.poly(rotRect(x, y, w, h, o.rot)), o);
    this.page.drawRectangle({
      x, y: H - y - h, width: w, height: h,
      color: o.fill ? hex(o.fill) : undefined,
      borderColor: o.stroke ? hex(o.stroke) : undefined, borderWidth: o.stroke ? (o.width ?? 1.2) : 0,
      borderDashArray: o.dash ? (o.dash === true ? [4, 3] : o.dash) : undefined,
      opacity: o.opacity, borderOpacity: o.opacity,
    });
  }
  poly(pts: [number, number][]) { return `M${pts.map(([a, b]) => `${a.toFixed(2)} ${b.toFixed(2)}`).join(" L")} Z`; }
  circle(cx: number, cy: number, r: number, o: Shape = {}) {
    this.page.drawEllipse({
      x: cx, y: H - cy, xScale: r, yScale: r,
      color: o.fill ? hex(o.fill) : undefined,
      borderColor: o.stroke ? hex(o.stroke) : undefined, borderWidth: o.stroke ? (o.width ?? 1.2) : 0,
      borderDashArray: o.dash ? (o.dash === true ? [3, 3] : o.dash) : undefined,
      opacity: o.opacity, borderOpacity: o.opacity,
    });
  }
  line(x1: number, y1: number, x2: number, y2: number, c = this.p.soft, w = 0.9, dash?: number[]) {
    this.page.drawLine({ start: { x: x1, y: H - y1 }, end: { x: x2, y: H - y2 }, thickness: w, color: hex(c), dashArray: dash });
  }
  text(s: string, x: number, y: number, size: number, o: { font?: PDFFont; color?: string; rot?: number; opacity?: number; align?: "left" | "center" | "right" } = {}) {
    const font = o.font ?? this.f.sans;
    const w = font.widthOfTextAtSize(s, size);
    const dx = o.align === "center" ? -w / 2 : o.align === "right" ? -w : 0;
    this.page.drawText(s, { x: x + dx, y: H - y, size, font, color: hex(o.color ?? this.p.ink), rotate: o.rot ? degrees(o.rot) : undefined, opacity: o.opacity });
  }
  /** Typewriter caps with letter spacing, the journal's small labels. */
  label(s: string, x: number, y: number, o: { size?: number; color?: string; align?: "left" | "center" | "right" } = {}) {
    const size = o.size ?? 7.5, sp = size * 0.28, font = this.f.typeBold, up = s.toUpperCase();
    const total = [...up].reduce((a, ch) => a + font.widthOfTextAtSize(ch, size) + sp, -sp);
    let cx = o.align === "center" ? x - total / 2 : o.align === "right" ? x - total : x;
    for (const ch of up) { this.page.drawText(ch, { x: cx, y: H - y, size, font, color: hex(o.color ?? this.p.accent) }); cx += font.widthOfTextAtSize(ch, size) + sp; }
    return total;
  }
  /** Ruled writing lines. */
  rules(x: number, y: number, w: number, n: number, gap = 22, c = this.p.soft) { for (let i = 0; i < n; i++) this.line(x, y + i * gap, x + w, y + i * gap, c, 0.8); }
  /** A label with a writing line after it. */
  field(lbl: string, x: number, y: number, w: number) {
    const lw = this.label(lbl, x, y);
    this.line(x + lw + 8, y + 1.5, x + w, y + 1.5, this.p.soft, 0.9);
  }
  box(x: number, y: number, s = 9) { this.rect(x, y - s + 1, s, s, { stroke: this.p.accent, width: 1 }); }

  /** Washi tape: a translucent strip with pinked ends and a printed pattern. */
  tape(cx: number, cy: number, w: number, h: number, ang: number, color: string, pattern: "stripe" | "dots" | "grid" | "plain" = "stripe") {
    const pts: [number, number][] = [];
    const teeth = 5, hw = w / 2, hh = h / 2;
    for (let i = 0; i <= teeth * 2; i++) pts.push([-hw + (i % 2 ? 3 : 0), -hh + (h * i) / (teeth * 2)]);
    for (let i = 0; i <= teeth * 2; i++) pts.push([hw - (i % 2 ? 3 : 0), hh - (h * i) / (teeth * 2)]);
    const r = (ang * Math.PI) / 180, tr = ([a, b]: [number, number]): [number, number] => [cx + a * Math.cos(r) - b * Math.sin(r), cy + a * Math.sin(r) + b * Math.cos(r)];
    this.path(this.poly(pts.map(tr)), { fill: color, opacity: 0.72 });
    if (pattern === "stripe") for (let a = -hw + 8; a < hw - 6; a += 9) { const [x1, y1] = tr([a, -hh + 2]), [x2, y2] = tr([a + 5, hh - 2]); this.line(x1, y1, x2, y2, "#ffffff", 1.6); }
    if (pattern === "dots") for (let a = -hw + 9; a < hw - 6; a += 10) for (const b of [-hh / 2, hh / 2]) { const [x1, y1] = tr([a + (b > 0 ? 5 : 0), b]); this.circle(x1, y1, 1.4, { fill: "#ffffff", opacity: 0.8 }); }
    if (pattern === "grid") { for (let a = -hw + 8; a < hw - 4; a += 8) { const [x1, y1] = tr([a, -hh]), [x2, y2] = tr([a, hh]); this.line(x1, y1, x2, y2, "#ffffff", 0.6); } const [x1, y1] = tr([-hw + 3, 0]), [x2, y2] = tr([hw - 3, 0]); this.line(x1, y1, x2, y2, "#ffffff", 0.6); }
  }
  /** A tilted instant-photo frame with a soft shadow and a caption line. */
  polaroid(x: number, y: number, w: number, h: number, rot: number, caption?: string) {
    this.rect(x + 3, y + 4, w, h, { fill: "#000000", opacity: 0.08, rot });
    this.rect(x, y, w, h, { fill: "#ffffff", rot });
    const pad = w * 0.07;
    this.rect(x + pad, y + pad, w - pad * 2, h - pad * 2 - h * 0.14, { fill: this.p.soft, rot: 0.0001 + 0, opacity: 1 });
    void rot;
    if (caption) this.text(caption, x + w / 2, y + h - h * 0.07, 9, { font: this.f.serifItal, color: this.p.ink, align: "center", opacity: 0.55 });
  }
  /** A postage stamp with a scalloped edge. Draw inside it with `inner`. */
  stamp(x: number, y: number, w: number, h: number, color: string, inner: (ix: number, iy: number, iw: number, ih: number) => void) {
    this.rect(x, y, w, h, { fill: "#fffdf7" });
    const r = 2.6, gap = 7.5;
    for (let a = x + gap / 2; a < x + w; a += gap) { this.circle(a, y, r, { fill: this.p.bg }); this.circle(a, y + h, r, { fill: this.p.bg }); }
    for (let b = y + gap / 2; b < y + h; b += gap) { this.circle(x, b, r, { fill: this.p.bg }); this.circle(x + w, b, r, { fill: this.p.bg }); }
    this.rect(x + 7, y + 7, w - 14, h - 14, { fill: color });
    inner(x + 7, y + 7, w - 14, h - 14);
  }
  /** Paper grain: faint flecks and a soft vignette band, so pages don't look flat. */
  paper() {
    this.rect(0, 0, W, H, { fill: this.p.bg });
    for (let i = 0; i < 420; i++) this.circle(rand() * W, rand() * H, 0.35 + rand() * 0.7, { fill: this.p.ink, opacity: 0.05 + rand() * 0.05 });
    for (let i = 0; i < 6; i++) this.rect(0, i * 3, W, 3, { fill: this.p.ink, opacity: 0.012 * (6 - i) });
  }
  /** Big italic serif title with a typewriter kicker above it. */
  heading(kicker: string, title: string, y = 92, o: { color?: string; kickerColor?: string; size?: number } = {}) {
    this.label(kicker, M, y - 34, { color: o.kickerColor });
    this.text(title, M - 2, y, o.size ?? 38, { font: this.f.serifItal, color: o.color ?? this.p.ink });
  }
  footer(vibe: string, light = false) {
    const c = light ? this.p.card : this.p.accent;
    this.line(M, H - 34, W - M, H - 34, light ? this.p.card : this.p.soft, 0.6);
    this.label(`sojournal · ${vibe} edition`, M, H - 20, { size: 6.5, color: c });
    this.label("print · stick · keep", W - M, H - 20, { size: 6.5, color: c, align: "right" });
  }
  /** Rating row of little drawn icons to colour in. */
  rating(x: number, y: number, n: number, icon: (cx: number, cy: number) => void, gap = 15) { for (let i = 0; i < n; i++) icon(x + i * gap, y); }
}

const rotRect = (x: number, y: number, w: number, h: number, deg: number): [number, number][] => {
  const cx = x + w / 2, cy = y + h / 2, r = (deg * Math.PI) / 180;
  return ([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]] as [number, number][]).map(([a, b]) => [cx + a * Math.cos(r) - b * Math.sin(r), cy + a * Math.sin(r) + b * Math.cos(r)]);
};

// ---------- little drawn icons ----------
const leaf = (k: Kit, cx: number, cy: number, s = 6, fill?: string, stroke = k.p.accent) =>
  k.path(`M${cx - s} ${cy + s * 0.6} C${cx - s} ${cy - s * 0.6} ${cx} ${cy - s * 1.2} ${cx + s} ${cy - s} C${cx + s * 1.1} ${cy} ${cx + s * 0.2} ${cy + s * 1.1} ${cx - s} ${cy + s * 0.6} Z M${cx - s} ${cy + s * 0.6} L${cx + s * 0.6} ${cy - s * 0.5}`, { fill, stroke, width: 0.9 });
const star = (k: Kit, cx: number, cy: number, r = 5, o: Shape = { stroke: k.p.accent, width: 0.9 }) => {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r; pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
  k.path(k.poly(pts), o);
};
const sparkle = (k: Kit, cx: number, cy: number, r: number, c: string) =>
  k.path(`M${cx} ${cy - r} Q${cx + r * 0.15} ${cy - r * 0.15} ${cx + r} ${cy} Q${cx + r * 0.15} ${cy + r * 0.15} ${cx} ${cy + r} Q${cx - r * 0.15} ${cy + r * 0.15} ${cx - r} ${cy} Q${cx - r * 0.15} ${cy - r * 0.15} ${cx} ${cy - r} Z`, { fill: c });
const chilli = (k: Kit, cx: number, cy: number) =>
  k.path(`M${cx - 6} ${cy - 3} C${cx - 2} ${cy + 6} ${cx + 4} ${cy + 6} ${cx + 7} ${cy + 1} C${cx + 3} ${cy + 3} ${cx - 2} ${cy + 1} ${cx - 4} ${cy - 4} Z M${cx - 5} ${cy - 3.5} L${cx - 7} ${cy - 7}`, { stroke: k.p.pop, width: 1 });
const boot = (k: Kit, cx: number, cy: number) =>
  k.path(`M${cx - 4} ${cy - 7} L${cx + 1} ${cy - 7} L${cx + 1} ${cy} L${cx + 7} ${cy + 2} L${cx + 7} ${cy + 5} L${cx - 5} ${cy + 5} Z`, { stroke: k.p.accent, width: 1 });
const moon = (k: Kit, cx: number, cy: number, r: number, c: string, cut: string) => { k.circle(cx, cy, r, { fill: c }); k.circle(cx + r * 0.42, cy - r * 0.22, r * 0.86, { fill: cut }); };
const bowl = (k: Kit, cx: number, cy: number, s: number) => {
  // a matcha bowl with froth and a bamboo whisk leaning on it
  k.path(`M${cx - s} ${cy} C${cx - s} ${cy + s * 0.9} ${cx + s} ${cy + s * 0.9} ${cx + s} ${cy} Z`, { fill: k.p.card, stroke: k.p.ink, width: 1.2 });
  k.path(`M${cx - s * 0.92} ${cy} C${cx - s * 0.5} ${cy - s * 0.18} ${cx + s * 0.5} ${cy - s * 0.18} ${cx + s * 0.92} ${cy} Z`, { fill: k.p.accent });
  k.rect(cx - s * 0.32, cy + s * 0.62, s * 0.64, s * 0.12, { fill: k.p.ink });
  for (let i = 0; i < 4; i++) k.circle(cx - s * 0.5 + i * s * 0.3, cy - s * 0.05, s * 0.05, { fill: k.p.soft });
  const wx = cx + s * 1.25, wy = cy - s * 0.2;
  k.path(`M${wx} ${wy - s * 0.9} L${wx + s * 0.1} ${wy - s * 0.9} L${wx + s * 0.14} ${wy + s * 0.1} L${wx - s * 0.04} ${wy + s * 0.1} Z`, { fill: "#c9a46a", stroke: k.p.ink, width: 0.8 });
  for (let i = -3; i <= 3; i++) k.line(wx + s * 0.05, wy + s * 0.1, wx + s * 0.05 + i * s * 0.07, wy + s * 0.65, k.p.ink, 0.7);
};
const mountains = (k: Kit, x: number, y: number, w: number, h: number, c1: string, c2: string) => {
  k.path(`M${x} ${y + h} L${x + w * 0.22} ${y + h * 0.25} L${x + w * 0.38} ${y + h * 0.6} L${x + w * 0.55} ${y} L${x + w * 0.8} ${y + h * 0.55} L${x + w} ${y + h * 0.35} L${x + w} ${y + h} Z`, { fill: c1 });
  k.path(`M${x + w * 0.49} ${y + h * 0.18} L${x + w * 0.55} ${y} L${x + w * 0.61} ${y + h * 0.18} L${x + w * 0.57} ${y + h * 0.14} L${x + w * 0.55} ${y + h * 0.2} L${x + w * 0.52} ${y + h * 0.13} Z`, { fill: "#ffffff", opacity: 0.85 });
  k.path(`M${x} ${y + h} L${x + w * 0.12} ${y + h * 0.7} L${x + w * 0.3} ${y + h * 0.85} L${x + w * 0.62} ${y + h * 0.55} L${x + w} ${y + h * 0.82} L${x + w} ${y + h} Z`, { fill: c2 });
};
const pine = (k: Kit, cx: number, base: number, h: number, c: string) => {
  for (let i = 0; i < 3; i++) { const t = base - (h * i) / 3.2, ww = (h / 2.4) * (1 - i * 0.22); k.path(`M${cx - ww} ${t} L${cx} ${t - h * 0.45} L${cx + ww} ${t} Z`, { fill: c }); }
  k.rect(cx - h * 0.04, base, h * 0.08, h * 0.12, { fill: k.p.ink });
};
const fern = (k: Kit, x: number, y: number, len: number, ang: number, c: string) => {
  const r = (ang * Math.PI) / 180, ex = x + Math.cos(r) * len, ey = y + Math.sin(r) * len;
  k.line(x, y, ex, ey, c, 1);
  for (let i = 1; i < 9; i++) {
    const t = i / 9, px = x + (ex - x) * t, py = y + (ey - y) * t, l = len * 0.22 * (1 - t * 0.7);
    for (const side of [-1, 1]) { const a = r + side * 0.9; k.path(`M${px} ${py} Q${px + Math.cos(a) * l * 0.6 + Math.cos(r) * 3} ${py + Math.sin(a) * l * 0.6 + Math.sin(r) * 3} ${px + Math.cos(a) * l} ${py + Math.sin(a) * l}`, { stroke: c, width: 1 }); }
  }
};

// ---------- palettes ----------
const pal: Record<string, Pal> = {
  matcha: { bg: "#eef0dc", ink: "#2c3622", accent: "#5f7f2f", soft: "#cfd9ad", pop: "#c47f5e", card: "#fbfaf1" },
  nightlife: { bg: "#f2ebe0", ink: "#1c1a33", accent: "#3b3a78", soft: "#d8cfe0", pop: "#e0507a", card: "#fff9ef", night: "#1e1d3d" },
  nature: { bg: "#efe7d3", ink: "#2b3628", accent: "#4c6a43", soft: "#d6cdb0", pop: "#b5683a", card: "#fbf6e9" },
};

// ---------- pages ----------
type PageFn = (k: Kit) => void;

const matcha: Record<string, PageFn> = {
  "cafe-crawl"(k) {
    k.paper();
    k.heading("No. 01 · matcha edition", "Café crawl");
    bowl(k, W - 112, 62, 26);
    k.tape(W - 80, 30, 90, 20, 8, k.p.pop, "dots");
    k.field("City", M, 122, 300); k.field("Date", 360, 122, W - M);
    const cw = (W - M * 2 - 18) / 2, ch = 300;
    for (let i = 0; i < 4; i++) {
      const x = M + (i % 2) * (cw + 18), y = 146 + Math.floor(i / 2) * (ch + 16);
      k.rect(x, y, cw, ch, { fill: k.p.card });
      k.rect(x, y, cw, ch, { stroke: k.p.soft, width: 0.8 });
      k.label(`Stop ${i + 1}`, x + 14, y + 22);
      k.text("____________", x + cw - 14, y + 22, 8, { color: k.p.soft, align: "right" });
      k.rect(x + 14, y + 34, cw - 28, 96, { stroke: k.p.accent, dash: true, width: 0.9 });
      k.text("photo or receipt", x + cw / 2, y + 86, 9, { font: k.f.serifItal, color: k.p.accent, align: "center", opacity: 0.6 });
      k.tape(x + cw / 2, y + 34, 60, 15, i % 2 ? 4 : -5, i % 2 ? k.p.accent : k.p.pop, i % 2 ? "grid" : "stripe");
      const fy = y + 156;
      k.field("Café", x + 14, fy, x + cw - 14);
      k.field("Neighbourhood", x + 14, fy + 24, x + cw - 14);
      k.field("I ordered", x + 14, fy + 48, x + cw - 14);
      k.field("Price", x + 14, fy + 72, x + cw / 2);
      k.label("Vibe", x + 14, fy + 100);
      k.rating(x + 60, fy + 97, 5, (a, b) => leaf(k, a, b, 5));
      k.label("Back?", x + cw - 92, fy + 100);
      k.box(x + cw - 50, fy + 100); k.text("Y", x + cw - 39, fy + 100, 8);
      k.box(x + cw - 28, fy + 100); k.text("N", x + cw - 17, fy + 100, 8);
      k.rules(x + 14, fy + 124, cw - 28, 1);
    }
    k.footer("matcha");
  },
  "tasting-notes"(k) {
    k.paper();
    k.heading("No. 02 · matcha edition", "Tasting notes");
    k.circle(W - 110, 70, 44, { stroke: k.p.accent, width: 5, opacity: 0.18 });
    k.circle(W - 104, 76, 40, { stroke: k.p.accent, width: 2, opacity: 0.12 });
    k.label("cup ring, on the house", W - 110, 132, { size: 6, align: "center" });
    const scales: [string, string][] = [["grassy", "sweet"], ["bitter", "smooth"], ["thin", "creamy"], ["flat", "frothy"]];
    for (let i = 0; i < 3; i++) {
      const y = 160 + i * 208, x = M, w = W - M * 2;
      k.rect(x, y, w, 192, { fill: k.p.card });
      k.text(`${i + 1}`, x + 16, y + 44, 34, { font: k.f.serifItal, color: k.p.accent, opacity: 0.5 });
      k.field("Where", x + 52, y + 24, x + 300);
      k.field("Grade", x + 312, y + 24, x + w - 16);
      k.label("Style", x + 52, y + 50);
      ["Usucha", "Koicha", "Latte", "Iced"].forEach((s, j) => { k.box(x + 98 + j * 62, y + 50); k.text(s, x + 111 + j * 62, y + 50, 8.5, { font: k.f.serif }); });
      k.label("Colour", x + 52, y + 76);
      ["#b7c77a", "#8faa48", "#6b8a2c", "#4d6a22", "#9a9a5a"].forEach((c, j) => k.circle(x + 112 + j * 20, y + 73, 7, { stroke: c, width: 1.5 }));
      k.text("circle the closest", x + 214, y + 76, 7.5, { font: k.f.serifItal, color: k.p.accent });
      scales.forEach(([a, b], j) => {
        const sy = y + 104 + j * 21;
        k.text(a, x + 52, sy, 8.5, { font: k.f.serifItal });
        k.line(x + 100, sy - 3, x + 258, sy - 3, k.p.soft, 1.2);
        for (let t = 0; t < 5; t++) k.circle(x + 100 + t * 39.5, sy - 3, 2.6, { fill: k.p.card, stroke: k.p.accent, width: 0.8 });
        k.text(b, x + 266, sy, 8.5, { font: k.f.serifItal });
      });
      k.label("Notes", x + 330, y + 76);
      k.rules(x + 330, y + 98, w - 346, 4, 21);
      k.label("Score", x + 330, y + 178);
      k.rating(x + 384, y + 175, 5, (a, b) => leaf(k, a, b, 5));
    }
    k.footer("matcha");
  },
  "slow-morning"(k) {
    k.paper();
    k.heading("No. 03 · matcha edition", "Slow morning");
    k.field("Date", M, 124, 240); k.field("Place", 260, 124, W - M);
    k.polaroid(M + 4, 150, 230, 262, -3.5, "the first sip");
    k.tape(M + 118, 152, 74, 18, -6, k.p.pop, "stripe");
    k.polaroid(318, 166, 210, 238, 4, "the view from my seat");
    k.tape(424, 166, 70, 18, 5, k.p.accent, "grid");
    const y = 450;
    k.label("What I sipped", M, y); k.rules(M, y + 22, 240, 2);
    k.label("Overheard", M, y + 82); k.rules(M, y + 104, 240, 2);
    k.label("Pages read", M, y + 164); k.rules(M, y + 186, 240, 1);
    k.label("Today's pace", 318, y);
    ["slow", "slower", "slowest"].forEach((s, i) => { k.box(318, y + 24 + i * 20); k.text(s, 334, y + 24 + i * 20, 10, { font: k.f.serifItal }); });
    k.label("Small good things", 318, y + 100);
    for (let i = 0; i < 4; i++) { leaf(k, 322, y + 118 + i * 22, 4.5); k.line(334, y + 122 + i * 22, W - M, y + 122 + i * 22); }
    k.label("A thought to keep", M, y + 228);
    k.rect(M, y + 238, W - M * 2, 70, { stroke: k.p.accent, dash: true, width: 0.9 });
    bowl(k, W - M - 52, y + 214, 16);
    k.footer("matcha");
  },
};

const nightBand = (k: Kit, kicker: string, title: string) => {
  const n = k.p.night!;
  k.rect(0, 0, W, 150, { fill: n });
  for (let i = 0; i < 46; i++) k.circle(rand() * W, 8 + rand() * 132, 0.5 + rand() * 1.1, { fill: "#ffffff", opacity: 0.35 + rand() * 0.5 });
  sparkle(k, W - 180, 44, 7, "#f2c14e"); sparkle(k, W - 60, 118, 5, "#f2c14e"); sparkle(k, 300, 30, 4, "#ffffff");
  moon(k, W - 100, 66, 30, "#f6e7b8", n);
  // a scalloped edge where the night meets the page
  for (let x = 0; x <= W; x += 18) k.circle(x, 150, 9, { fill: n });
  k.heading(kicker, title, 104, { color: "#fff9ef", kickerColor: "#f2c14e", size: 40 });
};

const nightlife: Record<string, PageFn> = {
  "night-out"(k) {
    k.paper();
    nightBand(k, "No. 01 · nightlife edition", "Night out");
    k.field("City", M, 192, 280); k.field("Date", 300, 192, W - M);
    k.field("The crew", M, 218, W - M);
    k.label("The route", M, 254);
    const stops = 5, top = 276, gap = 66;
    k.line(M + 22, top, M + 22, top + gap * (stops - 1), k.p.accent, 1.2, [2, 3]);
    for (let i = 0; i < stops; i++) {
      const y = top + i * gap;
      k.circle(M + 22, y, 13, { fill: i === stops - 1 ? k.p.pop : k.p.night! });
      k.text(`${i + 1}`, M + 22, y + 3.5, 10, { font: k.f.typeBold, color: "#fff9ef", align: "center" });
      k.field("Time", M + 46, y - 4, M + 140);
      k.field("Place", M + 152, y - 4, 330);
      k.field("Drink", M + 46, y + 20, 330);
      k.field("Song", M + 46, y + 44, 330 - 0);
    }
    const sx = 360;
    k.rect(sx, 250, W - M - sx, 170, { fill: k.p.card, rot: 2 });
    k.label("paste a ticket, wristband or receipt", sx + (W - M - sx) / 2, 340, { size: 6, align: "center" });
    k.tape(sx + 60, 254, 70, 16, -12, k.p.pop, "stripe");
    k.tape(W - M - 30, 412, 64, 16, 20, "#f2c14e", "dots");
    k.label("Home by", sx, 458);
    const cx = sx + 52, cy = 520;
    k.circle(cx, cy, 44, { fill: k.p.card, stroke: k.p.night!, width: 2 });
    for (let h = 0; h < 12; h++) { const a = (h * Math.PI) / 6; k.line(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36, cx + Math.cos(a) * 41, cy + Math.sin(a) * 41, k.p.night!, h % 3 ? 0.8 : 1.8); }
    k.circle(cx, cy, 2.5, { fill: k.p.pop });
    k.text("draw the hands", cx, cy + 62, 8, { font: k.f.serifItal, color: k.p.accent, align: "center" });
    k.label("Best moment", M, 620); k.rules(M, 644, W - M * 2, 3);
    k.label("Next-morning verdict", M, 730);
    ["legendary", "fun", "fine", "never again"].forEach((s, i) => { k.box(M + i * 120, 754); k.text(s, M + 15 + i * 120, 754, 10, { font: k.f.serifItal }); });
    k.footer("nightlife");
  },
  "night-market"(k) {
    k.paper();
    nightBand(k, "No. 02 · nightlife edition", "Night market crawl");
    k.field("Market", M, 192, 330); k.field("Date", 350, 192, W - M);
    const cw = (W - M * 2 - 16) / 2, ch = 150;
    for (let i = 0; i < 6; i++) {
      const x = M + (i % 2) * (cw + 16), y = 214 + Math.floor(i / 2) * (ch + 12);
      k.rect(x, y, cw, ch, { fill: k.p.card });
      k.rect(x, y, cw, 22, { fill: i % 2 ? k.p.accent : k.p.night! });
      k.label(`Stall ${i + 1}`, x + 12, y + 14, { color: "#fff9ef" });
      k.rect(x + 12, y + 32, 70, 70, { stroke: k.p.accent, dash: true, width: 0.8 });
      k.text("sketch", x + 47, y + 70, 8, { font: k.f.serifItal, color: k.p.accent, align: "center", opacity: 0.6 });
      k.field("I ate", x + 92, y + 44, x + cw - 12);
      k.field("Cost", x + 92, y + 68, x + cw - 12);
      k.label("Spice", x + 92, y + 94);
      k.rating(x + 140, y + 91, 4, (a, b) => chilli(k, a, b), 17);
      k.label("Again?", x + 12, y + 128);
      k.rating(x + 62, y + 125, 5, (a, b) => star(k, a, b, 5.5), 16);
    }
    const y = 214 + 3 * (ch + 12) + 8;
    k.label("The one I'd fly back for", M, y); k.rules(M, y + 22, 310, 2);
    k.label("Cash spent", 380, y);
    k.rect(380, y + 10, W - M - 380, 34, { stroke: k.p.night!, width: 1.4 });
    k.footer("nightlife");
  },
  "gig-setlist"(k) {
    k.paper();
    nightBand(k, "No. 03 · nightlife edition", "Gig & setlist");
    // a ticket stub to fill in
    const tx = M, ty = 184, tw = W - M * 2, th = 104;
    k.rect(tx, ty, tw, th, { fill: k.p.card, stroke: k.p.night!, width: 1.4 });
    k.line(tx + tw - 130, ty + 6, tx + tw - 130, ty + th - 6, k.p.night!, 1, [3, 3]);
    k.circle(tx + tw - 130, ty, 8, { fill: k.p.bg }); k.circle(tx + tw - 130, ty + th, 8, { fill: k.p.bg });
    k.label("Admit one", tx + 16, ty + 22, { color: k.p.pop });
    k.field("Artist", tx + 16, ty + 48, tx + tw - 150);
    k.field("Venue", tx + 16, ty + 74, tx + tw - 300);
    k.field("Date", tx + tw - 285, ty + 74, tx + tw - 150);
    k.label("Seat / zone", tx + tw - 115, ty + 30, { size: 6.5 });
    k.line(tx + tw - 115, ty + 52, tx + tw - 16, ty + 52, k.p.soft);
    k.label("Price", tx + tw - 115, ty + 72, { size: 6.5 });
    k.line(tx + tw - 115, ty + 92, tx + tw - 16, ty + 92, k.p.soft);
    k.label("Setlist", M, 320);
    for (let i = 0; i < 16; i++) {
      const y = 344 + i * 22;
      k.text(`${String(i + 1).padStart(2, "0")}`, M, y, 9, { font: k.f.typeBold, color: k.p.accent });
      k.line(M + 22, y + 2, 300, y + 2, k.p.soft);
    }
    k.label("Encore?", M, 712);
    ["yes", "two!", "no"].forEach((s, i) => { k.box(M + 64 + i * 60, 712); k.text(s, M + 79 + i * 60, 712, 10, { font: k.f.serifItal }); });
    k.polaroid(330, 330, 200, 226, 3, "from where I stood");
    k.tape(432, 330, 70, 16, -4, k.p.pop, "stripe");
    k.label("Went with", 330, 600); k.rules(330, 622, W - M - 330, 1);
    k.label("Song stuck in my head", 330, 656); k.rules(330, 678, W - M - 330, 1);
    k.label("Goosebumps at", 330, 712); k.rules(330, 734, W - M - 330, 1);
    k.footer("nightlife");
  },
};

const nature: Record<string, PageFn> = {
  "trail-log"(k) {
    k.paper();
    mountains(k, W - 250, 20, 210, 110, "#9fb2a6", k.p.accent);
    pine(k, W - 60, 128, 40, k.p.ink); pine(k, W - 230, 128, 30, k.p.ink);
    k.heading("No. 01 · nature edition", "Trail log");
    k.field("Trail", M, 160, 330); k.field("Date", 350, 160, W - M);
    k.field("Start", M, 186, 200); k.field("Finish", 216, 186, 380); k.field("Time", 396, 186, W - M);
    const st: [string, string][] = [["Distance", "km"], ["Up", "m"], ["Down", "m"], ["Highest", "m"]];
    st.forEach(([a, u], i) => {
      const w = (W - M * 2 - 36) / 4, x = M + i * (w + 12);
      k.rect(x, 206, w, 58, { fill: k.p.card });
      k.label(a, x + 10, 222);
      k.text(u, x + w - 10, 254, 10, { font: k.f.serifItal, color: k.p.accent, align: "right" });
    });
    k.label("Elevation, sketch it", M, 294);
    const gx = M, gy = 304, gw = W - M * 2, gh = 140;
    k.rect(gx, gy, gw, gh, { fill: k.p.card });
    for (let i = 1; i < 12; i++) k.line(gx + (gw * i) / 12, gy, gx + (gw * i) / 12, gy + gh, k.p.soft, 0.5);
    for (let i = 1; i < 5; i++) k.line(gx, gy + (gh * i) / 5, gx + gw, gy + (gh * i) / 5, k.p.soft, 0.5);
    k.path(`M${gx + 10} ${gy + gh - 14} C${gx + 80} ${gy + gh - 30} ${gx + 120} ${gy + 40} ${gx + 200} ${gy + 60}`, { stroke: k.p.pop, width: 1.2, dash: [3, 3] });
    k.text("start drawing here", gx + 206, gy + 64, 8, { font: k.f.serifItal, color: k.p.pop });
    k.label("Weather", M, 480);
    ["sun", "cloud", "rain", "wind", "snow"].forEach((s, i) => { k.box(M + i * 62, 502); k.text(s, M + 14 + i * 62, 502, 10, { font: k.f.serifItal }); });
    k.label("Effort", 380, 480);
    k.rating(386, 500, 5, (a, b) => boot(k, a, b), 18);
    k.label("Spotted", M, 540);
    ["a waterfall", "the summit", "wildlife", "wildflowers", "a lake", "golden hour", "nobody else", "a perfect rock"].forEach((s, i) => {
      const x = M + (i % 4) * 128, y = 562 + Math.floor(i / 4) * 22; k.box(x, y); k.text(s, x + 14, y, 10, { font: k.f.serifItal });
    });
    k.label("Notes from the trail", M, 628); k.rules(M, 652, W - M * 2, 6, 22);
    fern(k, W - M - 8, 640, 70, 200, k.p.accent);
    k.footer("nature");
  },
  "field-notes"(k) {
    k.paper();
    k.heading("No. 02 · nature edition", "Field notes");
    fern(k, W - 70, 120, 90, -120, k.p.accent);
    fern(k, W - 120, 120, 60, -150, "#8aa17c");
    k.field("Where", M, 124, 360);
    k.text("press it, tape it, name it", M, 146, 10, { font: k.f.serifItal, color: k.p.accent });
    const cw = (W - M * 2 - 30) / 3, ch = 250;
    for (let i = 0; i < 6; i++) {
      const x = M + (i % 3) * (cw + 15), y = 168 + Math.floor(i / 3) * (ch + 18);
      k.rect(x, y, cw, ch, { fill: k.p.card });
      k.rect(x + 10, y + 10, cw - 20, ch - 80, { stroke: k.p.soft, width: 0.8 });
      k.tape(x + 22, y + 18, 40, 12, -40, i % 2 ? k.p.pop : "#8aa17c", "plain");
      k.tape(x + cw - 22, y + ch - 78, 40, 12, -40, i % 2 ? k.p.pop : "#8aa17c", "plain");
      // a label tag tied on with a string
      const lx = x + 10, ly = y + ch - 62;
      k.path(`M${lx} ${ly + 14} L${lx + 12} ${ly} L${lx + cw - 20} ${ly} L${lx + cw - 20} ${ly + 52} L${lx + 12} ${ly + 52} Z`, { fill: "#f6eedb", stroke: k.p.pop, width: 0.9 });
      k.circle(lx + 13, ly + 26, 3, { stroke: k.p.pop, width: 0.9 });
      k.text(`no. ${String(i + 1).padStart(2, "0")}`, lx + 24, ly + 14, 8, { font: k.f.typeBold, color: k.p.pop });
      k.line(lx + 24, ly + 30, lx + cw - 28, ly + 30, k.p.soft);
      k.line(lx + 24, ly + 45, lx + cw - 28, ly + 45, k.p.soft);
    }
    k.label("Sketch", M, 718);
    k.rect(M, 728, W - M * 2, 62, { stroke: k.p.accent, dash: true, width: 0.9 });
    k.footer("nature");
  },
  "wild-day"(k) {
    k.paper();
    k.heading("No. 03 · nature edition", "A wild day");
    k.field("Date", M, 124, 240); k.field("Place", 260, 124, W - M);
    // big landscape frame with a sketched horizon inside
    const fx = M, fy = 146, fw = W - M * 2, fh = 250;
    k.rect(fx + 4, fy + 5, fw, fh, { fill: "#000000", opacity: 0.07 });
    k.rect(fx, fy, fw, fh, { fill: "#ffffff" });
    k.rect(fx + 12, fy + 12, fw - 24, fh - 52, { fill: "#e4e8dc" });
    mountains(k, fx + 12, fy + 100, fw - 24, fh - 152, "#c3cfc4", "#a9bba4");
    k.text("glue your best view here", fx + fw / 2, fy + fh - 16, 10, { font: k.f.serifItal, color: k.p.ink, align: "center", opacity: 0.55 });
    k.tape(fx + 30, fy + 8, 70, 16, -14, k.p.pop, "grid");
    k.tape(fx + fw - 30, fy + 8, 70, 16, 14, "#8aa17c", "stripe");
    const y = 432, cw = (W - M * 2 - 24) / 3;
    [["I heard", "birds, a river..."], ["I smelled", "pine, rain..."], ["I touched", "moss, cold water..."]].forEach(([a, hint], i) => {
      const x = M + i * (cw + 12);
      k.rect(x, y, cw, 120, { fill: k.p.card });
      k.label(a, x + 12, y + 20);
      k.text(hint, x + 12, y + 36, 8.5, { font: k.f.serifItal, color: k.p.accent, opacity: 0.7 });
      k.rules(x + 12, y + 60, cw - 24, 3, 20);
    });
    k.label("Sky at dusk", M, 592);
    for (let i = 0; i < 5; i++) k.circle(M + 12 + i * 30, 618, 11, { stroke: k.p.accent, width: 1 });
    k.text("colour it in", M + 160, 622, 8.5, { font: k.f.serifItal, color: k.p.accent });
    k.label("Packed, worth it", 330, 592);
    ["water", "snacks", "layers", "map", "camera"].forEach((s, i) => { const x = 330 + (i % 3) * 74, yy = 614 + Math.floor(i / 3) * 20; k.box(x, yy); k.text(s, x + 14, yy, 10, { font: k.f.serifItal }); });
    k.label("What the day taught me", M, 676); k.rules(M, 700, W - M * 2, 4, 22);
    pine(k, W - M - 14, 668, 34, k.p.accent);
    k.footer("nature");
  },
};

const covers: Record<string, { title: string; pages: string[]; motif: (k: Kit) => void }> = {
  matcha: {
    title: "The matcha set", pages: ["Café crawl", "Tasting notes", "Slow morning"],
    motif: (k) => { bowl(k, W / 2 - 14, 420, 70); for (let i = 0; i < 9; i++) leaf(k, 120 + rand() * 360, 230 + rand() * 90, 9, k.p.soft, k.p.accent); },
  },
  nightlife: {
    title: "The nightlife set", pages: ["Night out", "Night market crawl", "Gig & setlist"],
    motif: (k) => {
      k.rect(0, 0, W, H * 0.62, { fill: k.p.night! });
      for (let i = 0; i < 120; i++) k.circle(rand() * W, rand() * H * 0.6, 0.5 + rand() * 1.3, { fill: "#ffffff", opacity: 0.3 + rand() * 0.6 });
      moon(k, W / 2, 300, 80, "#f6e7b8", k.p.night!);
      sparkle(k, 160, 180, 12, "#f2c14e"); sparkle(k, 440, 420, 9, "#f2c14e"); sparkle(k, 470, 150, 6, "#ffffff");
      for (let x = 0; x <= W; x += 22) k.circle(x, H * 0.62, 11, { fill: k.p.night! });
    },
  },
  nature: {
    title: "The nature set", pages: ["Trail log", "Field notes", "A wild day"],
    motif: (k) => {
      mountains(k, 40, 210, W - 80, 260, "#a9bbaf", k.p.accent);
      for (let i = 0; i < 7; i++) pine(k, 70 + i * 76, 470 - (i % 2) * 6, 50 + (i % 3) * 10, k.p.ink);
      k.circle(W - 140, 200, 30, { fill: "#e7b66a", opacity: 0.9 });
    },
  },
};

function cover(k: Kit, vibe: string) {
  const c = covers[vibe];
  const dark = vibe === "nightlife";
  k.paper();
  c.motif(k);
  k.label(`sojournal · ${vibe} edition`, W / 2, 86, { align: "center", color: dark ? "#f2c14e" : k.p.accent });
  const ty = dark ? 600 : 590;
  k.text(c.title, W / 2, ty, 46, { font: k.f.serifItal, color: k.p.ink, align: "center" });
  k.line(W / 2 - 90, ty + 18, W / 2 + 90, ty + 18, k.p.accent, 1);
  c.pages.forEach((p, i) => k.text(`${String(i + 1).padStart(2, "0")}   ${p}`, W / 2 - 80, ty + 50 + i * 22, 12, { font: k.f.serif, color: k.p.ink }));
  k.stamp(W - 140, 690, 86, 104, k.p.pop, (x, y, w, h) => {
    k.text(vibe === "matcha" ? "M" : vibe === "nightlife" ? "N" : "W", x + w / 2, y + h / 2 + 14, 40, { font: k.f.serifItal, color: "#fffdf7", align: "center" });
    k.label("free", x + w / 2, y + h - 10, { size: 6, color: "#fffdf7", align: "center" });
  });
  k.tape(W - 150, 690, 60, 16, -30, k.p.soft, "stripe");
  k.footer(vibe);
}

const sets: Record<string, Record<string, PageFn>> = { matcha, nightlife, nature };

async function newDoc() {
  const doc = await PDFDocument.create();
  doc.setTitle("Sojournal printable"); doc.setAuthor("Sojournal"); doc.setCreator("Sojournal");
  doc.setCreationDate(new Date("2026-12-14T00:00:00Z")); doc.setModificationDate(new Date("2026-12-14T00:00:00Z"));
  const f: Fonts = {
    serif: await doc.embedFont(StandardFonts.TimesRoman), serifBold: await doc.embedFont(StandardFonts.TimesRomanBold),
    serifItal: await doc.embedFont(StandardFonts.TimesRomanBoldItalic), type: await doc.embedFont(StandardFonts.Courier),
    typeBold: await doc.embedFont(StandardFonts.CourierBold), sans: await doc.embedFont(StandardFonts.Helvetica),
  };
  return { doc, f };
}

const thumb = (pdf: string, out: string) => execFileSync("pdftoppm", ["-png", "-r", "72", "-singlefile", pdf, out]);

(async () => {
  for (const [vibe, pages] of Object.entries(sets)) {
    const full = await newDoc();
    seed = 11; cover(new Kit(full.doc.addPage([W, H]), full.f, pal[vibe]), vibe);
    for (const [slug, draw] of Object.entries(pages)) {
      const one = await newDoc();
      seed = 7; draw(new Kit(one.doc.addPage([W, H]), one.f, pal[vibe]));
      const file = `${OUT}/${vibe}-${slug}.pdf`;
      fs.writeFileSync(file, await one.doc.save());
      thumb(file, `${OUT}/${vibe}-${slug}`);
      seed = 7; draw(new Kit(full.doc.addPage([W, H]), full.f, pal[vibe]));
    }
    const file = `${OUT}/${vibe}-set.pdf`;
    fs.writeFileSync(file, await full.doc.save());
    thumb(file, `${OUT}/${vibe}-set`);
  }
  console.log("done");
})();
