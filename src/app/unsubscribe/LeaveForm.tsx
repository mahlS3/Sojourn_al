"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { leaveWaitlist, type LeaveState } from "./actions";

export default function LeaveForm({ email, token }: { email: string; token: string }) {
  const [state, action, pending] = useActionState<LeaveState, FormData>(leaveWaitlist, null);

  if (state?.ok) return <p className="font-hand text-3xl text-accent">{state.message}</p>;

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="e" value={email} />
      <input type="hidden" name="t" value={token} />
      <p className="text-lg text-ink/80">
        Take <strong className="font-medium text-ink">{email}</strong> off the Sojournal list?
      </p>
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? "Taking you off…" : "Yes, take me off"}
      </Button>
      {state && !state.ok && <p className="text-sm text-accent">{state.message}</p>}
    </form>
  );
}
