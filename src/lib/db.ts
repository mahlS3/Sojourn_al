import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

/**
 * One local SQLite file for now (data/sojournal.db), shared by Better Auth and the waitlist.
 * Swap for a hosted database (Turso, Postgres, ...) before deploying to a serverless host,
 * where the file system is read-only.
 */
const DB_PATH = process.env.DATABASE_PATH ?? path.join(process.cwd(), "data", "sojournal.db");

let db: Database.Database | null = null;

export function getDb() {
  if (!db) {
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    db.exec(`CREATE TABLE IF NOT EXISTS waitlist (
      email TEXT PRIMARY KEY,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`);
  }
  return db;
}
