"use client";

import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { db } from "../db";
import { pullFromStart, setSyncUser } from "../sync";
import AccountSection from "./AccountSection";
import { btnGhost } from "./bits";
import { go, useOnline } from "./hooks";

/** Opening an invite link: sign in if needed, join the trip, then bring it onto this phone. */
export default function JoinView({ token }: { token: string }) {
  const session = authClient.useSession();
  const online = useOnline();
  const userId = session.data?.user?.id ?? null;
  const [msg, setMsg] = useState("Joining the trip…");
  const started = useRef(false);

  useEffect(() => {
    if (!userId || !online || started.current) return;
    started.current = true;
    (async () => {
      const res = await fetch("/api/group", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "join", token }),
      });
      const body = (await res.json().catch(() => ({}))) as { tripId?: string; error?: string };
      if (!res.ok || !body.tripId) {
        setMsg(body.error === "invite_gone" ? "This invite link has been stopped. Ask for a new one." : "That invite link didn't work. Ask for a new one.");
        return;
      }
      setMsg("Bringing the trip onto this phone…");
      await setSyncUser(userId);
      await pullFromStart();
      if (await db().trips.get(body.tripId)) go(`t/${body.tripId}/overview`, true);
      else setMsg("You've joined. The trip will appear in your trips once it finishes downloading.");
    })().catch(() => setMsg("That didn't work. Check the signal and open the link again."));
  }, [userId, online, token]);

  return (
    <main className="mx-auto min-h-dvh max-w-md space-y-5 px-5 pb-20 pt-8">
      <h1 className="font-serif text-3xl">Plan a trip together</h1>
      {!online ? (
        <p className="text-muted">Joining needs a signal. Open the link again once you&apos;re online.</p>
      ) : session.isPending ? null : !userId ? (
        <>
          <p className="text-muted">You&apos;ve been invited to plan a trip. Sign in or create an account to join.</p>
          <AccountSection />
        </>
      ) : (
        <>
          <p>{msg}</p>
          <button className={btnGhost} onClick={() => go("")}>
            Go to my trips
          </button>
        </>
      )}
    </main>
  );
}
