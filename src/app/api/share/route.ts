import { cleanSnapshot } from "@/journal/share-link";
import { ensureBackupSchema } from "@/lib/backup-schema";
import { pool } from "@/lib/pg";
import { json, userIdFrom } from "@/lib/session";
import { newToken } from "@/lib/shares";

const tripIdOk = (t: unknown): t is string => typeof t === "string" && /^[\w-]{1,64}$/.test(t);

/** The trip's live shared link, if there is one. */
export async function GET(req: Request) {
  const userId = await userIdFrom(req);
  if (!userId) return json({ error: "signed_out" }, 401);
  const tripId = new URL(req.url).searchParams.get("tripId");
  if (!tripIdOk(tripId)) return json({ error: "bad_request" }, 400);
  await ensureBackupSchema();
  const r = await pool.query<{ token: string; updated_at: string }>(
    `SELECT token, updated_at FROM sj_shares WHERE user_id = $1 AND trip_id = $2 AND NOT revoked ORDER BY created_at DESC LIMIT 1`,
    [userId, tripId],
  );
  const row = r.rows[0];
  return json(row ? { token: row.token, updatedAt: Number(row.updated_at) } : { token: null });
}

/** Makes the link, or refreshes what it shows. The link stays the same until it's turned off. */
export async function POST(req: Request) {
  const userId = await userIdFrom(req);
  if (!userId) return json({ error: "signed_out" }, 401);
  const body = (await req.json().catch(() => null)) as { tripId?: unknown; snapshot?: unknown } | null;
  const snapshot = cleanSnapshot(body?.snapshot);
  if (!tripIdOk(body?.tripId) || !snapshot) return json({ error: "bad_request" }, 400);
  if (JSON.stringify(snapshot).length > 1_500_000) return json({ error: "too_big" }, 413);
  await ensureBackupSchema();
  const now = Date.now();
  const upd = await pool.query<{ token: string }>(
    `UPDATE sj_shares SET snapshot = $3, updated_at = $4 WHERE user_id = $1 AND trip_id = $2 AND NOT revoked RETURNING token`,
    [userId, body!.tripId, JSON.stringify(snapshot), now],
  );
  if (upd.rows[0]) return json({ token: upd.rows[0].token, updatedAt: now });
  const token = newToken();
  await pool.query(
    `INSERT INTO sj_shares (token, user_id, trip_id, snapshot, created_at, updated_at) VALUES ($1, $2, $3, $4, $5, $5)`,
    [token, userId, body!.tripId, JSON.stringify(snapshot), now],
  );
  return json({ token, updatedAt: now });
}

/** Turns the link off. Anyone who opens it after this sees that it's gone. */
export async function DELETE(req: Request) {
  const userId = await userIdFrom(req);
  if (!userId) return json({ error: "signed_out" }, 401);
  const tripId = new URL(req.url).searchParams.get("tripId");
  if (!tripIdOk(tripId)) return json({ error: "bad_request" }, 400);
  await ensureBackupSchema();
  await pool.query(`UPDATE sj_shares SET revoked = true, snapshot = '{}'::jsonb WHERE user_id = $1 AND trip_id = $2`, [userId, tripId]);
  return json({ ok: true });
}
