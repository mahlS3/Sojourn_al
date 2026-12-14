/// <reference lib="webworker" />
/**
 * media-worker (section 5.2): reads metadata from the ORIGINAL file before any
 * conversion, then decodes (HEIC via heic-to when the browser can't), and
 * makes a ~1600 px preview and a ~400 px thumbnail.
 */
import exifr from "exifr";

export type WorkerRequest = { id: number; file: File };
export type WorkerResponse =
  | {
      id: number;
      ok: true;
      exif: Record<string, string | undefined> | null;
      lat: number | null;
      lng: number | null;
      width: number;
      height: number;
      hash: string;
      preview: Blob;
      thumb: Blob;
    }
  | { id: number; ok: false; error: string };

const PREVIEW = 1600;
const THUMB = 400;

function isHeic(file: File) {
  return /hei[cf]$/i.test(file.type) || /\.hei[cf]$/i.test(file.name);
}

async function readExif(file: File) {
  try {
    const tags = await exifr.parse(file, {
      reviveValues: false,
      pick: [
        "DateTimeOriginal",
        "DateTimeDigitized",
        "CreateDate",
        "OffsetTimeOriginal",
        "OffsetTimeDigitized",
        "OffsetTime",
      ],
    });
    let lat: number | null = null;
    let lng: number | null = null;
    try {
      const gps = await exifr.gps(file);
      if (gps && Number.isFinite(gps.latitude) && Number.isFinite(gps.longitude)) {
        lat = gps.latitude;
        lng = gps.longitude;
      }
    } catch {
      /* no GPS */
    }
    const exif: Record<string, string | undefined> | null = tags
      ? Object.fromEntries(Object.entries(tags).map(([k, v]) => [k, v == null ? undefined : String(v)]))
      : null;
    return { exif, lat, lng };
  } catch {
    return { exif: null, lat: null, lng: null };
  }
}

async function decode(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file);
  } catch (err) {
    if (!isHeic(file)) throw err;
    const { heicTo } = await import("heic-to/next");
    return await heicTo({ blob: file, type: "bitmap" });
  }
}

async function resize(bmp: ImageBitmap, max: number, quality: number): Promise<Blob> {
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no 2d context");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, 0, 0, w, h);
  const webp = await canvas.convertToBlob({ type: "image/webp", quality });
  if (webp.type === "image/webp") return webp;
  // Safari can't encode WebP; JPEG is fine.
  return canvas.convertToBlob({ type: "image/jpeg", quality });
}

async function hashOf(file: File): Promise<string> {
  const head = await file.slice(0, 256 * 1024).arrayBuffer();
  const buf = new Uint8Array(head.byteLength + 8);
  buf.set(new Uint8Array(head), 0);
  new DataView(buf.buffer).setFloat64(head.byteLength, file.size);
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest).slice(0, 16), (b) => b.toString(16).padStart(2, "0")).join("");
}

self.onmessage = async (ev: MessageEvent<WorkerRequest>) => {
  const { id, file } = ev.data;
  try {
    // Metadata first, from the untouched original.
    const meta = await readExif(file);
    const hash = await hashOf(file);
    const bmp = await decode(file);
    const preview = await resize(bmp, PREVIEW, 0.82);
    const thumb = await resize(bmp, THUMB, 0.72);
    const res: WorkerResponse = {
      id,
      ok: true,
      ...meta,
      width: bmp.width,
      height: bmp.height,
      hash,
      preview,
      thumb,
    };
    bmp.close();
    (self as unknown as DedicatedWorkerGlobalScope).postMessage(res);
  } catch (err) {
    const res: WorkerResponse = { id, ok: false, error: err instanceof Error ? err.message : String(err) };
    (self as unknown as DedicatedWorkerGlobalScope).postMessage(res);
  }
};
