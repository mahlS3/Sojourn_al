import { pool } from "./pg";

/**
 * Tables for online backup. Better Auth's own tables already exist (the live site made them).
 * Never touches the waitlist.
 *   sj_records: one row per journal record (trip, day, item, photo details…), newest copy wins.
 *   Photo files live in private Supabase Storage, not in Postgres.
 * Row level security with no policies keeps Supabase's public API out; this server owns the tables.
 */
let ready: Promise<void> | null = null;

async function migrate() {
  await pool.query(`CREATE TABLE IF NOT EXISTS sj_records (
    user_id TEXT NOT NULL,
    tbl TEXT NOT NULL,
    id TEXT NOT NULL,
    trip_id TEXT,
    data JSONB NOT NULL,
    updated_at BIGINT NOT NULL,
    deleted BOOLEAN NOT NULL DEFAULT false,
    seq BIGSERIAL,
    PRIMARY KEY (user_id, tbl, id)
  )`);
  await pool.query(`CREATE INDEX IF NOT EXISTS sj_records_user_seq ON sj_records (user_id, seq)`);
  await pool.query(`ALTER TABLE sj_records ENABLE ROW LEVEL SECURITY`);
}

export function ensureBackupSchema() {
  ready ??= migrate().catch((err) => {
    ready = null;
    throw err;
  });
  return ready;
}
