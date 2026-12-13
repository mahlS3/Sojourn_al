"use server";

import { getDb } from "@/lib/db";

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

  try {
    const db = await getDb();
    await db.execute({ sql: "INSERT OR IGNORE INTO waitlist (email) VALUES (?)", args: [email] });
    return { ok: true, message: "Dropped in. We'll write once, when it opens." };
  } catch (err) {
    console.error("waitlist insert failed", err);
    return { ok: false, message: "Something went wrong on our side. Please try again later." };
  }
}
