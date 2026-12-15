"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { EnvelopeSimple, EnvelopeSimpleOpen, PaperPlaneTilt, X } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { joinWaitlist, type WaitlistState } from "@/app/actions";

export function WaitlistForm({ compact = false }: { compact?: boolean }) {
  const [state, action, pending] = useActionState<WaitlistState, FormData>(joinWaitlist, null);
  const id = compact ? "wl-c" : "wl";

  if (state?.ok) {
    return (
      <p className="flex items-center gap-2 font-hand text-2xl text-accent">
        <EnvelopeSimpleOpen weight="duotone" className="size-7" aria-hidden /> {state.message}
      </p>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <Label htmlFor={`${id}-email`} className="sr-only">
        Email
      </Label>
      <Input id={`${id}-email`} name="email" type="email" required autoComplete="email" placeholder="you@example.com" />

      {/* Consent sits above the button, so it's read before anyone clicks */}
      <div className="flex items-start gap-3 rounded-2xl bg-cream/60 p-3">
        <Checkbox id={`${id}-consent`} name="consent" required className="mt-0.5" />
        <Label htmlFor={`${id}-consent`} className="text-ink/80">
          Email me when Sojournal opens. No spam, and I can leave the list any time.
        </Label>
      </div>

      <Button type="submit" disabled={pending} className="w-full" size="lg">
        <PaperPlaneTilt weight="fill" className="size-4" aria-hidden />
        {pending ? "Dropping it in…" : "Drop it in"}
      </Button>
      {state && !state.ok && <p className="text-sm text-accent">{state.message}</p>}
      <p className="text-center text-xs text-muted">
        How we look after your email: <Link href="/privacy" className="underline hover:text-ink">privacy</Link>
      </p>
    </form>
  );
}

/** The header's "Join the waitlist" button. It never opens on its own; a click opens the sign-up dialog. */
export function WaitlistButton() {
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
        className="inline-flex items-center gap-2 rounded-full bg-navy px-4 py-2 text-sm font-medium text-cream transition hover:bg-accent"
      >
        <EnvelopeSimple weight="duotone" className="size-4" aria-hidden />
        <span className="hidden sm:inline">Join the waitlist</span>
        <span className="sm:hidden">Join</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-[60] grid place-items-center bg-navy-deep/50 p-4 backdrop-blur-sm"
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <div role="dialog" aria-modal="true" aria-labelledby="wl-title" className="relative w-full max-w-md rounded-2xl bg-paper p-7 shadow-2xl ring-1 ring-ink/10">
            <button onClick={() => setOpen(false)} aria-label="Close" className="absolute right-4 top-4 text-muted hover:text-ink">
              <X weight="bold" className="size-5" />
            </button>
            <h2 id="wl-title" className="font-serif text-3xl tracking-tight">Drop your email in our inbox</h2>
            <p className="mb-5 mt-2 text-sm text-muted">A short welcome now, and one note when Sojournal opens. No spam, no pile-up.</p>
            <WaitlistForm compact />
          </div>
        </div>
      )}
    </>
  );
}
