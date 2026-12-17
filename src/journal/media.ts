/**
 * Photo import on the main thread: hands files to the media worker, then
 * works out the day and the plan item, and writes MediaAsset, MediaMetadata
 * and MediaLink (section 5.2, step 7). One photo is stored once.
 */
import { db, save, uuid } from "./db";
import { resolveCaptureTime } from "./capture-time";
import { matchItem } from "./place-match";
import type { WorkerRequest, WorkerResponse } from "./media.worker";
import type { Media, Trip } from "./types";
import { OWNER } from "./trip";

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, (r: WorkerResponse) => void>();

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL("./media.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (ev: MessageEvent<WorkerResponse>) => {
      const cb = pending.get(ev.data.id);
      pending.delete(ev.data.id);
      cb?.(ev.data);
    };
  }
  return worker;
}

function process(file: File): Promise<WorkerResponse> {
  return new Promise((resolve) => {
    const id = nextId++;
    pending.set(id, resolve);
    const req: WorkerRequest = { id, file };
    getWorker().postMessage(req);
  });
}

export type ImportOptions = {
  cameraClock?: "trip" | "home";
  /** Force the photos onto this item (e.g. the food photo on a review). */
  itemId?: string | null;
  /** Force onto this day when the photo has no date of its own. */
  fallbackDayId?: string | null;
  kind?: Media["kind"];
  deviceOnly?: boolean;
  onProgress?: (done: number, total: number) => void;
};

export type ImportSummary = {
  added: number;
  duplicates: number;
  undated: number;
  failed: number;
  matched: number;
  mediaIds: string[];
};

export async function importPhotos(trip: Trip, files: File[], opts: ImportOptions = {}): Promise<ImportSummary> {
  const sum: ImportSummary = { added: 0, duplicates: 0, undated: 0, failed: 0, matched: 0, mediaIds: [] };
  const d = db();
  const days = (await d.days.where("tripId").equals(trip.id).toArray()).filter((x) => !x.deleted);
  const dayByDate = new Map(days.map((x) => [x.date, x]));

  let i = 0;
  for (const file of files) {
    i++;
    const res = await process(file);
    opts.onProgress?.(i, files.length);
    if (!res.ok) {
      console.warn("photo import failed", file.name, res.error);
      sum.failed++;
      continue;
    }
    const dup = await d.media.where("hash").equals(res.hash).filter((m) => m.tripId === trip.id && !m.deleted).first();
    if (dup) {
      sum.duplicates++;
      sum.mediaIds.push(dup.id);
      continue;
    }

    const when = resolveCaptureTime({
      exif: res.exif,
      fileName: file.name,
      lastModified: file.lastModified,
      trip,
      cameraClock: opts.cameraClock ?? "trip",
    });

    let day = opts.deviceOnly ? null : when.date ? dayByDate.get(when.date) ?? null : null;
    if (!day && !opts.deviceOnly && opts.fallbackDayId && !when.date) day = days.find((x) => x.id === opts.fallbackDayId) ?? null;

    let itemId: string | null = opts.itemId ?? null;
    let placeId: string | null = null;
    if (!itemId && day) {
      const items = (await d.items.where("dayId").equals(day.id).toArray()).filter((x) => !x.deleted);
      const places = new Map(
        (await d.places.bulkGet(items.map((x) => x.placeId).filter(Boolean) as string[]))
          .filter(Boolean)
          .map((p) => [p!.id, p!]),
      );
      const m = matchItem(
        { time: when.hasTime && when.local ? when.local.slice(11, 16) : null, lat: res.lat, lng: res.lng },
        items.map((x) => ({
          id: x.id,
          startTime: x.startTime,
          endTime: x.endTime,
          status: x.status,
          place: x.placeId ? places.get(x.placeId) ?? null : null,
        })),
      );
      if (m) {
        itemId = m.itemId;
        placeId = items.find((x) => x.id === m.itemId)?.placeId ?? null;
        sum.matched++;
      }
    }

    const id = uuid();
    const isScreenshot = /screenshot|screen shot/i.test(file.name) || file.type === "image/png";
    await save("media", {
      id,
      tripId: trip.id,
      ownerId: OWNER,
      kind: opts.kind ?? (isScreenshot ? "screenshot" : "photo"),
      fileName: file.name,
      mime: file.type || "image/jpeg",
      width: res.width,
      height: res.height,
      hash: res.hash,
      capturedLocal: when.local,
      capturedDate: when.date,
      hasTime: when.hasTime,
      captureSource: when.source,
      needsCheck: when.needsCheck,
      suggestion: when.suggestion,
      tzOffset: when.offsetMinutes,
      lat: res.lat,
      lng: res.lng,
      placeId,
      dayId: day?.id ?? null,
      starred: false,
      deviceOnly: !!opts.deviceOnly,
      visibility: "private",
      upload: opts.deviceOnly ? "local" : "waiting",
    });
    await d.blobs.bulkPut([
      { key: `${id}:original`, mediaId: id, size: "original", blob: file },
      { key: `${id}:preview`, mediaId: id, size: "preview", blob: res.preview },
      { key: `${id}:thumb`, mediaId: id, size: "thumb", blob: res.thumb },
    ]);
    if (itemId) await linkMedia(trip.id, id, "item", itemId);
    else if (day) await linkMedia(trip.id, id, "day", day.id);
    if (!day && !opts.deviceOnly) sum.undated++;
    sum.added++;
    sum.mediaIds.push(id);
  }
  return sum;
}

export async function linkMedia(tripId: string, mediaId: string, targetType: "item" | "day" | "review" | "note", targetId: string) {
  const existing = await db()
    .mediaLinks.where("mediaId")
    .equals(mediaId)
    .filter((l) => !l.deleted && l.targetType === targetType && l.targetId === targetId)
    .first();
  if (existing) return existing;
  return save("mediaLinks", { id: uuid(), tripId, mediaId, targetType, targetId });
}

/** Moves an undated photo onto a day (drag-to-day or "use this date"). */
export async function setPhotoDay(media: Media, dayId: string, date: string, local?: string | null) {
  const d = db();
  await save("media", {
    ...media,
    dayId,
    capturedDate: date,
    capturedLocal: local ?? null,
    hasTime: !!local,
    captureSource: "manual",
    needsCheck: false,
    suggestion: null,
  });
  const links = await d.mediaLinks.where("mediaId").equals(media.id).filter((l) => !l.deleted).toArray();
  if (!links.some((l) => l.targetType === "item" || l.targetType === "day")) {
    await linkMedia(media.tripId, media.id, "day", dayId);
  }
  for (const l of links) {
    if (l.targetType === "day" && l.targetId !== dayId) await save("mediaLinks", { ...l, deleted: 1 });
  }
}

export async function getBlob(mediaId: string, size: "thumb" | "preview" | "original"): Promise<Blob | null> {
  const row = await db().blobs.get(`${mediaId}:${size}`);
  if (row) return row.blob;
  if (size !== "original") return (await db().blobs.get(`${mediaId}:original`))?.blob ?? null;
  return null;
}
