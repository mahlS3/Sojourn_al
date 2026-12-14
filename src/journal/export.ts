import { db } from "./db";
import { SYNCED_TABLES } from "./types";

/** A plain JSON copy of trip data (no photo files), so nothing is ever locked inside the browser. */
export async function exportJson(tripId?: string): Promise<Blob> {
  const d = db();
  const out: Record<string, unknown[]> = {};
  for (const t of SYNCED_TABLES) {
    const rows = (await d.table(t).toArray()) as { tripId?: string | null; id: string; deleted?: number }[];
    out[t] = rows.filter((r) => !r.deleted && (!tripId || (t === "trips" ? r.id === tripId : r.tripId === tripId)));
  }
  return new Blob([JSON.stringify({ app: "sojournal", version: 1, exportedAt: new Date().toISOString(), data: out }, null, 2)], {
    type: "application/json",
  });
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
