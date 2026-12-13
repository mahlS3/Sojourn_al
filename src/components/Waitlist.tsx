"use client";

import { useActionState, useState } from "react";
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
          className="min-w-0 flex-1 rounded-full border border-ink/20 bg-white px-4 py-2.5 text-sm outline-none focus:border-ink"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-ink px-5 py-2.5 text-sm font-medium text-paper transition hover:opacity-85 disabled:opacity-50"
        >
          {pending ? "Adding…" : "Keep me posted"}
        </button>
      </div>
      <label className="flex items-start gap-2 text-xs text-muted">
        <input type="checkbox" name="consent" className="mt-0.5" />
        <span>Email me when Sojournal opens. No spam, and you can leave the list any time.</span>
      </label>
      {state && !state.ok && <p className="text-xs text-red-700">{state.message}</p>}
    </form>
  );
}

/** A small, quiet tab in the corner. It never pops up on its own. */
export function WaitlistBubble() {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="w-80 rounded-2xl border border-ink/10 bg-paper p-5 shadow-2xl">
          <div className="mb-3 flex items-start justify-between">
            <p className="font-serif text-lg">Want a note when it&apos;s ready?</p>
            <button onClick={() => setOpen(false)} aria-label="Close" className="text-muted hover:text-ink">
              <X className="h-4 w-4" />
            </button>
          </div>
          <WaitlistForm compact />
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-sm text-paper shadow-lg transition hover:opacity-90"
        >
          <Mail className="h-4 w-4" aria-hidden /> Waitlist
        </button>
      )}
    </div>
  );
}
