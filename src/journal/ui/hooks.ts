"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { getBlob } from "../media";

// ---- Hash routing: one cached page serves every screen, so it opens offline.

function subscribeHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

export function useRoute(): string[] {
  const hash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash,
    () => "",
  );
  return hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
}

export function go(path: string, replace = false) {
  const h = "#/" + path.replace(/^\/+/, "");
  if (replace) history.replaceState(null, "", h);
  else window.location.hash = h;
  if (replace) window.dispatchEvent(new HashChangeEvent("hashchange"));
}

// ---- Photos

const urlCache = new Map<string, string>();

export function useBlobUrl(mediaId: string | null | undefined, size: "thumb" | "preview" = "thumb") {
  const key = mediaId ? `${mediaId}:${size}` : "";
  const [loaded, setLoaded] = useState<{ key: string; url: string } | null>(null);
  useEffect(() => {
    if (!mediaId || urlCache.has(`${mediaId}:${size}`)) return;
    const k = `${mediaId}:${size}`;
    let live = true;
    getBlob(mediaId, size).then((b) => {
      if (!b || !live) return;
      const u = URL.createObjectURL(b);
      urlCache.set(k, u);
      setLoaded({ key: k, url: u });
    });
    return () => {
      live = false;
    };
  }, [mediaId, size]);
  if (!key) return null;
  return urlCache.get(key) ?? (loaded?.key === key ? loaded.url : null);
}

// ---- Data

export function useTrip(tripId: string | undefined) {
  return useLiveQuery(async () => {
    if (!tripId) return null;
    const t = await db().trips.get(tripId);
    return t && !t.deleted ? t : null;
  }, [tripId]);
}

export function useDays(tripId: string | undefined) {
  return (
    useLiveQuery(async () => {
      if (!tripId) return [];
      const days = await db().days.where("tripId").equals(tripId).toArray();
      return days.filter((d) => !d.deleted).sort((a, b) => a.date.localeCompare(b.date));
    }, [tripId]) ?? []
  );
}

export function usePlaces(tripId: string | undefined) {
  return (
    useLiveQuery(async () => {
      if (!tripId) return new Map();
      const places = await db().places.where("tripId").equals(tripId).toArray();
      return new Map(places.filter((p) => !p.deleted).map((p) => [p.id, p]));
    }, [tripId]) ?? new Map()
  );
}

export function useOnline() {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener("online", cb);
      window.addEventListener("offline", cb);
      return () => {
        window.removeEventListener("online", cb);
        window.removeEventListener("offline", cb);
      };
    },
    () => navigator.onLine,
    () => true,
  );
}
