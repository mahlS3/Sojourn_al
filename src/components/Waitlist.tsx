"use client";
import { useState } from "react";
import { track } from "@vercel/analytics";
import { comingSoon } from "@/content/site";

export default function Waitlist() {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setState("busy");
    const res = await fetch("/api/waitlist", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: f.get("email"), interest: f.get("interest") || undefined,
        consent: f.get("consent") === "on", website: f.get("website") ?? "",
      }),
    }).catch(() => null);
    if (res?.ok) { setState("done"); track("waitlist_signup"); return; }
    setMsg((await res?.json().catch(() => null))?.error ?? "Something went wrong. Please try again.");
    setState("error");
  }

  return (
    <section id="waitlist" className="mx-auto max-w-xl px-6 py-24 text-center">
      <h2 className="font-display text-4xl">Want a heads-up?</h2>
      <p className="mt-2 opacity-80">Leave your email and we’ll write once when the first new thing is ready. That’s it.</p>
      {state === "done" ? (
        <p role="status" className="font-hand mt-8 text-3xl text-[var(--accent)]">Thank you — you’re on the list ✉︎</p>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-4 text-left">
          <label className="block text-sm">Email
            <input name="email" type="email" required autoComplete="email" className="mt-1 w-full rounded-lg border border-black/20 bg-white/80 px-4 py-3" />
          </label>
          <label className="block text-sm">What are you most excited about? <span className="opacity-60">(optional)</span>
            <select name="interest" defaultValue="" className="mt-1 w-full rounded-lg border border-black/20 bg-white/80 px-4 py-3">
              <option value="">Surprise me</option>
              {comingSoon.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
          </label>
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px]" />
          <label className="flex items-start gap-2 text-sm">
            <input name="consent" type="checkbox" required className="mt-1" />
            <span>Yes, email me about Sojournal updates. No spam, nothing shared, and you can ask to be removed anytime.</span>
          </label>
          <button disabled={state === "busy"} className="w-full rounded-full bg-[var(--ink)] px-6 py-3 text-[var(--paper)] disabled:opacity-50">
            {state === "busy" ? "Saving…" : "Keep me posted"}
          </button>
          {state === "error" && <p role="alert" className="text-sm text-red-700">{msg}</p>}
        </form>
      )}
    </section>
  );
}
