import { Pool } from "pg";

/**
 * Postgres (Supabase): accounts (Better Auth) and online backup of trips.
 *   Production: Supabase, through the Vercel integration (POSTGRES_URL, the pooled connection).
 *   Development: DATABASE_URL, or a local Postgres at postgres://postgres:postgres@localhost:5432/sojournal.
 */
const LOCAL_URL = "postgres://postgres:postgres@localhost:5432/sojournal";

function poolConfig() {
  const raw = process.env.POSTGRES_URL ?? process.env.DATABASE_URL ?? LOCAL_URL;
  const url = new URL(raw);
  const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
  // Supabase's URLs carry sslmode=require (which node-postgres now treats as full
  // certificate checking against Supabase's own CA) and a "supa" tag pg doesn't know.
  // Drop both and set SSL explicitly instead.
  url.searchParams.delete("sslmode");
  url.searchParams.delete("supa");
  return {
    connectionString: url.toString(),
    ssl: local ? undefined : { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 10_000,
  };
}

const globalForDb = globalThis as unknown as { sojournalPgPool?: Pool };

/** One pool per server instance (reused across hot reloads in dev). */
export const pool: Pool = (globalForDb.sojournalPgPool ??= new Pool(poolConfig()));
