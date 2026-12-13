import { createClient, type Client } from "@libsql/client";
import path from "node:path";

/**
 * libSQL: a local file in development, Turso in production (works on Vercel).
 *   DATABASE_URL         libsql://your-db.turso.io   (default: file:data/sojournal.db)
 *   DATABASE_AUTH_TOKEN  Turso token (not needed for a local file)
 * Shared by Better Auth and the waitlist.
 */
export const dbConfig = {
  url: process.env.DATABASE_URL ?? `file:${path.join(process.cwd(), "data", "sojournal.db")}`,
  authToken: process.env.DATABASE_AUTH_TOKEN,
};

let client: Client | null = null;
let ready: Promise<unknown> | null = null;

export async function getDb() {
  client ??= createClient(dbConfig);
  ready ??= client.execute(`CREATE TABLE IF NOT EXISTS waitlist (
    email TEXT PRIMARY KEY,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);
  await ready;
  return client;
}
