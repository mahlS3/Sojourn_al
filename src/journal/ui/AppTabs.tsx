"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, Plane, Users } from "lucide-react";
import type { ReactNode } from "react";
import { db } from "../db";
import { prettyDate } from "../time";
import { isBucketList } from "../trip";
import { btnPrimary } from "./bits";
import { ProfileButton } from "./AppNav";
import { go } from "./hooks";

// Light raised look: soft shadow plus a thin outline that passes 3:1, so a card still reads as tappable.
export const raised = "rounded-2xl bg-card shadow-[0_6px_18px_-10px_rgba(23,43,70,0.35)] border";
export const outline = { borderColor: "var(--sj-outline)" } as const;

/** Shared top of each main tab: title on the left, profile photo on the right. */
export function TabHeader({ kicker, title }: { kicker?: string; title: string }) {
  return (
    <header className="mb-6 flex items-start justify-between gap-3">
      <div className="min-w-0">
        {kicker && <p className="font-hand text-2xl text-accent">{kicker}</p>}
        <h1 className="font-serif text-4xl tracking-tight">{title}</h1>
      </div>
      <ProfileButton />
    </header>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return <main className="mx-auto min-h-dvh max-w-md px-5 pb-32 pt-6">{children}</main>;
}

function Empty({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className={`${raised} p-6 text-center`} style={outline}>
      <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-ink/5 text-ink">{icon}</div>
      <p className="font-serif text-2xl">{title}</p>
      <p className="mx-auto mt-2 max-w-xs text-sm text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

function Loading() {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      <div className="h-20 animate-pulse rounded-2xl bg-ink/5 motion-reduce:animate-none" />
      <div className="h-20 animate-pulse rounded-2xl bg-ink/5 motion-reduce:animate-none" />
      <span className="sr-only">Loading your trips</span>
    </div>
  );
}

function useTrips() {
  return useLiveQuery(async () =>
    (await db().trips.toArray()).filter((t) => !t.deleted).sort((a, b) => b.updatedAt - a.updatedAt),
  );
}

/** Home: a simple holder for now. Shows the trip touched last, or how to start. */
export function HomeView() {
  const trips = useTrips();
  const latest = trips?.[0];
  return (
    <Shell>
      <TabHeader kicker="welcome back" title="Home" />
      {trips === undefined ? (
        <Loading />
      ) : latest ? (
        <section>
          <p className="mb-2 text-sm font-medium text-muted">Pick up where you left off</p>
          <button onClick={() => go(`t/${latest.id}`)} className={`${raised} flex w-full items-center gap-4 p-4 text-left`} style={outline}>
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-ink/5 font-serif text-2xl">{latest.title.slice(0, 1)}</div>
            <div className="min-w-0">
              <p className="truncate font-serif text-2xl">{latest.title}</p>
              <p className="text-sm text-muted">
                {isBucketList(latest) ? "Bucket list" : `${prettyDate(latest.startDate, false)} – ${prettyDate(latest.endDate, false)}`}
              </p>
            </div>
          </button>
          <button onClick={() => go("trips")} className="mt-4 min-h-12 text-sm font-medium text-ink underline underline-offset-4">
            See all trips
          </button>
        </section>
      ) : (
        <Empty
          icon={<Plane size={22} />}
          title="Your trips start here"
          body="Start a bucket list for somewhere you dream of, or a trip with dates. Saved posts, places and photos all land in it."
          action={
            <button className={btnPrimary} onClick={() => go("trips")}>
              Start a trip
            </button>
          }
        />
      )}
    </Shell>
  );
}

/** Journal tab: every trip's journal in one place, wired to the journal that already works. */
export function JournalTab() {
  const trips = useTrips();
  return (
    <Shell>
      <TabHeader kicker="your stories" title="Journal" />
      {trips === undefined ? (
        <Loading />
      ) : trips.length === 0 ? (
        <Empty
          icon={<BookOpen size={22} />}
          title="No journal entries yet"
          body="Each trip keeps its own journal and photo gallery. Start a trip and your entries show up here."
          action={
            <button className={btnPrimary} onClick={() => go("trips")}>
              Start a trip
            </button>
          }
        />
      ) : (
        <ul className="space-y-3">
          {trips.map((t) => (
            <li key={t.id}>
              <button onClick={() => go(`t/${t.id}/journal`)} className={`${raised} flex min-h-16 w-full items-center gap-3 p-4 text-left`} style={outline}>
                <BookOpen size={20} className="shrink-0 text-muted" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-serif text-xl">{t.title}</span>
                  <span className="block text-sm text-muted">
                    {isBucketList(t) ? "Bucket list saves" : `${prettyDate(t.startDate, false)} – ${prettyDate(t.endDate, false)}`}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Shell>
  );
}

/** Companions: placeholder until the friends and groups page is designed. */
export function CompanionsView() {
  return (
    <Shell>
      <TabHeader kicker="travel together" title="Companions" />
      <Empty
        icon={<Users size={22} />}
        title="Fellow travellers are coming"
        body="Soon you'll connect with friends here and see the trips you share. For now, you can invite people from inside a trip."
        action={
          <button className={btnPrimary} onClick={() => go("trips")}>
            Go to my trips
          </button>
        }
      />
    </Shell>
  );
}
