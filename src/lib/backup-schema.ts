import { pool } from "./pg";

/**
 * Tables for online backup. Better Auth's own tables already exist (the live site made them).
 * Never touches the waitlist.
 *   sj_records: one row per journal record (trip, day, item, photo details…), newest copy wins.
 *   Photo files live in private Supabase Storage, not in Postgres.
 *   sj_shares: read-only trip pages anyone with the link can open (a snapshot the owner chose to publish).
 *   sj_members / sj_invites: trips planned together. Members read and write that trip's records.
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
  await pool.query(`CREATE INDEX IF NOT EXISTS sj_records_trip_seq ON sj_records (trip_id, seq)`);
  await pool.query(`CREATE TABLE IF NOT EXISTS sj_shares (
    token TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    trip_id TEXT NOT NULL,
    snapshot JSONB NOT NULL,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT false
  )`);
  await pool.query(`CREATE INDEX IF NOT EXISTS sj_shares_owner ON sj_shares (user_id, trip_id)`);
  await pool.query(`ALTER TABLE sj_shares ENABLE ROW LEVEL SECURITY`);
  await pool.query(`CREATE TABLE IF NOT EXISTS sj_members (
    trip_id TEXT NOT NULL,
    owner_id TEXT NOT NULL,
    member_id TEXT NOT NULL,
    joined_at BIGINT NOT NULL,
    PRIMARY KEY (trip_id, member_id)
  )`);
  await pool.query(`CREATE INDEX IF NOT EXISTS sj_members_member ON sj_members (member_id)`);
  await pool.query(`ALTER TABLE sj_members ENABLE ROW LEVEL SECURITY`);
  await pool.query(`CREATE TABLE IF NOT EXISTS sj_invites (
    token TEXT PRIMARY KEY,
    trip_id TEXT NOT NULL,
    owner_id TEXT NOT NULL,
    created_at BIGINT NOT NULL,
    revoked BOOLEAN NOT NULL DEFAULT false
  )`);
  await pool.query(`ALTER TABLE sj_invites ENABLE ROW LEVEL SECURITY`);
}

/** Trips this account plans with others: ones it owns that have members, and ones it joined. */
export const GROUP_TRIPS_SQL = `SELECT trip_id FROM sj_members WHERE member_id = $1 OR owner_id = $1`;

export function ensureBackupSchema() {
  ready ??= migrate().catch((err) => {
    ready = null;
    throw err;
  });
  return ready;
}
