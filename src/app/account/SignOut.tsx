"use client";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
export default function SignOut() {
  const router = useRouter();
  return <button className="rounded-full bg-[var(--ink)] px-5 py-2 text-[var(--paper)]"
    onClick={async () => { await authClient.signOut(); router.push("/"); router.refresh(); }}>Sign out</button>;
}
