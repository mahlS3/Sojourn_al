import { SYNCED_TABLES } from "@/journal/types";
import { ensureBackupSchema, GROUP_TRIPS_SQL } from "@/lib/backup-schema";
import { pool } from "@/lib/pg";
import { json, userIdFrom } from "@/lib/session";


const TABLES = new Set<string>(SYNCED_TABLES);
const MAX = 500;

type InRecord = { tbl: string; id: string; data: Record<string, unknown> };

/** Push: the phone sends changed records; the newest copy of each one wins. */
export async function POST(req: Request) {
  const userId = await userIdFrom(req);
  if (!userId) return json({ error: "signed_out" }, 401);
  const body = (await req.json().catch(() => null)) as { records?: InRecord[] } | null;
  const list = Array.isArray(body?.records) ? body!.records : null;
  if (!list || list.length > MAX) return json({ error: "bad_request" }, 400);

  // One row per record, newest kept, so the upsert never touches a row twice.
  const rows = new Map<string, Record<string, unknown>>();
  for (const r of list) {
    if (!r || typeof r.id !== "string" || !TABLES.has(r.tbl) || !r.data || typeof r.data !== "object") {
      return json({ error: "bad_record" }, 400);
    }
    const data = { ...r.data };
    delete data.upload; // upload progress belongs to each device
    if (r.tbl === "media" && data.deviceOnly) continue; // passport scans and the like never leave the phone
    const updatedAt = Number(data.updatedAt) || 0;
    const key = `${r.tbl}:${r.id}`;
    const prev = rows.get(key);
    if (prev && Number(prev.updated_at) >= updatedAt) continue;
    rows.set(key, {
      tbl: r.tbl,
      id: r.id,
      trip_id: r.tbl === "trips" ? r.id : typeof data.tripId === "string" ? data.tripId : null,
      data: { ...data, id: r.id },
      updated_at: updatedAt,
      deleted: !!data.deleted,
    });
  }
  if (!rows.size) return json({ saved: 0 });

  await ensureBackupSchema();
  const res = await pool.query(
    `INSERT INTO sj_records (user_id, tbl, id, trip_id, data, updated_at, deleted)
     SELECT $1, r.tbl, r.id, r.trip_id, r.data, r.updated_at, r.deleted
     FROM jsonb_to_recordset($2::jsonb) AS r(tbl text, id text, trip_id text, data jsonb, updated_at bigint, deleted boolean)
     ON CONFLICT (user_id, tbl, id) DO UPDATE SET
       data = EXCLUDED.data, trip_id = EXCLUDED.trip_id, updated_at = EXCLUDED.updated_at,
       deleted = EXCLUDED.deleted, seq = nextval(pg_get_serial_sequence('sj_records', 'seq'))
     WHERE (sj_records.updated_at, COALESCE((sj_records.data->>'version')::int, 0))
         < (EXCLUDED.updated_at, COALESCE((EXCLUDED.data->>'version')::int, 0))`,
    [userId, JSON.stringify([...rows.values()])],
  );
  return json({ saved: res.rowCount ?? 0 });
}

/**
 * Pull: everything changed since the phone's cursor in this account, and in trips it plans with others.
 * Anything someone else marked private stays theirs.
 */
export async function GET(req: Request) {
  const userId = await userIdFrom(req);
  if (!userId) return json({ error: "signed_out" }, 401);
  const since = Math.max(0, Number(new URL(req.url).searchParams.get("since")) || 0);
  await ensureBackupSchema();
  const res = await pool.query<{ tbl: string; id: string; data: Record<string, unknown>; seq: string }>(
    `SELECT tbl, id, data, seq FROM sj_records
     WHERE seq > $2 AND (
       user_id = $1
       OR (trip_id IN (${GROUP_TRIPS_SQL}) AND COALESCE((data->>'private')::boolean, false) = false)
     )
     ORDER BY seq LIMIT $3`,
    [userId, since, MAX + 1],
  );
  const more = res.rows.length > MAX;
  const rows = res.rows.slice(0, MAX);
  return json({
    records: rows.map((r) => ({ tbl: r.tbl, id: r.id, data: r.data })),
    cursor: rows.length ? Number(rows[rows.length - 1].seq) : since,
    more,
  });
}
