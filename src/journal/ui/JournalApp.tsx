"use client";

import { useEffect, useSyncExternalStore } from "react";
import { repairLinkTitles } from "../capture";
import AllPlacesMap from "./AllPlacesMap";
import ImportView from "./ImportView";
import JoinView from "./JoinView";
import TrailView from "./TrailView";
import AppSettings from "./AppSettings";
import PrivacyView from "./PrivacyView";
import MyDocumentsView from "./MyDocumentsView";
import ShareView from "./ShareView";
import TripShell from "./TripShell";
import TripsList from "./TripsList";
import AppNav, { AppMotion, tabForRoute } from "./AppNav";
import { CompanionsView, HomeView, JournalTab } from "./AppTabs";
import { useOnline, useRoute } from "./hooks";
import { authClient } from "@/lib/auth-client";
import { startNudgeWatch, stopNudgeWatch } from "../nudge";
import { readSyncState, setSyncUser, startAutoSync } from "../sync";
import { db } from "../db";
import { useLiveQuery } from "dexie-react-hooks";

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
  // Changes made with no signal, waiting to back up (only counted when there's an account to back up to).
  const waiting = useLiveQuery(async () => ((await readSyncState()).userId ? db().outbox.count() : 0), []) ?? 0;
  useEffect(() => {
    if (known) void setSyncUser(userId);
  }, [known, userId]);
  useEffect(() => startAutoSync(), []);
  useEffect(() => {
    void repairLinkTitles();
  }, []);
  // "You're near something you saved" only runs when the traveller turned it on.
  useEffect(() => {
    void startNudgeWatch();
    return stopNudgeWatch;
  }, []);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
    }
  }, []);

  if (!mounted) return null;
  const top = route[0]?.split("?")[0] ?? "";

  return (
    <AppMotion>
      {!online && (
        <div className="fixed left-1/2 top-2 z-[60] -translate-x-1/2 rounded-full bg-ink px-3 py-1 text-xs text-paper shadow">
          Offline. Everything still saves on this phone{waiting ? `, and ${waiting} change${waiting > 1 ? "s" : ""} will back up when you're back online` : ""}.
        </div>
      )}
      {top === "t" ? <TripShell route={route} /> : top === "trips" ? <TripsList /> : top === "journal" ? <JournalTab /> : top === "companions" ? <CompanionsView /> : top === "settings" ? <AppSettings /> : top === "privacy" ? <PrivacyView /> : top === "docs" ? <MyDocumentsView /> : top === "share" ? <ShareView /> : top === "places" ? <AllPlacesMap /> : top === "trail" && route[1] ? <TrailView id={route[1]} /> : top === "import" ? <ImportView /> : top === "join" && route[1] ? <JoinView token={route[1]} /> : <HomeView />}
      {/* The journal's layout editor has its own tool bar at the bottom (26 Dec mockup frame 3b). */}
      {top !== "share" && top !== "join" && !(top === "t" && route[2] === "journal" && route[3] === "edit") && <AppNav active={tabForRoute(top)} />}
    </AppMotion>
  );
}
