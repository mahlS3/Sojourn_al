"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { CloudCheck, CloudOff, LogOut, RefreshCw } from "lucide-react";
import { useState } from "react";
import { authClient } from "@/lib/auth-client";
import { backupCounts, readSyncState, setSyncUser, syncNow } from "../sync";
import { btnGhost, btnPrimary, input, label } from "./bits";
import { go } from "./hooks";

function DeleteAccount() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="text-accent"
      disabled={busy}
      onClick={async () => {
        if (!confirm("Delete your account and its online backup? Trips on this phone stay.")) return;
        setBusy(true);
        try {
          const res = await fetch("/api/account", { method: "DELETE", credentials: "same-origin" });
          if (!res.ok) return alert("That didn't work. Try again with signal.");
          await setSyncUser(null);
          await authClient.signOut().catch(() => {});
          location.reload();
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? "Deleting…" : "Delete my account"}
    </button>
  );
}

function ago(t: number | null) {
  if (!t) return "not yet";
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  return new Date(t).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

/** Sign in, create an account, and see how the online backup is doing. */
export default function AccountSection() {
  const session = authClient.useSession();
  const state = useLiveQuery(readSyncState);
  const counts = useLiveQuery(backupCounts);
  const user = session.data?.user;

  if (session.isPending) return <section className="h-32 animate-pulse rounded-2xl bg-ink/5" />;
  if (!user) return <SignInForm />;

  const waiting = (counts?.changes ?? 0) + (counts?.photos ?? 0);
  return (
    <section className="space-y-3 rounded-2xl border border-ink/10 bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">Backup on</p>
          <p className="truncate text-sm text-muted">Signed in as {user.email}</p>
        </div>
        {state?.error ? <CloudOff size={22} className="text-accent" /> : <CloudCheck size={22} className="text-ink" />}
      </div>
      <p className="text-sm">
        {state?.running
          ? "Backing up…"
          : state?.error
            ? `Didn't finish: ${state.error}. Trying again.`
            : waiting
              ? `${counts?.changes ? `${counts.changes} change${counts.changes > 1 ? "s" : ""}` : ""}${counts?.changes && counts?.photos ? " and " : ""}${counts?.photos ? `${counts.photos} photo${counts.photos > 1 ? "s" : ""}` : ""} to back up`
              : `Backed up ${ago(state?.lastOk ?? null)}.`}
      </p>
      <p className="text-xs text-muted">
        Full-size photos and &ldquo;phone only&rdquo; items stay on this phone.
      </p>
      <div className="flex gap-2">
        <button className={btnGhost} onClick={() => void syncNow()} disabled={!!state?.running}>
          <RefreshCw size={16} className={state?.running ? "animate-spin" : ""} /> Back up now
        </button>
        <button
          className={btnGhost}
          onClick={async () => {
            await authClient.signOut();
            await setSyncUser(null);
          }}
        >
          <LogOut size={16} /> Sign out
        </button>
      </div>
      <div className="flex items-center justify-between border-t border-ink/10 pt-3 text-sm">
        <button className="hit relative text-muted underline" onClick={() => go("privacy")}>
          Your data
        </button>
        <DeleteAccount />
      </div>
    </section>
  );
}

function ForgotPassword({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "busy" | "sent" | "error">("idle");
  if (state === "sent")
    return <p className="text-sm text-muted">If there&apos;s an account for {email.trim()}, a reset link is on its way. It works for an hour.</p>;
  return (
    <p className="text-sm">
      <button
        type="button"
        className="underline"
        disabled={state === "busy"}
        onClick={async () => {
          if (!/.+@.+\..+/.test(email.trim())) return setState("error");
          setState("busy");
          try {
            await authClient.requestPasswordReset({ email: email.trim(), redirectTo: `${location.origin}/app/reset-password` });
            setState("sent");
          } catch {
            setState("error");
          }
        }}
      >
        {state === "busy" ? "Sending…" : "Forgot your password?"}
      </button>
      {state === "error" && <span className="text-accent"> Type your email first.</span>}
    </p>
  );
}

function SignInForm() {
  const [mode, setMode] = useState<"in" | "up">("up");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (mode === "up" && password.length < 8) return setErr("Use 8 or more characters.");
    setBusy(true);
    try {
      const res =
        mode === "up"
          ? await authClient.signUp.email({ email: email.trim(), password, name: name.trim() || email.trim().split("@")[0] })
          : await authClient.signIn.email({ email: email.trim(), password });
      if (res.error) {
        const m = res.error.message ?? "";
        return setErr(
          /exist/i.test(m)
            ? "That email has an account. Sign in instead."
            : /invalid/i.test(m)
              ? "That email and password don't match."
              : m || "That didn't work. Try again.",
        );
      }
      const id = res.data?.user?.id;
      if (id) {
        await setSyncUser(id);
        void syncNow();
      }
    } catch {
      setErr("You're offline. Try again with signal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-2xl border border-ink/10 bg-card p-4">
      <p className="font-medium">Sign in</p>
      <p className="text-sm text-muted">
        Back up your trips and open them anywhere.
      </p>
      <div className="inline-flex rounded-full border border-ink/15 p-1 text-sm" role="tablist">
        {(
          [
            ["up", "Create an account"],
            ["in", "Sign in"],
          ] as const
        ).map(([k, l]) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={mode === k}
            onClick={() => setMode(k)}
            className={`hit relative min-h-10 rounded-full px-3 py-1.5 ${mode === k ? "bg-ink text-paper" : "text-muted hover:bg-cream/60"}`}
          >
            {l}
          </button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-3">
        {mode === "up" && (
          <div>
            <label className={label} htmlFor="acc-name">Your name</label>
            <input id="acc-name" className={input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
          </div>
        )}
        <div>
          <label className={label} htmlFor="acc-email">Email</label>
          <input
            id="acc-email"
            type="email"
            required
            className={input}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>
        <div>
          <label className={label} htmlFor="acc-pass">Password</label>
          <input
            id="acc-pass"
            type="password"
            required
            className={input}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={mode === "up" ? "new-password" : "current-password"}
          />
        </div>
        {err && <p className="text-sm text-accent">{err}</p>}
        <button className={`${btnPrimary} w-full`} type="submit" disabled={busy}>
          {busy ? "One moment…" : mode === "up" ? "Create account" : "Sign in"}
        </button>
        {mode === "in" && <ForgotPassword email={email} />}
        <p className="text-xs text-muted">
          <button type="button" className="hit relative underline" onClick={() => go("privacy")}>
            Your data
          </button>
        </p>
      </form>
    </section>
  );
}
