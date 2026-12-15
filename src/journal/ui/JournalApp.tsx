"use client";

import { useEffect, useSyncExternalStore } from "react";
import AppSettings from "./AppSettings";
import PrivacyView from "./PrivacyView";
import ShareView from "./ShareView";
import TripShell from "./TripShell";
import TripsList from "./TripsList";
import { useOnline, useRoute } from "./hooks";
import { authClient } from "@/lib/auth-client";
import { setSyncUser, startAutoSync } from "../sync";

const noop = () => () => {};

export default function JournalApp() {
  // The data lives in this browser, so render nothing on the server.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const route = useRoute();
  const online = useOnline();

  // Online backup runs in the background once someone is signed in.
  const session = authClient.useSession();
  const userId = session.data?.user?.id ?? null;
  const known = !session.isPending && !session.error; // offline: keep the last known account
  useEffect(() => {
    if (known) void setSyncUser(userId);
  }, [known, userId]);
  useEffect(() => startAutoSync(), []);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    }
  }, []);

  if (!mounted) return null;
  const top = route[0]?.split("?")[0] ?? "";

  return (
    <>
      {!online && (
        <div className="fixed left-1/2 top-2 z-[60] -translate-x-1/2 rounded-full bg-ink px-3 py-1 text-xs text-paper shadow">
          Offline. Everything still saves on this phone.
        </div>
      )}
      {top === "t" ? <TripShell route={route} /> : top === "settings" ? <AppSettings /> : top === "privacy" ? <PrivacyView /> : top === "share" ? <ShareView /> : <TripsList />}
    </>
  );
}
