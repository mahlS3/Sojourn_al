"use server";

import { unsubscribe } from "@/lib/unsubscribe";

export type LeaveState = { ok: boolean; message: string } | null;

export async function leaveWaitlist(_prev: LeaveState, form: FormData): Promise<LeaveState> {
  try {
    const ok = await unsubscribe(String(form.get("e") ?? ""), String(form.get("t") ?? ""));
    return ok
      ? { ok: true, message: "Done. You're off the list, and we won't write again." }
      : { ok: false, message: "That link doesn't look right. Reply to any of our emails and we'll take you off by hand." };
  } catch (err) {
    console.error("unsubscribe failed", err);
    return { ok: false, message: "Something went wrong on our side. Please try again in a minute." };
  }
}
