"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export default function SignIn() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email")), password = String(f.get("password"));
    const { error } = mode === "in"
      ? await authClient.signIn.email({ email, password })
      : await authClient.signUp.email({ email, password, name: String(f.get("name") || email.split("@")[0]) });
    if (error) return setErr(error.message ?? "Couldn't sign you in.");
    router.push("/account"); router.refresh();
  }

  const input = "mt-1 w-full rounded-lg border border-black/20 bg-white/80 px-4 py-3";
  return (
    <main className="mx-auto grid min-h-screen max-w-sm place-items-center px-6">
      <form onSubmit={submit} className="w-full space-y-4">
        <h1 className="font-display text-3xl">{mode === "in" ? "Welcome back" : "Join Sojournal"}</h1>
        {mode === "up" && <label className="block text-sm">Name<input name="name" className={input} /></label>}
        <label className="block text-sm">Email<input name="email" type="email" required className={input} /></label>
        <label className="block text-sm">Password<input name="password" type="password" minLength={8} required className={input} /></label>
        {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
        <button className="w-full rounded-full bg-[var(--ink)] px-6 py-3 text-[var(--paper)]">{mode === "in" ? "Sign in" : "Create account"}</button>
        <button type="button" onClick={() => { setMode(mode === "in" ? "up" : "in"); setErr(""); }} className="text-sm underline">
          {mode === "in" ? "New here? Create an account" : "Already have an account? Sign in"}
        </button>
      </form>
    </main>
  );
}
