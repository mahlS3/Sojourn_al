"use client";

import { createStore, del, delMany, get, keys, set, type UseStore } from "idb-keyval";
import type { TripDoc, TripSummary } from "./types";

/**
 * On-device storage. Two IndexedDB databases:
 *   sojournal-trips: one TripDoc per trip under trip:{id}
 *   sojournal-media: photo and file bytes under {mediaId}:thumb / :preview / :orig and att:{id}
 * Nothing leaves the device in Phase 1's demo; photos are private by default.
 */

let tripsStore: UseStore | null = null;
let mediaStore: UseStore | null = null;

function trips(): UseStore {
  return (tripsStore ??= createStore("sojournal-trips", "docs"));
}
function media(): UseStore {
  return (mediaStore ??= createStore("sojournal-media", "blobs"));
}

export async function listTrips(): Promise<TripSummary[]> {
  const ks = (await keys(trips())).filter((k): k is string => typeof k === "string" && k.startsWith("trip:"));
  const docs = await Promise.all(ks.map((k) => get<TripDoc>(k, trips())));
  return docs
    .filter((d): d is TripDoc => !!d)
    .map((d) => ({
      id: d.trip.id,
      title: d.trip.title,
      startDate: d.trip.startDate,
      endDate: d.trip.endDate,
      coverMediaId: d.trip.coverMediaId ?? d.media.find((m) => m.hasPreview)?.id,
      updatedAt: d.trip.updatedAt,
    }))
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
}

export function loadTrip(id: string): Promise<TripDoc | undefined> {
  return get<TripDoc>(`trip:${id}`, trips());
}

export function saveTrip(doc: TripDoc): Promise<void> {
  return set(`trip:${doc.trip.id}`, doc, trips());
}

export async function deleteTrip(doc: TripDoc): Promise<void> {
  const blobKeys: string[] = [];
  for (const m of doc.media) blobKeys.push(`${m.id}:thumb`, `${m.id}:preview`, `${m.id}:orig`);
  const atts = [
    ...doc.note.attachments,
    ...doc.items.flatMap((i) => i.attachments),
    ...Object.values(doc.checklists).flatMap((l) => l.flatMap((e) => e.attachments ?? [])),
  ];
  for (const a of atts) blobKeys.push(`att:${a.id}`);
  await delMany(blobKeys, media());
  await del(`trip:${doc.trip.id}`, trips());
}

export function putBlob(key: string, blob: Blob): Promise<void> {
  return set(key, blob, media());
}

export function getBlob(key: string): Promise<Blob | undefined> {
  return get<Blob>(key, media());
}

export function deleteBlobs(keysToDelete: string[]): Promise<void> {
  return delMany(keysToDelete, media());
}

/** Object URLs for thumbnails, cached for the page's lifetime. */
const urlCache = new Map<string, Promise<string | null>>();

export function blobUrl(key: string): Promise<string | null> {
  let p = urlCache.get(key);
  if (!p) {
    p = getBlob(key).then((b) => (b ? URL.createObjectURL(b) : null));
    urlCache.set(key, p);
  }
  return p;
}

export function forgetBlobUrl(key: string) {
  urlCache.delete(key);
}

/** Ask the browser not to clear this site's storage (section 5.1). */
export async function requestPersist(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

export async function storageEstimate(): Promise<{ usage: number; quota: number; persisted: boolean } | null> {
  try {
    const e = await navigator.storage.estimate();
    const persisted = (await navigator.storage.persisted?.()) ?? false;
    return { usage: e.usage ?? 0, quota: e.quota ?? 0, persisted };
  } catch {
    return null;
  }
}

export function bytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}
