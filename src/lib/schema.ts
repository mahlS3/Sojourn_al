import { getSchema } from "better-auth/db";
import { getMigrations } from "better-auth/db/migration";
import { auth } from "./auth";
import { pool } from "./db";

/**
 * Supabase serves every table in the public schema through its REST API to anyone
 * holding the public anon key. Row level security with no policies closes that door,
 * while this server, which connects as the tables' owner, keeps full access.
 */
async function lockDown(tables: string[]) {
  for (const table of tables) {
    await pool.query(`ALTER TABLE "${table.replaceAll('"', '""')}" ENABLE ROW LEVEL SECURITY`);
  }
}

/**
 * Creates any missing tables: the waitlist and Better Auth's own tables.
 * Runs once per server instance, before the first query that needs them.
 * Safe to run again: it only adds what isn't there.
 */
let ready: Promise<void> | null = null;

async function migrate() {
  await pool.query(`CREATE TABLE IF NOT EXISTS waitlist (
    email TEXT PRIMARY KEY,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);
  // Set when someone leaves the list through the link in an email footer.
  await pool.query(`ALTER TABLE waitlist ADD COLUMN IF NOT EXISTS unsubscribed_at TIMESTAMPTZ`);

  const { toBeCreated, toBeAdded, runMigrations } = await getMigrations(auth.options);
  if (toBeCreated.length || toBeAdded.length) {
    await runMigrations();
    console.log(
      `schema: created ${toBeCreated.map((t) => t.table).join(", ") || "no tables"}; ` +
        `added columns to ${toBeAdded.map((t) => t.table).join(", ") || "no tables"}`,
    );
  } else {
    console.log("schema: waitlist and auth tables already in place");
  }

  const authTables = Object.keys(getSchema(auth.options));
  await lockDown(["waitlist", ...authTables]);
}

export function ensureSchema() {
  ready ??= migrate().catch((err) => {
    ready = null; // try again on the next request
    throw err;
  });
  return ready;
}
