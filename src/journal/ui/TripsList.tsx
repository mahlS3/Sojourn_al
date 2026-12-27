"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, Plus, Route } from "lucide-react";
import { DotsThreeIcon, DownloadSimpleIcon, MapTrifoldIcon, PathIcon, PlusIcon } from "@phosphor-icons/react";
import { useCallback, useState } from "react";
import { db } from "../db";
import { createTrail, trailStops } from "../trails";
import { isBucketList, loadBangkokTestTrip } from "../trip";
import { prettyDate } from "../time";
import { Thumb, btnGhost, input } from "./bits";
import NewTripFlow from "./NewTripFlow";
import WelcomeStack from "./WelcomeStack";
import WelcomeTimeline from "./WelcomeTimeline";
import { go, useRoute } from "./hooks";
import PlacesCarousel, { favouritesFirst, placeName } from "./PlacesCarousel";
import {
  BlurBackdrop,
  BottomSheet,
  EmptyState,
  QuickSave,
  BucketAdd,
  BucketGroups,
  SavedNote,
  SaveSheet,
  type SavedTo,
  SegmentedTabs,
  btnOlive,
  outline,
  raised,
} from "./kit";
import type { Trip } from "../types";
import { ProfileButton } from "./AppNav";
import { authClient } from "@/lib/auth-client";

export const COMMON_ZONES = [
  "Asia/Bangkok",
  "Africa/Addis_Ababa",
  "Europe/London",
  "Europe/Paris",
  "America/New_York",
  "America/Los_Angeles",
  "Asia/Tokyo",
  "Asia/Dubai",
  "Africa/Nairobi",
  "UTC",
];

export function allZones(): string[] {
  try {
    const fn = (
      Intl as unknown as { supportedValuesOf?: (k: string) => string[] }
    ).supportedValuesOf;
    if (fn) return fn("timeZone");
  } catch {
    /* old browser */
  }
  return COMMON_ZONES;
}

export default function TripsList() {
  // Dated trips newest first, then bucket-list trips (no dates yet) newest first.
  const trips = useLiveQuery(async () =>
    (await db().trips.toArray())
      .filter((t) => !t.deleted)
      .sort((a, b) => {
        const ba = isBucketList(a) ? 1 : 0;
        const bb = isBucketList(b) ? 1 : 0;
        return (
          ba - bb ||
          b.startDate.localeCompare(a.startDate) ||
          b.createdAt - a.createdAt
        );
      }),
  );
  const routes = useLiveQuery(
    async () =>
      new Map(
        (await db().routes.toArray())
          .filter((r) => !r.deleted)
          .map((r) => [r.id, r]),
      ),
  );
  const route = useRoute();
  const past = route[1] === "past";
  const wantsNew = route.includes("new");
  const [open, setOpen] = useState(wantsNew);
  const [startDated, setStartDated] = useState(wantsNew ? past : true);
  const [busy, setBusy] = useState(false);
  const [naming, setNaming] = useState(false);
  const [trailName, setTrailName] = useState("");
  const [seeAll, setSeeAll] = useState(false);
  const [saving, setSaving] = useState(false);
  const [quickSaved, setQuickSaved] = useState<SavedTo | null>(null);
  const [more, setMore] = useState(false);
  const [added, setAdded] = useState<{ text: string; tripId: string } | null>(null);
  // The photo of the card in the middle of the carousel fills the blurred backdrop.
  const [focusPhoto, setFocusPhoto] = useState<string | null>(null);
  const onCurrent = useCallback(
    (t: Trip | undefined) => setFocusPhoto(t?.coverMediaId ?? null),
    [],
  );

  function subtitle(t: NonNullable<typeof trips>[number]) {
    const when = isBucketList(t)
      ? `Bucket list${t.priority === "someday" ? " · someday" : t.priority === "realistic" ? " · realistic soon" : " · no dates yet"}`
      : `${prettyDate(t.startDate, false)} – ${prettyDate(t.endDate, false)}`;
    const r = t.routeId ? routes?.get(t.routeId) : undefined;
    if (!r) return when;
    const n = trips!.filter((x) => x.routeId === r.id).length;
    return `${when} · on ${r.title}, ${t.routeOrder ?? "?"} of ${n}`;
  }

  async function loadTest() {
    setBusy(true);
    try {
      const t = await loadBangkokTestTrip();
      go(`t/${t.id}`);
    } finally {
      setBusy(false);
    }
  }

  if (trips?.length === 0)
    return (
      <>
        <Welcome
          onStart={() => {
            setStartDated(false);
            setOpen(true);
          }}
          onSample={loadTest}
          busy={busy}
        />
        {open && (
          <NewTripFlow
            key={`${startDated}`}
            onClose={() => setOpen(false)}
            startDated={startDated}
          />
        )}
      </>
    );

  return (
    <main
      className="relative mx-auto min-h-dvh max-w-md px-5 pb-32 pt-8 lg:max-w-4xl lg:pt-12"
      style={{ color: "var(--sj-trips-fg)" }}
    >
      {/* Trips: the Japan carousel layout over a blurred backdrop of the photo in focus, on linen, olive accents (Mahlet, 22 Dec). */}
      <BlurBackdrop mediaId={seeAll ? null : focusPhoto} />
      <div className="relative">
        <header className="mb-5 flex items-start justify-between">
          <div>
            <p
              className="font-hand text-2xl"
              style={{ color: "var(--sj-olive)" }}
            >
              your trips
            </p>
            <h1 className="font-serif text-4xl tracking-tight">Trips</h1>
          </div>
          <div className="flex items-center gap-1">
            <button
              aria-label="More"
              onClick={() => setMore(true)}
              className="grid h-12 w-12 place-items-center rounded-full"
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-card shadow-sm" style={{ border: "1px solid var(--sj-outline)" }}>
                <DotsThreeIcon size={22} weight="bold" />
              </span>
            </button>
            <button
              aria-label="New trip"
              onClick={() => {
                setStartDated(past);
                setOpen(true);
              }}
              className="grid h-12 w-12 place-items-center rounded-full"
            >
              <span className="grid h-10 w-10 place-items-center rounded-full text-white shadow-sm" style={{ background: "var(--sj-olive)" }}>
                <PlusIcon size={20} weight="bold" />
              </span>
            </button>
            <ProfileButton />
          </div>
        </header>

        {/* The quicker save (Mahlet, 23 Dec): paste a link here, the category and trip chips
            appear under it, then one Save. No need to open a trip first. */}
        <div className="mb-5">
          {past ? (
            quickSaved ? (
              <SavedNote saved={quickSaved} onAgain={() => setQuickSaved(null)} />
            ) : (
              <QuickSave compact onSaved={setQuickSaved} />
            )
          ) : (
            <>
              {/* The bucket list's one add box (Mahlet, 24 Dec): a place, an idea or a link. */}
              <BucketAdd onAdded={setAdded} />
              {added && (
                <p role="status" className="mt-2 flex items-center justify-between gap-2 px-1 text-sm" style={{ color: "var(--sj-olive)" }}>
                  <span>{added.text}</span>
                  <button className="font-semibold underline underline-offset-4" onClick={() => go(`t/${added.tripId}`)}>
                    Open
                  </button>
                </p>
              )}
            </>
          )}
        </div>

        {/* Bucket list (dreams, no dates) and the trips that happen or happened, kept apart. */}
        <div className="mb-5">
          <SegmentedTabs
            tone="olive"
            label="Which trips"
            value={past ? "past" : "bucket"}
            onChange={(k) => {
              setSeeAll(false);
              go(k === "past" ? "trips/past" : "trips", true);
            }}
            options={[
              { key: "bucket", label: "Bucket list" },
              { key: "past", label: "Past trips" },
            ]}
          />
        </div>

        {trips === undefined ? (
          <div
            role="status"
            className="h-80 animate-pulse rounded-[2rem] bg-ink/10 motion-reduce:animate-none"
          >
            <span className="sr-only">Loading your trips</span>
          </div>
        ) : (
          (() => {
            const shown = favouritesFirst(
              trips.filter((t) => isBucketList(t) !== past),
            );
            if (!shown.length)
              return (
                <EmptyState
                  title={
                    past
                      ? "No trips with dates yet"
                      : "Your bucket list is empty"
                  }
                  body={
                    past
                      ? "Dated trips land here."
                      : "Save the places you dream of."
                  }
                  action={
                    <button
                      className={btnOlive}
                      onClick={() => {
                        setStartDated(past);
                        setOpen(true);
                      }}
                    >
                      <Plus size={18} />{" "}
                      {past ? "Start a trip" : "Start a bucket list"}
                    </button>
                  }
                />
              );
            return (
              <>
                {!seeAll && (
                  <PlacesCarousel
                    key={past ? "past" : "bucket"}
                    trips={shown}
                    onCurrent={onCurrent}
                  />
                )}
                {(seeAll || shown.length > 1) && (
                  <div className="mt-3 flex justify-end">
                    <button
                      className="min-h-12 px-2 text-sm font-medium underline underline-offset-4"
                      style={{ color: "var(--sj-olive)" }}
                      onClick={() => setSeeAll(!seeAll)}
                    >
                      {seeAll
                        ? "Back to the carousel"
                        : `See all ${shown.length}`}
                    </button>
                  </div>
                )}
                {seeAll && (
                  <ul className="grid grid-cols-2 gap-3">
                    {shown.map((t) => (
                      <li key={t.id}>
                        <button
                          onClick={() => go(`t/${t.id}`)}
                          className={`${raised} block w-full overflow-hidden text-left`}
                          style={outline}
                        >
                          {t.coverMediaId ? (
                            <Thumb
                              mediaId={t.coverMediaId}
                              className="aspect-square w-full"
                            />
                          ) : (
                            <span className="grid aspect-square w-full place-items-center bg-ink/5 font-serif text-4xl">
                              {placeName(t).slice(0, 1)}
                            </span>
                          )}
                          <span className="block p-3">
                            <span className="block truncate font-serif text-lg leading-tight">
                              {placeName(t)}
                            </span>
                            <span className="block truncate text-xs text-muted">
                              {t.title === placeName(t) ? subtitle(t) : t.title}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            );
          })()
        )}

        {!past && <BucketGroups />}

        {!!routes?.size && (
          <section className="mt-8">
            <p
              className="mb-2 font-hand text-xl"
              style={{ color: "var(--sj-olive)" }}
            >
              your trails
            </p>
            <ul className="space-y-2">
              {[...routes.values()].map((r) => {
                const stops = trips ? trailStops(trips, r.id) : [];
                return (
                  <li key={r.id}>
                    <button
                      onClick={() => go(`trail/${r.id}`)}
                      className={`${raised} flex w-full items-center gap-3 p-4 text-left`}
                    >
                      <Route
                        size={20}
                        className="shrink-0"
                        style={{ color: "var(--sj-olive)" }}
                      />
                      <div className="min-w-0">
                        <p className="truncate font-serif text-xl">{r.title}</p>
                        <p
                          className="truncate text-sm"
                          style={{ color: "var(--sj-trips-fg-soft)" }}
                        >
                          {stops.length
                            ? stops.map((t) => t.title).join(" → ")
                            : "No places yet"}
                        </p>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

      </div>
      <SaveSheet open={saving} onClose={() => setSaving(false)} />
      <BottomSheet open={more} onOpenChange={setMore} title="More" linen>
        <div className="space-y-2.5 pb-2">
          {naming ? (
            <form
              className="flex gap-2"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!trailName.trim()) return;
                const t = await createTrail(trailName);
                setNaming(false);
                setTrailName("");
                setMore(false);
                go(`trail/${t.id}`);
              }}
            >
              <input
                className={input}
                value={trailName}
                onChange={(e) => setTrailName(e.target.value)}
                placeholder="Trail name, like Iberia someday"
                aria-label="New trail name"
                autoFocus
              />
              <button className={btnGhost}>Start</button>
            </form>
          ) : (
            <MoreRow icon={<PathIcon size={24} weight="duotone" color="var(--sj-olive)" />} title="New trail" sub="Link trips into one route" onClick={() => setNaming(true)} />
          )}
          <MoreRow icon={<DownloadSimpleIcon size={24} weight="duotone" color="var(--sj-olive)" />} title="Import saved posts" sub="From Instagram or TikTok" onClick={() => go("import")} />
          {!!trips?.length && (
            <MoreRow icon={<MapTrifoldIcon size={24} weight="duotone" color="var(--sj-olive)" />} title="Map of everything I saved" sub="All your saves on one map" onClick={() => go("places")} />
          )}
          {!trips?.some((t) => t.title === "Bangkok" && t.startDate === "2026-12-01") && (
            <MoreRow
              icon={<BookOpen size={22} style={{ color: "var(--sj-olive)" }} />}
              title={busy ? "Loading…" : "Load the Bangkok test trip"}
              sub="A sample trip to try things out"
              onClick={() => {
                setMore(false);
                void loadTest();
              }}
            />
          )}
        </div>
      </BottomSheet>
      {open && (
        <NewTripFlow
          key={`${startDated}`}
          onClose={() => setOpen(false)}
          startDated={startDated}
        />
      )}
    </main>
  );
}

/** First visit: a dark hero where the photos stack up, one button, then what's inside on scroll. */
function Welcome({
  onStart,
  onSample,
  busy,
}: {
  onStart: () => void;
  onSample: () => void;
  busy: boolean;
}) {
  const session = authClient.useSession();
  return (
    <main className="min-h-dvh bg-navy-deep text-cream">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 pt-6">
        <span className="font-serif text-2xl tracking-tight">
          sojourn<span className="text-cream/50">(al)</span>
        </span>
        {!session.isPending && !session.data?.user && (
          <button
            className="hit relative text-sm text-cream/70 underline-offset-4 hover:underline"
            onClick={() => go("settings")}
          >
            Sign in
          </button>
        )}
      </header>
      <section className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-md flex-col items-center justify-center gap-8 px-5 pb-10 text-center">
        <p className="font-serif text-4xl tracking-tight sm:text-5xl">
          Where to next?
        </p>
        <WelcomeStack />
        <button
          className="rounded-full bg-cream px-8 py-3 font-medium text-navy-deep transition hover:bg-white"
          onClick={onStart}
        >
          Start your first trip
        </button>
      </section>
      <section className="mx-auto max-w-md px-5 pb-24">
        <p className="font-hand text-2xl text-[#F0A091]">what&apos;s inside</p>
        <WelcomeTimeline />
        <button
          className="mt-14 min-h-12 text-sm text-cream/70 underline underline-offset-4"
          onClick={onSample}
          disabled={busy}
        >
          Or look around a sample trip to Bangkok
        </button>
      </section>
    </main>
  );
}

function MoreRow({ icon, title, sub, onClick }: { icon: React.ReactNode; title: string; sub: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`${raised} flex w-full items-center gap-3 px-4 py-3 text-left`}>
      {icon}
      <span className="min-w-0">
        <span className="block font-semibold">{title}</span>
        <span className="block text-sm" style={{ color: "var(--sj-trips-fg-soft)" }}>{sub}</span>
      </span>
    </button>
  );
}
