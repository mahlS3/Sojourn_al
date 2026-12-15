/**
 * Share this day (section 6.5): a 1080×1920 Story card drawn on Canvas 2D,
 * 3–4 photos tilted like pinned prints, the day title, places and the mark.
 */
import { getBlob } from "./media";
import { prettyDate } from "./time";

export type ShareCardInput = {
  tripTitle: string;
  dayNumber: number;
  date: string;
  title: string;
  threeWords: string;
  places: string[];
  mediaIds: string[];
};

const W = 1080;
const H = 1920;
const PAPER = "#f3e6d0";
const INK = "#172b46";
const MUTED = "#5f6575";
const ACCENT = "#9e302b";

function cssFont(varName: string, fallback: string) {
  if (typeof document === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return v ? `${v}, ${fallback}` : fallback;
}

async function loadBitmap(mediaId: string): Promise<ImageBitmap | null> {
  const blob = await getBlob(mediaId, "preview");
  if (!blob) return null;
  try {
    return await createImageBitmap(blob);
  } catch {
    return null;
  }
}

// A seeded random, so the same day draws the same way every time.
function rng(seed: number) {
  let s = seed || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function drawPrint(
  ctx: CanvasRenderingContext2D,
  bmp: ImageBitmap,
  cx: number,
  cy: number,
  w: number,
  h: number,
  angle: number,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);
  ctx.shadowColor = "rgba(0,0,0,0.22)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  const border = 22;
  ctx.fillStyle = "#faf3e6";
  ctx.fillRect(-w / 2 - border, -h / 2 - border, w + border * 2, h + border * 2 + 30);
  ctx.shadowColor = "transparent";
  // cover-crop the photo into the frame
  const s = Math.max(w / bmp.width, h / bmp.height);
  const sw = w / s;
  const sh = h / s;
  ctx.drawImage(bmp, (bmp.width - sw) / 2, (bmp.height - sh) / 2, sw, sh, -w / 2, -h / 2, w, h);
  // a strip of tape
  ctx.rotate(-angle * 1.6);
  ctx.fillStyle = "rgba(226, 211, 170, 0.78)";
  ctx.fillRect(-70, -h / 2 - border - 22, 140, 44);
  ctx.restore();
}

export async function drawShareCard(input: ShareCardInput): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  const serif = cssFont("--font-fraunces", "Georgia, serif");
  const hand = cssFont("--font-caveat", "cursive");
  const sans = cssFont("--font-inter", "system-ui, sans-serif");
  await document.fonts?.ready;

  // Paper and grain
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  const r = rng(input.date.split("-").reduce((a, b) => a * 31 + +b, 7));
  ctx.fillStyle = "rgba(0,0,0,0.035)";
  for (let i = 0; i < 9000; i++) ctx.fillRect(r() * W, r() * H, 2, 2);

  // Header
  ctx.fillStyle = MUTED;
  ctx.font = `600 34px ${sans}`;
  ctx.textBaseline = "top";
  ctx.fillText(
    `DAY ${String(input.dayNumber).padStart(2, "0")}  ·  ${prettyDate(input.date).toUpperCase()}  ·  ${input.tripTitle.toUpperCase()}`,
    80,
    110,
  );
  ctx.fillStyle = INK;
  ctx.font = `500 96px ${serif}`;
  const titleLines = wrap(ctx, input.title || prettyDate(input.date), W - 160).slice(0, 2);
  titleLines.forEach((l, i) => ctx.fillText(l, 80, 170 + i * 108));

  // Photos
  const bitmaps = (await Promise.all(input.mediaIds.slice(0, 4).map(loadBitmap))).filter(
    (b): b is ImageBitmap => !!b,
  );
  const top = 170 + titleLines.length * 108 + 60;
  const area = H - top - 430;
  const slots: [number, number, number, number, number][] =
    bitmaps.length <= 1
      ? [[W / 2, top + area / 2, 760, area - 120, -0.03]]
      : bitmaps.length === 2
        ? [
            [W / 2 - 150, top + area * 0.3, 560, area * 0.46, -0.06],
            [W / 2 + 150, top + area * 0.72, 560, area * 0.46, 0.05],
          ]
        : bitmaps.length === 3
          ? [
              [W / 2 - 170, top + area * 0.26, 500, area * 0.4, -0.07],
              [W / 2 + 190, top + area * 0.42, 460, area * 0.36, 0.06],
              [W / 2 - 90, top + area * 0.77, 560, area * 0.38, 0.02],
            ]
          : [
              [W / 2 - 220, top + area * 0.23, 440, area * 0.36, -0.07],
              [W / 2 + 220, top + area * 0.28, 440, area * 0.36, 0.06],
              [W / 2 - 200, top + area * 0.73, 440, area * 0.36, 0.04],
              [W / 2 + 230, top + area * 0.76, 440, area * 0.36, -0.05],
            ];
  bitmaps.forEach((b, i) => {
    const [cx, cy, w, h, a] = slots[i];
    // keep each photo's own shape inside its slot
    const ratio = b.width / b.height;
    let pw = w;
    let ph = w / ratio;
    if (ph > h) {
      ph = h;
      pw = h * ratio;
    }
    drawPrint(ctx, b, cx, cy, pw, ph, a + (r() - 0.5) * 0.02);
    b.close();
  });
  if (!bitmaps.length) {
    ctx.fillStyle = MUTED;
    ctx.font = `400 64px ${hand}`;
    ctx.fillText("no photos yet, just the day", 80, top + area / 2);
  }

  // Places and the three words
  let y = H - 400;
  if (input.places.length) {
    ctx.fillStyle = INK;
    ctx.font = `400 54px ${hand}`;
    const line = input.places.slice(0, 6).join("  ·  ");
    wrap(ctx, line, W - 160)
      .slice(0, 3)
      .forEach((l) => {
        ctx.fillText(l, 80, y);
        y += 66;
      });
  }
  if (input.threeWords.trim()) {
    ctx.fillStyle = ACCENT;
    ctx.font = `italic 400 50px ${serif}`;
    ctx.fillText(input.threeWords.trim(), 80, Math.max(y + 10, H - 220));
  }

  // The mark: sojourn(al), small but always there
  ctx.fillStyle = INK;
  ctx.font = `500 40px ${serif}`;
  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.fillText("sojourn(al)", W - 80, H - 90);
  ctx.textAlign = "left";

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/png"),
  );
}

/** Opens the native share sheet with the card, or downloads it. */
export async function shareCard(blob: Blob, fileName: string, text: string): Promise<"shared" | "downloaded" | "cancelled"> {
  const file = new File([blob], fileName, { type: "image/png" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], text });
      return "shared";
    } catch (err) {
      if ((err as Error).name === "AbortError") return "cancelled";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return "downloaded";
}
