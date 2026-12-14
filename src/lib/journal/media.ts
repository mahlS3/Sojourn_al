"use client";

import { matchItem, resolveCaptureTime } from "./capture";
import { readExif } from "./exif";
import { putBlob } from "./store";
import { nowIso, uid } from "./time";
import type { Media, TripDoc } from "./types";

/**
 * The capture pipeline for one photo (section 5.2):
 *   1. read metadata from the original bytes, before any conversion
 *   2. work out the capture time: DateTimeOriginal → DateTimeDigitized → file name → file date (flagged) → undated
 *   3. move it into the trip's time zone when the photo says which offset it was taken in
 *   4. place: GPS, else the item planned at that time
 *   5. make a ~1600 px preview and a ~400 px thumbnail; the original stays on the device
 */

async function decode(file: Blob): Promise<ImageBitmap | HTMLImageElement | null> {
  try {
    return await createImageBitmap(file);
  } catch {
    // Safari before 17 and some formats: fall back to an <img>
    try {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.src = url;
      await img.decode();
      return img;
    } catch {
      return null;
    }
  }
}

async function resize(src: ImageBitmap | HTMLImageElement, max: number, quality: number): Promise<Blob | null> {
  const w = "naturalWidth" in src ? src.naturalWidth : src.width;
  const h = "naturalHeight" in src ? src.naturalHeight : src.height;
  const scale = Math.min(1, max / Math.max(w, h));
  const cw = Math.max(1, Math.round(w * scale));
  const ch = Math.max(1, Math.round(h * scale));
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(src, 0, 0, cw, ch);
  const webp = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", quality));
  if (webp && webp.type === "image/webp") return webp;
  return new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
}

export async function makeSizes(file: Blob): Promise<{ thumb: Blob; preview: Blob; width: number; height: number } | null> {
  const img = await decode(file);
  if (!img) return null;
  const width = "naturalWidth" in img ? img.naturalWidth : img.width;
  const height = "naturalHeight" in img ? img.naturalHeight : img.height;
  const [preview, thumb] = await Promise.all([resize(img, 1600, 0.82), resize(img, 400, 0.75)]);
  if ("close" in img) img.close();
  if (!preview || !thumb) return null;
  return { thumb, preview, width, height };
}

/** Runs the whole pipeline for one file and stores its bytes. Returns the new Media record. */
export async function importPhoto(file: File, doc: TripDoc, opts: { keepOriginal?: boolean; forceDayDate?: string } = {}): Promise<Media> {
  const buf = await file.arrayBuffer();
  const exif = readExif(buf);
  const when = resolveCaptureTime(file, exif, doc.trip);
  let date = when.date;
  let time = when.time;
  let source = when.source;
  if (!date && opts.forceDayDate) {
    date = opts.forceDayDate;
    source = "manual";
  }
  const item = matchItem(doc, date, time);
  const sizes = await makeSizes(file);
  const id = uid();
  if (sizes) {
    await putBlob(`${id}:thumb`, sizes.thumb);
    await putBlob(`${id}:preview`, sizes.preview);
  }
  if (opts.keepOriginal !== false || !sizes) await putBlob(`${id}:orig`, file);

  return {
    id,
    kind: /screenshot/i.test(file.name) ? "screenshot" : "photo",
    name: file.name,
    mime: file.type || "image/*",
    size: file.size,
    width: sizes?.width,
    height: sizes?.height,
    date,
    time,
    dateSource: source,
    check: when.check,
    tzOffset: when.tzOffset,
    lat: when.lat,
    lng: when.lng,
    itemId: item?.id,
    placeId: when.lat == null ? item?.placeId : undefined,
    hasPreview: !!sizes,
    addedAt: nowIso(),
    visibility: "private",
  };
}
