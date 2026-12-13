"use client";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

export default function Header() {
  const { data } = authClient.useSession();
  return (
    <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between px-6 py-4 backdrop-blur">
      <Link href="/" className="font-display text-xl">Sojournal</Link>
      <nav className="flex items-center gap-5 text-sm">
        <Link href="/templates" className="hidden sm:inline">Templates</Link>
        <a href="/#styles" className="hidden sm:inline">Styles</a>
        <a href="/#soon" className="hidden sm:inline">Coming soon</a>
        {data ? <Link href="/account" className="rounded-full border px-4 py-1.5">Account</Link>
              : <Link href="/sign-in" className="rounded-full border px-4 py-1.5">Sign in</Link>}
      </nav>
    </header>
  );
}
