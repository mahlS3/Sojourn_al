// Builds the free printable templates in public/templates.
// Run with: npm run templates
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import fs from "node:fs/promises";
import path from "node:path";

const OUT = path.join(process.cwd(), "public", "templates");
const A4 = [595.28, 841.89];
const INK = rgb(0.11, 0.11, 0.1);
const LINE = rgb(0.75, 0.73, 0.7);
const M = 48;

async function page(title, subtitle, draw) {
  const doc = await PDFDocument.create();
  doc.setTitle(`Sojournal · ${title}`);
  doc.setAuthor("Sojournal");
  const serif = await doc.embedFont(StandardFonts.TimesRoman);
  const serifI = await doc.embedFont(StandardFonts.TimesRomanItalic);
  const sans = await doc.embedFont(StandardFonts.Helvetica);
  const p = doc.addPage(A4);
  const [w, h] = A4;
  p.drawText(title, { x: M, y: h - M - 26, size: 30, font: serif, color: INK });
  p.drawText(subtitle, { x: M, y: h - M - 48, size: 12, font: serifI, color: rgb(0.42, 0.39, 0.36) });
  p.drawText("sojournal", { x: w - M - 52, y: M - 20, size: 9, font: sans, color: LINE });
  const ctx = { p, w, h, serif, serifI, sans, top: h - M - 80 };
  draw(ctx);
  return doc.save();
}

const label = (c, text, x, y) =>
  c.p.drawText(text.toUpperCase(), { x, y, size: 8, font: c.sans, color: rgb(0.45, 0.43, 0.4) });
const hline = (c, x1, x2, y) =>
  c.p.drawLine({ start: { x: x1, y }, end: { x: x2, y }, thickness: 0.6, color: LINE });
const box = (c, x, y, w, h) =>
  c.p.drawRectangle({ x, y, width: w, height: h, borderColor: LINE, borderWidth: 0.8 });
const lines = (c, x1, x2, yTop, n, gap = 22) => {
  for (let i = 0; i < n; i++) hline(c, x1, x2, yTop - i * gap);
};

const templates = {
  "trip-at-a-glance": () =>
    page("Trip at a glance", "where, when, who, and the one thing you want to remember", (c) => {
      const R = c.w - M;
      let y = c.top;
      for (const f of ["Destination", "Dates", "Travelling with", "Where we stayed"]) {
        label(c, f, M, y);
        hline(c, M + 110, R, y - 2);
        y -= 30;
      }
      label(c, "Photo or sticker", M, y - 6);
      box(c, M, y - 250, R - M, 236);
      y -= 280;
      label(c, "Best moment", M, y);
      lines(c, M, R, y - 22, 4);
      y -= 130;
      label(c, "Something I almost didn't notice", M, y);
      lines(c, M, R, y - 22, 4);
    }),
  "daily-page": () =>
    page("Today", "one page a day, as messy as you like", (c) => {
      const R = c.w - M;
      let y = c.top;
      label(c, "Date", M, y);
      hline(c, M + 40, M + 200, y - 2);
      label(c, "Weather", M + 230, y);
      hline(c, M + 290, R, y - 2);
      y -= 40;
      box(c, M, y - 220, (R - M) / 2 - 8, 220);
      box(c, M + (R - M) / 2 + 8, y - 220, (R - M) / 2 - 8, 220);
      y -= 250;
      label(c, "What happened", M, y);
      lines(c, M, R, y - 22, 10);
      y -= 260;
      label(c, "Ate", M, y);
      hline(c, M + 30, M + 230, y - 2);
      label(c, "Mood", M + 260, y);
      hline(c, M + 300, R, y - 2);
    }),
  "expense-log": () =>
    page("Expense log", "keep the receipts, or just write them here", (c) => {
      const R = c.w - M;
      const cols = [M, M + 70, M + 300, M + 400, R];
      const heads = ["Date", "What", "Category", "Amount"];
      let y = c.top;
      heads.forEach((t, i) => label(c, t, cols[i] + 4, y));
      y -= 8;
      for (let i = 0; i <= 24; i++) hline(c, M, R, y - i * 24);
      for (const x of cols) c.p.drawLine({ start: { x, y }, end: { x, y: y - 24 * 24 }, thickness: 0.6, color: LINE });
      y -= 24 * 24 + 30;
      label(c, "Total", cols[3] - 40, y);
      hline(c, cols[3], R, y - 2);
    }),
  "packing-list": () =>
    page("Packing list", "tick it off, then forget about it", (c) => {
      const R = c.w - M;
      const colW = (R - M) / 2 - 12;
      const groups = ["Clothes", "Toiletries", "Documents", "Tech", "For the journal", "Other"];
      groups.forEach((g, i) => {
        const x = M + (i % 2) * (colW + 24);
        const yTop = c.top - Math.floor(i / 2) * 215;
        label(c, g, x, yTop);
        for (let k = 0; k < 8; k++) {
          const y = yTop - 22 - k * 22;
          box(c, x, y - 1, 9, 9);
          hline(c, x + 16, x + colW, y - 2);
        }
      });
    }),
};

await fs.mkdir(OUT, { recursive: true });
for (const [name, make] of Object.entries(templates)) {
  await fs.writeFile(path.join(OUT, `${name}.pdf`), await make());
  console.log("wrote", name);
}
