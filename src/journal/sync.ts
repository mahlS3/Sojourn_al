/**
 * Online backup (build plan, section 5), for one signed-in person.
 * Push: the outbox, in batches. Pull: everything newer than this phone's cursor.
 * Then photos: small and medium sizes up, and down for photos this phone hasn't got.
 * Originals and photos kept "on this phone only" never leave the device.
 * The newest copy of a record wins. Trips planned together come down too: everyone's
 * records for that trip, except what someone marked "only me".
 */
import { isSampleRecord } from "./sample";
import { db } from "./db";
import type { Base, Media, SyncedTable } from "./types";
import { SYNCED_TABLES } from "./types";

const BATCH = 200;

export type SyncState = {
  userId: string | null;
  running: boolean;
  lastOk: number | null;
  error: string | null;
};

const metaKey = (userId: string, k: string) => `sync:${userId}:${k}`;

async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db().meta.get(key))?.value as T | undefined;
}
async function setMeta(key: string, value: unknown) {
  await db().meta.put({ key, value });
}

export async function setSyncUser(userId: string | null) {
  await setMeta("sync:user", userId);
}

/** After joining a trip, read everything again from the start so the trip's older records arrive. */
export async function pullFromStart() {
  const userId = await getMeta<string | null>("sync:user");
  await syncNow(); // let any pass already running finish first
  if (userId) await setMeta(metaKey(userId, "cursor"), 0);
  await syncNow();
}

let running: Promise<void> | null = null;

/** Runs one backup pass. Safe to call often; overlapping calls share one run. */
export function syncNow(): Promise<void> {
  running ??= run().finally(() => {
    running = null;
  });
  return running;
}

async function run() {
  const userId = await getMeta<string | null>("sync:user");
  if (!userId || (typeof navigator !== "undefined" && !navigator.onLine)) return;
  await setMeta("sync:running", true);
  try {
    await push();
    await pull(userId);
    await uploadPhotos();
    await downloadPhotos();
    await setMeta(metaKey(userId, "lastOk"), Date.now());
    await setMeta("sync:error", null);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await setMeta("sync:error", msg);
    if (msg === "signed_out") await setSyncUser(null);
  } finally {
    await setMeta("sync:running", false);
  }
}

async function api(path: string, init?: RequestInit) {
  const res = await fetch(path, { credentials: "same-origin", ...init });
  if (res.status === 401) throw new Error("signed_out");
  if (!res.ok) throw new Error(`The backup server answered ${res.status}`);
  return res;
}

async function push() {
  const d = db();
  for (let round = 0; round < 50; round++) {
    const rows = await d.outbox.orderBy("seq").limit(BATCH).toArray();
    if (!rows.length) return;
    const seen = new Set<string>();
    const records: { tbl: SyncedTable; id: string; data: Base }[] = [];
    for (const r of rows) {
      const key = `${r.table}:${r.recordId}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const data = (await d.table(r.table).get(r.recordId)) as Base | undefined;
      // Sample trips on the test copy stay on this phone and never back up.
      if (data && !isSampleRecord(r.table, data as Base & { tripId?: string })) records.push({ tbl: r.table, id: r.recordId, data });
    }
    if (records.length) {
      await api("/api/sync", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ records }),
      });
    }
    const last = rows[rows.length - 1].seq!;
    await d.outbox.where("seq").belowOrEqual(last).delete();
  }
}

/** Puts a record from the server into this phone, unless the phone's copy is newer. Exported for tests. */
export async function applyRemote(tbl: string, data: Base & Record<string, unknown>) {
  if (!(SYNCED_TABLES as readonly string[]).includes(tbl)) return;
  const d = db();
  const t = d.table(tbl);
  await d.transaction("rw", [t, d.outbox], async () => {
    const local = (await t.get(data.id)) as (Base & Record<string, unknown>) | undefined;
    if (local) {
      const newer = local.updatedAt > data.updatedAt || (local.updatedAt === data.updatedAt && local.version >= data.version);
      if (newer) return;
      // A change waiting to go up wins over the server's copy.
      if (await d.outbox.where("recordId").equals(data.id).count()) return;
    }
    const row = { ...data } as Record<string, unknown>;
    if (tbl === "media") row.upload = local?.upload ?? "done";
    await t.put(row);
  });
}

async function pull(userId: string) {
  let cursor = (await getMeta<number>(metaKey(userId, "cursor"))) ?? 0;
  for (let round = 0; round < 200; round++) {
    const res = await api(`/api/sync?since=${cursor}`);
    const body = (await res.json()) as { records: { tbl: string; data: Base & Record<string, unknown> }[]; cursor: number; more: boolean };
    for (const r of body.records) await applyRemote(r.tbl, r.data);
    cursor = body.cursor;
    await setMeta(metaKey(userId, "cursor"), cursor);
    if (!body.more) return;
  }
}

async function uploadPhotos() {
  const d = db();
  const waiting = (await d.media.toArray()).filter(
    (m) => !m.deleted && !m.deviceOnly && !isSampleRecord("media", m) && (m.upload === "waiting" || m.upload === "thumb" || m.upload === "preview"),
  );
  for (const m of waiting) {
    for (const size of ["thumb", "preview"] as const) {
      if (m.upload === "preview" || (m.upload === "thumb" && size === "thumb")) continue;
      const row = await d.blobs.get(`${m.id}:${size}`);
      if (row) {
        await api(`/api/sync/blob?mediaId=${encodeURIComponent(m.id)}&size=${size}`, {
          method: "PUT",
          headers: { "content-type": row.blob.type || "image/jpeg" },
          body: row.blob,
        });
      }
      // Progress only; this field never syncs, so it skips the outbox.
      await d.media.update(m.id, { upload: size === "thumb" ? "thumb" : "done" });
      m.upload = size === "thumb" ? "thumb" : "done";
    }
  }
}

async function downloadPhotos() {
  const d = db();
  const media = (await d.media.toArray()).filter((m: Media) => !m.deleted && !m.deviceOnly);
  for (const m of media) {
    for (const size of ["thumb", "preview"] as const) {
      if (await d.blobs.get(`${m.id}:${size}`)) continue;
      if (await d.blobs.get(`${m.id}:original`)) continue;
      const res = await fetch(`/api/sync/blob?mediaId=${encodeURIComponent(m.id)}&size=${size}`, { credentials: "same-origin" });
      if (!res.ok) continue; // not uploaded yet from the other phone
      await d.blobs.put({ key: `${m.id}:${size}`, mediaId: m.id, size, blob: await res.blob() });
    }
  }
}

/** What the settings page shows: pending changes and photos still to go up. */
export async function backupCounts() {
  const d = db();
  const [changes, media] = await Promise.all([d.outbox.count(), d.media.toArray()]);
  const photos = media.filter((m) => !m.deleted && !m.deviceOnly && m.upload !== "done" && m.upload !== "local").length;
  return { changes, photos };
}

export async function readSyncState(): Promise<SyncState> {
  const userId = (await getMeta<string | null>("sync:user")) ?? null;
  return {
    userId,
    running: !!(await getMeta<boolean>("sync:running")),
    lastOk: userId ? ((await getMeta<number>(metaKey(userId, "lastOk"))) ?? null) : null,
    error: (await getMeta<string | null>("sync:error")) ?? null,
  };
}

/** Starts background backups: now, when the signal comes back, after changes, and every few minutes. */
export function startAutoSync(): () => void {
  let timer: ReturnType<typeof setTimeout> | null = null;
  const soon = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), 4000);
  };
  const onOnline = () => void syncNow();
  const onVisible = () => document.visibilityState === "visible" && void syncNow();
  window.addEventListener("online", onOnline);
  document.addEventListener("visibilitychange", onVisible);
  const d = db();
  const onChange = () => soon();
  d.outbox.hook("creating", onChange);
  const every = setInterval(() => void syncNow(), 5 * 60_000);
  void syncNow();
  return () => {
    window.removeEventListener("online", onOnline);
    document.removeEventListener("visibilitychange", onVisible);
    d.outbox.hook("creating").unsubscribe(onChange);
    clearInterval(every);
    if (timer) clearTimeout(timer);
  };
}
