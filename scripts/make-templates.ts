// Generates printable A4 PDFs into public/templates. Run: npm run templates
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import fs from "node:fs";

const W = 595, H = 842;
const out = "public/templates";
fs.mkdirSync(out, { recursive: true });

type Ctx = { page: ReturnType<PDFDocument["addPage"]>; font: any; bold: any };
const hex = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);

async function make(slug: string, bg: string, ink: string, accent: string, title: string, draw: (c: Ctx) => void) {
  const doc = await PDFDocument.create();
  const page = doc.addPage([W, H]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: hex(bg) });
  page.drawText(title, { x: 48, y: H - 80, size: 28, font: bold, color: hex(ink) });
  page.drawLine({ start: { x: 48, y: H - 94 }, end: { x: W - 48, y: H - 94 }, thickness: 2, color: hex(accent) });
  page.drawText("sojournal", { x: W - 110, y: 28, size: 10, font, color: hex(accent) });
  draw({ page, font, bold });
  fs.writeFileSync(`${out}/${slug}.pdf`, await doc.save());
}
const lines = (c: Ctx, x: number, y: number, w: number, n: number, gap: number, color: string) => {
  for (let i = 0; i < n; i++) c.page.drawLine({ start: { x, y: y - i * gap }, end: { x: x + w, y: y - i * gap }, thickness: 0.6, color: hex(color) });
};
const box = (c: Ctx, x: number, y: number, w: number, h: number, accent: string) =>
  c.page.drawRectangle({ x, y, width: w, height: h, borderColor: hex(accent), borderWidth: 1.5, borderDashArray: [4, 3] });
const label = (c: Ctx, t: string, x: number, y: number, color: string, size = 11) => c.page.drawText(t, { x, y, size, font: c.font, color: hex(color) });

(async () => {
  await make("vintage-page", "#f8f0dc", "#4a3426", "#a4472f", "Postcards from ...", (c) => {
    box(c, 48, 440, 300, 270, "#a4472f"); label(c, "photo here", 60, 690, "#a4472f");
    box(c, 380, 610, 167, 100, "#a4472f"); label(c, "stamp / ticket", 392, 690, "#a4472f");
    label(c, "Date: ____________   Place: ____________________", 48, 410, "#4a3426", 12);
    lines(c, 48, 380, 499, 12, 24, "#a4472f");
  });
  await make("daily-log", "#ffffff", "#111111", "#111111", "Daily log", (c) => {
    label(c, "Date: ______________    Where: ____________________", 48, H - 124, "#111111", 12);
    ["Morning", "Afternoon", "Evening"].forEach((t, i) => {
      const y = H - 190 - i * 190;
      c.page.drawText(t, { x: 48, y, size: 14, font: c.bold, color: hex("#111111") });
      lines(c, 48, y - 24, 499, 5, 24, "#bbbbbb");
    });
    c.page.drawText("The moment I want to keep", { x: 48, y: 150, size: 14, font: c.bold, color: hex("#111111") });
    box(c, 48, 50, 499, 85, "#111111");
  });
  await make("packing-list", "#fff04d", "#1b1b1b", "#ff3d81", "PACK IT!", (c) => {
    ["Documents", "Clothes", "Toiletries", "Tech", "Fun stuff"].forEach((t, i) => {
      const x = i % 2 ? 310 : 48, y = H - 150 - Math.floor(i / 2) * 230;
      c.page.drawText(t, { x, y, size: 15, font: c.bold, color: hex("#1b1b1b") });
      for (let r = 0; r < 7; r++) {
        c.page.drawRectangle({ x, y: y - 28 - r * 24, width: 13, height: 13, borderColor: hex("#1b1b1b"), borderWidth: 1.5 });
        c.page.drawLine({ start: { x: x + 22, y: y - 26 - r * 24 }, end: { x: x + 230, y: y - 26 - r * 24 }, thickness: 0.6, color: hex("#1b1b1b") });
      }
    });
  });
  await make("ticket-keeper", "#1a1524", "#e9e3f5", "#c026d3", "Stubs & scraps", (c) => {
    for (let i = 0; i < 6; i++) {
      const x = 48 + (i % 2) * 260, y = 560 - Math.floor(i / 2) * 200;
      box(c, x, y, 239, 180, "#c026d3");
      label(c, `#${i + 1}  tape it in`, x + 10, y + 160, "#c026d3");
    }
  });
  await make("memory-grid", "#fff7fb", "#3a2a5c", "#ff6fae", "Memory grid", (c) => {
    for (let i = 0; i < 6; i++) {
      const x = 48 + (i % 2) * 260, y = 560 - Math.floor(i / 2) * 200;
      c.page.drawRectangle({ x, y, width: 239, height: 180, borderColor: hex("#ff6fae"), borderWidth: 3 });
      c.page.drawEllipse({ x: x + 140, y: y + 145, xScale: 85, yScale: 24, borderColor: hex("#ff6fae"), borderWidth: 1.5 });
      label(c, "say something...", x + 85, y + 142, "#3a2a5c", 10);
    }
  });
  console.log("templates written to", out);
})();
