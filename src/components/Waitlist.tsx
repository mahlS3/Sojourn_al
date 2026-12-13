"use client";

import { useActionState, useEffect, useState } from "react";
import { Mail, X } from "lucide-react";
import { joinWaitlist, type WaitlistState } from "@/app/actions";

export function WaitlistForm({ compact = false }: { compact?: boolean }) {
  const [state, action, pending] = useActionState<WaitlistState, FormData>(joinWaitlist, null);

  if (state?.ok) {
    return <p className="font-hand text-2xl text-accent">{state.message}</p>;
  }

  return (
    <form action={action} className="space-y-3">
      <div className={`flex gap-2 ${compact ? "flex-col" : "flex-col sm:flex-row"}`}>
        <label htmlFor={compact ? "wl-email-c" : "wl-email"} className="sr-only">
          Email
        </label>
        <input
          id={compact ? "wl-email-c" : "wl-email"}
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          className="min-w-0 flex-1 rounded-full border border-ink/20 bg-white/10 px-4 py-2.5 text-sm text-ink placeholder:text-muted outline-none focus:border-ink"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-cream px-5 py-2.5 text-sm font-medium text-[#0E1A2C] transition hover:opacity-85 disabled:opacity-50"
        >
          {pending ? "Dropping…" : "Drop it in"}
        </button>
      </div>
      <label className="flex items-start gap-2 text-xs text-muted">
        <input type="checkbox" name="consent" className="mt-0.5" />
        <span>Email me when Sojournal opens. No spam, and you can leave the list any time.</span>
      </label>
      {state && !state.ok && <p className="text-xs text-red-300">{state.message}</p>}
    </form>
  );
}

/** A softly glowing pill, always in the corner. It never opens on its own; a click opens the sign-up dialog. */
export function WaitlistBubble() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="waitlist-glow fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-cream px-5 py-3 text-sm font-medium text-[#0E1A2C] transition hover:scale-105"
      >
        <Mail className="h-4 w-4" aria-hidden /> Drop your email
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="wl-title" className="relative w-full max-w-md rounded-2xl bg-[#14253d] p-7 shadow-2xl ring-1 ring-ink/20">
            <button onClick={() => setOpen(false)} aria-label="Close" className="absolute right-4 top-4 text-muted hover:text-ink">
              <X className="h-5 w-5" />
            </button>
            <h2 id="wl-title" className="font-serif text-3xl tracking-tight">Drop your email in our inbox</h2>
            <p className="mb-5 mt-2 text-sm text-muted">One note when Sojournal opens. No spam, no pile-up.</p>
            <WaitlistForm compact />
          </div>
        </div>
      )}
    </>
  );
}
