"use client";

import { makeSizes } from "@/lib/journal/media";
import { buildBangkokDoc, SEED_PHOTOS } from "@/lib/journal/seed";
import { putBlob, saveTrip } from "@/lib/journal/store";
import { nowIso, uid } from "@/lib/journal/time";
import type { Media } from "@/lib/journal/types";

/** Loads the Bangkok demo trip, with the story photos placed on their days. */
export async function loadBangkokDemo(onProgress?: (done: number, total: number) => void): Promise<string> {
  const doc = buildBangkokDoc();
  let done = 0;
  for (const p of SEED_PHOTOS) {
    try {
      const res = await fetch(p.src);
      const blob = await res.blob();
      const sizes = await makeSizes(blob);
      if (!sizes) continue;
      const id = uid();
      await putBlob(`${id}:thumb`, sizes.thumb);
      await putBlob(`${id}:preview`, sizes.preview);
      const date = p.day ? doc.days[p.day - 1].date : null;
      const item = p.item ? doc.items.find((i) => i.title === p.item) : undefined;
      const m: Media = {
        id,
        kind: "photo",
        name: p.src.split("/").pop() ?? "photo.jpg",
        mime: blob.type || "image/jpeg",
        size: blob.size,
        width: sizes.width,
        height: sizes.height,
        date,
        time: p.time,
        dateSource: date ? "exif_original" : "none",
        check: false,
        itemId: item?.id,
        placeId: item?.placeId,
        caption: p.caption,
        hasPreview: true,
        addedAt: nowIso(),
        visibility: "private",
      };
      doc.media.push(m);
      if (item?.review && !item.review.photoId) item.review.photoId = id;
    } catch {
      /* a missing demo photo just gets skipped */
    }
    onProgress?.(++done, SEED_PHOTOS.length);
  }
  doc.trip.coverMediaId = doc.media.find((m) => m.caption === "Before the dress rental")?.id ?? doc.media[0]?.id;
  await saveTrip(doc);
  return doc.trip.id;
}
