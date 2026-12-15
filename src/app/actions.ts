"use server";

import { pool } from "@/lib/db";
import { ensureSchema } from "@/lib/schema";
import { after } from "next/server";
import { emailEnabled, sendWelcomeEmail } from "@/lib/email";

export type WaitlistState = { ok: boolean; message: string } | null;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function joinWaitlist(_prev: WaitlistState, form: FormData): Promise<WaitlistState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const consent = form.get("consent") === "on";

  if (!EMAIL.test(email) || email.length > 254) {
    return { ok: false, message: "That email doesn't look right. Could you check it?" };
  }
  if (!consent) {
    return { ok: false, message: "Tick the box so we know it's okay to email you." };
  }

  // Previews share the live database, so they never write to the real waitlist or send the welcome.
  if (process.env.VERCEL_ENV === "preview") {
    return { ok: false, message: "This is a test copy of the site, so nothing was saved. Join on the live site instead." };
  }

  try {
    await ensureSchema();
    const { rowCount } = await pool.query(
      // Someone who left the list and signs up again is back on it, and gets the welcome again.
      `INSERT INTO waitlist (email) VALUES ($1)
       ON CONFLICT (email) DO UPDATE SET unsubscribed_at = NULL, created_at = now()
       WHERE waitlist.unsubscribed_at IS NOT NULL`,
      [email],
    );
    // Welcome only people who are new (or back) on the list, after the response is sent.
    if (rowCount) after(() => sendWelcomeEmail(email));
    return {
      ok: true,
      message: emailEnabled()
        ? "Dropped in. A little welcome is on its way to your inbox."
        : "Dropped in. We'll write when it opens.",
    };
  } catch (err) {
    console.error("waitlist insert failed", err);
    return { ok: false, message: "Something went wrong on our side. Please try again later." };
  }
}
