"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, Compass, Luggage, Users } from "lucide-react";
import type { ReactNode } from "react";
import { db } from "../db";
import { addDays, prettyDate, todayIn } from "../time";
import { guessTimeZone, isBucketList } from "../trip";
import type { Media, Trip } from "../types";
import { Thumb } from "./bits";
import { placeName } from "./PlacesCarousel";
import { templatePicture } from "./Panels";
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

/** On this day: photos taken on today's date in an earlier year (Day One's idea). */
function useOnThisDay() {
  return useLiveQuery(async () => {
    const today = todayIn(guessTimeZone());
    const md = today.slice(5);
    const year = Number(today.slice(0, 4));
    const photos = (await db().media.toArray()).filter(
      (m) => !m.deleted && !m.deviceOnly && m.kind === "photo" && m.capturedDate?.slice(5) === md && Number(m.capturedDate.slice(0, 4)) < year,
    );
    if (!photos.length) return null;
    const latest = Math.max(...photos.map((m) => Number(m.capturedDate!.slice(0, 4))));
    const these = photos.filter((m) => m.capturedDate!.startsWith(String(latest)));
    const trip = await db().trips.get(these[0].tripId);
    return { years: year - latest, photos: these.slice(0, 3) as Media[], trip: trip && !trip.deleted ? trip : null };
  }, []);
}

/** A trip that ended in the last 30 days gets its stamp on Home (peak-end: make the ending special). */
function TripStamp({ trip }: { trip: Trip }) {
  const pic = templatePicture(trip.id);
  return (
    <button onClick={() => go(`t/${trip.id}`)} className="flex w-full items-center gap-4 text-left" aria-label={`Trip stamp for ${placeName(trip)}. Open the trip.`}>
      <span
        className="relative block h-32 w-24 shrink-0 rotate-[-3deg] bg-white p-1.5 shadow-[0_8px_18px_-10px_rgba(23,43,70,0.6)]"
        style={{
          // Perforated stamp edge.
          WebkitMask: "radial-gradient(circle 5px at 5px 5px, transparent 98%, #000) -5px -5px / 12px 12px",
          mask: "radial-gradient(circle 5px at 5px 5px, transparent 98%, #000) -5px -5px / 12px 12px",
        }}
      >
        <span className="relative block h-full w-full overflow-hidden">
          {trip.coverMediaId ? (
            <Thumb mediaId={trip.coverMediaId} className="h-full w-full" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={pic.url} alt="" className="h-full w-full object-cover" />
          )}
          <span className="absolute inset-x-0 bottom-0 bg-black/55 px-1 py-0.5 text-center font-serif text-[11px] leading-tight text-white">{placeName(trip)}</span>
        </span>
      </span>
      <span className="min-w-0">
        <span className="block font-hand text-xl text-accent">trip complete</span>
        <span className="block truncate font-serif text-2xl">{placeName(trip)}</span>
        <span className="block text-sm text-muted">
          {prettyDate(trip.startDate, false)} – {prettyDate(trip.endDate, false)}
        </span>
      </span>
    </button>
  );
}

/** Home: where you left off, On this day, a stamp for a trip that just ended, or a quick start. */
export function HomeView() {
  const trips = useTrips();
  const memory = useOnThisDay();
  const today = todayIn(guessTimeZone());
  const latest = trips?.[0];
  const justEnded = trips?.find((t) => !isBucketList(t) && t.endDate < today && t.endDate >= addDays(today, -30));
  return (
    <Shell>
      <TabHeader kicker="welcome back" title="Home" />
      {trips === undefined ? (
        <Loading />
      ) : !latest ? (
        // Quick start (Polarsteps): ask what they're up to, then go straight in.
        <div className={`${raised} p-6`} style={outline}>
          <p className="font-serif text-2xl">Are you planning a trip, or travelling now?</p>
          <p className="mt-2 text-sm text-muted">Pick one and you&apos;re straight in. You can do both later.</p>
          <div className="mt-5 grid gap-3">
            <button className={`${raised} flex min-h-14 items-center gap-3 px-4 text-left`} style={outline} onClick={() => go("trips/new")}>
              <Compass size={22} className="shrink-0" />
              <span>
                <span className="block font-medium">Planning</span>
                <span className="block text-sm text-muted">Start a bucket list, no dates needed</span>
              </span>
            </button>
            <button className={`${raised} flex min-h-14 items-center gap-3 px-4 text-left`} style={outline} onClick={() => go("trips/past/new")}>
              <Luggage size={22} className="shrink-0" />
              <span>
                <span className="block font-medium">Travelling now</span>
                <span className="block text-sm text-muted">Start a trip with dates and keep a journal</span>
              </span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          <section>
            <p className="mb-2 text-sm font-medium text-muted">Pick up where you left off</p>
            <button onClick={() => go(`t/${latest.id}`)} className={`${raised} flex w-full items-center gap-4 p-4 text-left`} style={outline}>
              {latest.coverMediaId ? (
                <Thumb mediaId={latest.coverMediaId} className="h-14 w-14 shrink-0 rounded-xl" />
              ) : (
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-ink/5 font-serif text-2xl">{placeName(latest).slice(0, 1)}</span>
              )}
              <span className="min-w-0">
                <span className="block truncate font-serif text-2xl">{latest.title}</span>
                <span className="block text-sm text-muted">
                  {isBucketList(latest) ? "Bucket list" : `${prettyDate(latest.startDate, false)} – ${prettyDate(latest.endDate, false)}`}
                </span>
              </span>
            </button>
          </section>

          {memory && (
            <section>
              <p className="mb-2 font-hand text-2xl text-accent">on this day</p>
              <button
                onClick={() => memory.trip && go(`t/${memory.trip.id}/journal`)}
                className={`${raised} block w-full overflow-hidden text-left`}
                style={outline}
              >
                <span className="grid grid-cols-3 gap-0.5">
                  {memory.photos.map((m) => (
                    <Thumb key={m.id} mediaId={m.id} className="aspect-square w-full" />
                  ))}
                </span>
                <span className="block p-4 font-serif text-xl">
                  {memory.years === 1 ? "One year ago" : `${memory.years} years ago`}
                  {memory.trip ? ` in ${placeName(memory.trip)}` : ""}
                </span>
              </button>
            </section>
          )}

          {justEnded && (
            <section className={`${raised} p-4`} style={outline}>
              <TripStamp trip={justEnded} />
            </section>
          )}

          <button onClick={() => go("trips")} className="min-h-12 text-sm font-medium text-ink underline underline-offset-4">
            See all trips
          </button>
        </div>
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
