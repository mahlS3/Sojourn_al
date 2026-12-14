"use client";

import { getBlob } from "./store";
import { shortDate } from "./time";
import type { TripDoc } from "./types";

/**
 * "Share this day" (section 6.5): a 1080×1920 Story card drawn on canvas, with 3–4 photos tilted like
 * pinned prints, the day's title, its places and a small Sojournal mark. Returns a PNG file.
 */

const W = 1080;
const H = 1920;

function fontVar(name: string, fallback: string) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v ? `${v}, ${fallback}` : fallback;
}

async function loadImage(blob: Blob): Promise<ImageBitmap | null> {
  try {
    return await createImageBitmap(blob);
  } catch {
    return null;
  }
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

export async function drawDayCard(doc: TripDoc, dayId: string): Promise<File> {
  const dayIndex = doc.days.findIndex((d) => d.id === dayId);
  const day = doc.days[dayIndex];
  const serif = fontVar("--font-fraunces", "Georgia, serif");
  const hand = fontVar("--font-caveat", "cursive");
  const sans = fontVar("--font-inter", "system-ui, sans-serif");
  try {
    await Promise.all([
      document.fonts.load(`italic 120px ${serif}`),
      document.fonts.load(`64px ${hand}`),
      document.fonts.load(`32px ${sans}`),
    ]);
  } catch {
    /* fall back to system fonts */
  }

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // Paper
  ctx.fillStyle = "#FBF7F0";
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(20,37,61,0.05)";
  for (let y = 0; y < H; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < W; x += 8) ctx.fillRect(x, y, 2, 2);

  // Header
  ctx.fillStyle = "#B8322A";
  ctx.font = `600 34px ${sans}`;
  ctx.textAlign = "left";
  ctx.fillText(`DAY ${String(dayIndex + 1).padStart(2, "0")} · ${shortDate(day.date).toUpperCase()}`, 90, 170);
  ctx.fillStyle = "#14253D";
  ctx.font = `italic 400 112px ${serif}`;
  const titleLines = wrap(ctx, day.title || doc.trip.title, W - 180).slice(0, 2);
  titleLines.forEach((l, i) => ctx.fillText(l, 84, 290 + i * 118));
  let y = 290 + titleLines.length * 118;
  if (day.threeWords) {
    ctx.fillStyle = "#5A6A80";
    ctx.font = `60px ${hand}`;
    ctx.fillText(day.threeWords, 90, y + 10);
    y += 40;
  }

  // Photos, tilted like pinned prints
  const media = doc.media
    .filter((m) => m.date === day.date && m.hasPreview)
    .sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));
  const reviewPhotos = new Set(doc.items.map((i) => i.review?.photoId).filter(Boolean));
  const picked = [...media.filter((m) => m.id === doc.trip.coverMediaId || reviewPhotos.has(m.id)), ...media].filter((m, i, a) => a.indexOf(m) === i).slice(0, 4);
  const top = y + 60;
  const layouts: Record<number, { x: number; y: number; w: number; r: number }[]> = {
    1: [{ x: W / 2, y: top + 480, w: 760, r: -3 }],
    2: [{ x: 410, y: top + 340, w: 540, r: -4 }, { x: 680, y: top + 860, w: 520, r: 5 }],
    3: [{ x: 380, y: top + 300, w: 480, r: -5 }, { x: 720, y: top + 560, w: 440, r: 6 }, { x: 400, y: top + 830, w: 440, r: 3 }],
    4: [{ x: 370, y: top + 280, w: 450, r: -5 }, { x: 730, y: top + 400, w: 410, r: 6 }, { x: 360, y: top + 760, w: 410, r: 4 }, { x: 730, y: top + 840, w: 390, r: -7 }],
  };
  const layout = layouts[picked.length] ?? [];
  const maxRatio = picked.length >= 3 ? 1.0 : 1.25;
  for (let i = 0; i < picked.length; i++) {
    const blob = (await getBlob(`${picked[i].id}:preview`)) ?? (await getBlob(`${picked[i].id}:thumb`));
    const img = blob && (await loadImage(blob));
    if (!img) continue;
    const s = layout[i];
    const ratio = img.height / img.width;
    const pw = s.w;
    const ph = Math.min(pw * ratio, pw * maxRatio);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate((s.r * Math.PI) / 180);
    ctx.shadowColor = "rgba(14,26,44,0.28)";
    ctx.shadowBlur = 30;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = "#fff";
    ctx.fillRect(-pw / 2 - 22, -ph / 2 - 22, pw + 44, ph + 90);
    ctx.shadowColor = "transparent";
    // crop to the frame
    const srcRatio = ph / pw;
    let sw = img.width;
    let sh = img.width * srcRatio;
    if (sh > img.height) {
      sh = img.height;
      sw = img.height / srcRatio;
    }
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, -pw / 2, -ph / 2, pw, ph);
    // tape
    ctx.fillStyle = i % 2 ? "rgba(226,169,59,0.75)" : "rgba(227,106,94,0.7)";
    ctx.rotate(((i % 2 ? 8 : -6) * Math.PI) / 180);
    ctx.fillRect(-80, -ph / 2 - 50, 160, 50);
    if (picked[i].caption) {
      ctx.rotate(((i % 2 ? -8 : 6) * Math.PI) / 180);
      ctx.fillStyle = "#14253D";
      ctx.font = `40px ${hand}`;
      ctx.textAlign = "center";
      let cap = picked[i].caption!;
      while (cap.length > 4 && ctx.measureText(cap).width > pw + 20) cap = cap.slice(0, -2).trimEnd();
      if (cap !== picked[i].caption) cap += "…";
      ctx.fillText(cap, 0, ph / 2 + 52);
      ctx.textAlign = "left";
    }
    ctx.restore();
    img.close();
  }

  // Places
  const places = doc.items
    .filter((it) => it.dayId === day.id && it.status !== "skipped")
    .map((it) => doc.places.find((p) => p.id === it.placeId)?.name)
    .filter((n): n is string => !!n)
    .filter((n, i, a) => a.indexOf(n) === i)
    .slice(0, 5);
  if (places.length) {
    ctx.font = `500 34px ${sans}`;
    const lines = wrap(ctx, places.join("  ·  "), W - 180).slice(0, 3);
    const boxTop = H - 260 - (lines.length - 1) * 48 - 50;
    ctx.fillStyle = "rgba(251,247,240,0.92)";
    ctx.fillRect(60, boxTop, W - 120, H - 230 - boxTop);
    ctx.fillStyle = "#14253D";
    lines.forEach((l, i) => ctx.fillText(l, 90, H - 260 - (lines.length - 1 - i) * 48));
  }

  // The mark
  ctx.fillStyle = "#14253D";
  ctx.font = `italic 400 56px ${serif}`;
  const sojourn = "Sojourn";
  const markX = W - 90 - ctx.measureText("Sojournal").width;
  ctx.fillText(sojourn, markX, H - 110);
  ctx.fillStyle = "#B8322A";
  ctx.fillText("al", markX + ctx.measureText(sojourn).width, H - 110);
  ctx.fillStyle = "#5A6A80";
  ctx.font = `30px ${sans}`;
  ctx.fillText(doc.trip.title, 90, H - 110);

  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png"));
  const name = `${doc.trip.title}-day-${String(dayIndex + 1).padStart(2, "0")}.png`.replace(/\s+/g, "-").toLowerCase();
  return new File([blob], name, { type: "image/png" });
}

/** Opens the native share sheet with the card, or downloads it where sharing files isn't supported. */
export async function shareFile(file: File, title: string): Promise<"shared" | "downloaded" | "cancelled"> {
  const data = { files: [file], title };
  if (typeof navigator.canShare === "function" && navigator.canShare(data)) {
    try {
      await navigator.share(data);
      return "shared";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "cancelled";
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  return "downloaded";
}
