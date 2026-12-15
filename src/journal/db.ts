/**
 * The on-device store (Dexie over IndexedDB). Every write lands here first and
 * shows straight away; the sync worker sends the outbox when there's signal.
 */
import Dexie, { type Table } from "dexie";
import type {
  Base,
  BlobRow,
  Cost,
  Day,
  DocRow,
  Item,
  Media,
  MediaLink,
  MetaRow,
  OutboxRow,
  PinnedNote,
  Place,
  Review,
  Route,
  SyncedTable,
  Trip,
} from "./types";

export class JournalDB extends Dexie {
  trips!: Table<Trip, string>;
  days!: Table<Day, string>;
  items!: Table<Item, string>;
  places!: Table<Place, string>;
  reviews!: Table<Review, string>;
  costs!: Table<Cost, string>;
  media!: Table<Media, string>;
  mediaLinks!: Table<MediaLink, string>;
  pinnedNotes!: Table<PinnedNote, string>;
  routes!: Table<Route, string>;
  docs!: Table<DocRow, string>;
  blobs!: Table<BlobRow, string>;
  outbox!: Table<OutboxRow, number>;
  meta!: Table<MetaRow, string>;

  constructor(name = "sojournal") {
    super(name);
    this.version(1).stores({
      trips: "id, updatedAt",
      days: "id, tripId, [tripId+date]",
      items: "id, tripId, dayId, placeId",
      places: "id, tripId",
      reviews: "id, tripId, itemId",
      costs: "id, tripId, dayId, itemId",
      media: "id, tripId, dayId, capturedDate, hash",
      mediaLinks: "id, tripId, mediaId, targetId",
      pinnedNotes: "id, tripId",
      blobs: "key, mediaId",
      outbox: "++seq, table, recordId",
      meta: "key",
    });
    // Phase 1.1: Routes link trips into one journey.
    this.version(2).stores({
      trips: "id, updatedAt, routeId",
      routes: "id, updatedAt",
    });
    // Trip documents, kept on this phone only (not synced).
    this.version(3).stores({
      docs: "id, tripId, itemId",
    });
  }
}

let _db: JournalDB | null = null;
export function db(): JournalDB {
  if (!_db) _db = new JournalDB();
  return _db;
}

export function uuid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  // Fallback for old browsers
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

type RowMap = {
  trips: Trip;
  days: Day;
  items: Item;
  places: Place;
  reviews: Review;
  costs: Cost;
  media: Media;
  mediaLinks: MediaLink;
  pinnedNotes: PinnedNote;
  routes: Route;
};
type TableRow<T extends SyncedTable> = RowMap[T];
type Meta = Pick<Base, "createdAt" | "updatedAt" | "version">;
type NewRow<R extends Base> = Omit<R, keyof Meta> & Partial<Meta>;

/** Creates or updates a record, bumps its version and queues it for sync. */
export async function save<T extends SyncedTable>(
  table: T,
  input: NewRow<TableRow<T>>,
): Promise<TableRow<T>> {
  const d = db();
  const t = d[table] as unknown as Table<Base, string>;
  const record = input as unknown as Partial<Base> & { id: string };
  return d.transaction("rw", [t, d.outbox], async () => {
    const prev = await t.get(record.id);
    const now = Date.now();
    const row = {
      ...(prev ?? {}),
      ...record,
      createdAt: prev?.createdAt ?? record.createdAt ?? now,
      updatedAt: now,
      version: (prev?.version ?? 0) + 1,
    } as Base;
    await t.put(row);
    await d.outbox.add({ table, recordId: record.id, at: now });
    return row as unknown as TableRow<T>;
  });
}

/** Changes a few fields of a record. */
export async function patch<T extends SyncedTable>(
  table: T,
  id: string,
  changes: Partial<TableRow<T>>,
): Promise<TableRow<T> | null> {
  const d = db();
  const t = d[table] as unknown as Table<Base, string>;
  return d.transaction("rw", [t, d.outbox], async () => {
    const prev = await t.get(id);
    if (!prev) return null;
    const now = Date.now();
    const row = { ...prev, ...(changes as Partial<Base>), updatedAt: now, version: prev.version + 1 };
    await t.put(row);
    await d.outbox.add({ table, recordId: id, at: now });
    return row as unknown as TableRow<T>;
  });
}

/** Deletes as a tombstone, so the delete can sync. */
export async function remove(table: SyncedTable, id: string): Promise<void> {
  await patch(table, id, { deleted: 1 } as never);
}

export const alive = <T extends { deleted?: 0 | 1 }>(r: T) => !r.deleted;
