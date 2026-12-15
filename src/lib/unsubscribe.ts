import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { pool } from "./db";
import { ensureSchema } from "./schema";
import { SITE_URL } from "@/emails/brand";

/**
 * Leaving the waitlist without signing in: every email carries a link with the
 * address and a signature, so nobody can take someone else off the list.
 * Signed with UNSUBSCRIBE_SECRET, or BETTER_AUTH_SECRET when that isn't set.
 */
function secret() {
  const s = process.env.UNSUBSCRIBE_SECRET || process.env.BETTER_AUTH_SECRET;
  if (!s) throw new Error("Set UNSUBSCRIBE_SECRET or BETTER_AUTH_SECRET to sign unsubscribe links");
  return s;
}

export function unsubscribeToken(email: string) {
  return createHmac("sha256", secret()).update(`unsubscribe:${email.toLowerCase()}`).digest("base64url");
}

export function verifyUnsubscribe(email: string, token: string) {
  if (!email || !token) return false;
  const expected = Buffer.from(unsubscribeToken(email));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** The page people land on from the email footer. */
export function unsubscribeUrl(email: string) {
  const q = new URLSearchParams({ e: email, t: unsubscribeToken(email) });
  return `${SITE_URL}/unsubscribe?${q}`;
}

/** Where mail apps send their one-click "Unsubscribe" button (RFC 8058). */
export function oneClickUnsubscribeUrl(email: string) {
  const q = new URLSearchParams({ e: email, t: unsubscribeToken(email) });
  return `${SITE_URL}/api/unsubscribe?${q}`;
}

/** Marks the address as unsubscribed. Returns false if the link was tampered with. */
export async function unsubscribe(email: string, token: string) {
  const e = email.trim().toLowerCase();
  if (!verifyUnsubscribe(e, token)) return false;
  await ensureSchema();
  await pool.query("UPDATE waitlist SET unsubscribed_at = now() WHERE email = $1 AND unsubscribed_at IS NULL", [e]);
  return true;
}
