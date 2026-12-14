"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { loadTrip, saveTrip } from "@/lib/journal/store";
import { nowIso } from "@/lib/journal/time";
import type { TripDoc } from "@/lib/journal/types";

/** One trip, kept in memory and written to IndexedDB after every change (local-first: it shows straight away). */
export function useTrip(id: string) {
  const [doc, setDoc] = useState<TripDoc | null | undefined>(undefined);
  const latest = useRef<TripDoc | null>(null);
  const saving = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let alive = true;
    loadTrip(id).then((d) => {
      if (!alive) return;
      latest.current = d ?? null;
      setDoc(d ?? null);
    });
    return () => {
      alive = false;
    };
  }, [id]);

  const update = useCallback((fn: (draft: TripDoc) => void) => {
    const cur = latest.current;
    if (!cur) return;
    const next = structuredClone(cur);
    fn(next);
    next.trip.updatedAt = nowIso();
    latest.current = next;
    setDoc(next);
    saving.current = saving.current.then(() => saveTrip(next)).catch(() => {});
  }, []);

  return { doc, update };
}
