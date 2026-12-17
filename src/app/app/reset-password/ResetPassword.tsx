"use client";

import { useState, useSyncExternalStore } from "react";
import { authClient } from "@/lib/auth-client";
import { btnPrimary, input, label } from "@/journal/ui/bits";

const noop = () => () => {};

/** Where the reset email's link lands: choose a new password, then back to the app to sign in. */
export default function ResetPassword() {
  const query = useSyncExternalStore(noop, () => location.search, () => "");
  const params = new URLSearchParams(query);
  const token = params.get("token");
  const bad = params.get("error");
  const [pw, setPw] = useState("");
  const [again, setAgain] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (pw.length < 8) return setErr("Use at least 8 characters.");
    if (pw !== again) return setErr("The two passwords don't match.");
    setBusy(true);
    try {
      const res = await authClient.resetPassword({ newPassword: pw, token: token! });
      if (res.error) return setErr("This link has expired or was already used. Ask for a new one from the sign-in screen.");
      setDone(true);
    } catch {
      setErr("You seem to be offline. Try again when there's signal.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto min-h-dvh max-w-md space-y-5 px-5 pb-20 pt-10">
      <h1 className="font-serif text-3xl">Choose a new password</h1>
      {done ? (
        <>
          <p>Your password is changed. Sign in with it in the app.</p>
          <a className={btnPrimary} href="/app#settings">
            Open Sojournal
          </a>
        </>
      ) : bad || (query && !token) ? (
        <>
          <p>This link has expired or was already used. Ask for a new one from the sign-in screen.</p>
          <a className={btnPrimary} href="/app#settings">
            Open Sojournal
          </a>
        </>
      ) : !token ? (
        <p className="text-muted">Open the link in your password reset email to choose a new password here.</p>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <div>
            <label className={label} htmlFor="np">New password</label>
            <input id="np" type="password" className={input} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" required />
          </div>
          <div>
            <label className={label} htmlFor="np2">Type it again</label>
            <input id="np2" type="password" className={input} value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" required />
          </div>
          {err && <p className="text-sm text-accent">{err}</p>}
          <button className={`${btnPrimary} w-full`} disabled={busy}>
            {busy ? "Saving…" : "Save the new password"}
          </button>
        </form>
      )}
    </main>
  );
}
