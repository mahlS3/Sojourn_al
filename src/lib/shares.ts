import { randomBytes } from "node:crypto";
import type { TripSnapshot } from "@/journal/share-link";
import { ensureBackupSchema } from "./backup-schema";
import { pool } from "./pg";

export const newToken = () => randomBytes(18).toString("base64url");
export const tokenOk = (t: string) => /^[A-Za-z0-9_-]{16,64}$/.test(t);

/** A live shared trip, for the public page and its photos. */
export async function readShare(token: string): Promise<{ userId: string; snapshot: TripSnapshot; updatedAt: number } | null> {
  if (!tokenOk(token)) return null;
  await ensureBackupSchema();
  const r = await pool.query<{ user_id: string; snapshot: TripSnapshot; updated_at: string }>(
    `SELECT user_id, snapshot, updated_at FROM sj_shares WHERE token = $1 AND NOT revoked`,
    [token],
  );
  const row = r.rows[0];
  return row ? { userId: row.user_id, snapshot: row.snapshot, updatedAt: Number(row.updated_at) } : null;
}
