"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { BookOpen, FileDown, Link2, MapPinned, Plus, Route } from "lucide-react";
import { useCallback, useState } from "react";
import { db, patch } from "../db";
import { rememberUsualCategories, usualCategories } from "../categories";
import { CategoryPicker } from "./Panels";
import { countryByCode, countryForZone } from "../countries";
import { createTrail, startTrip, trailStops } from "../trails";
import { guessTimeZone, isBucketList, loadBangkokTestTrip } from "../trip";
import { prettyDate, todayIn, addDays } from "../time";
import { Sheet, Thumb, btnGhost, btnPrimary, input, label } from "./bits";
import DateRangeField from "./DateRangeField";
import { CountrySelect, CurrencySelect, ZoneSelect } from "./Pickers";
import WelcomeStack from "./WelcomeStack";
import WelcomeTimeline from "./WelcomeTimeline";
import { go, useRoute } from "./hooks";
import PlacesCarousel, { favouritesFirst, placeName } from "./PlacesCarousel";
import { BlurBackdrop, EmptyState, SegmentedTabs, btnOlive, outline, raised } from "./kit";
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
    const fn = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf;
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
        return ba - bb || b.startDate.localeCompare(a.startDate) || b.createdAt - a.createdAt;
      }),
  );
  const routes = useLiveQuery(async () => new Map((await db().routes.toArray()).filter((r) => !r.deleted).map((r) => [r.id, r])));
  const route = useRoute();
  const past = route[1] === "past";
  const wantsNew = route.includes("new");
  const [open, setOpen] = useState(wantsNew);
  const [startDated, setStartDated] = useState(wantsNew ? past : true);
  const [busy, setBusy] = useState(false);
  const [naming, setNaming] = useState(false);
  const [trailName, setTrailName] = useState("");
  const [seeAll, setSeeAll] = useState(false);
  // The photo of the card in the middle of the carousel fills the blurred backdrop.
  const [focusPhoto, setFocusPhoto] = useState<string | null>(null);
  const onCurrent = useCallback((t: Trip | undefined) => setFocusPhoto(t?.coverMediaId ?? null), []);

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
        <NewTripSheet key={`${open}-${startDated}`} open={open} onClose={() => setOpen(false)} startDated={startDated} />
      </>
    );

  return (
    <main className="relative mx-auto min-h-dvh max-w-md px-5 pb-32 pt-8 lg:max-w-4xl lg:pt-12" style={{ color: "var(--sj-trips-fg)" }}>
      {/* Trips: the Japan carousel layout over a blurred backdrop of the photo in focus, on linen, olive accents (Mahlet, 22 Dec). */}
      <BlurBackdrop mediaId={seeAll ? null : focusPhoto} />
      <div className="relative">
      <header className="mb-5 flex items-start justify-between">
        <div>
          <p className="font-hand text-2xl" style={{ color: "var(--sj-olive)" }}>your trips</p>
          <h1 className="font-serif text-4xl tracking-tight">Trips</h1>
        </div>
        <ProfileButton />
      </header>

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
        <div role="status" className="h-80 animate-pulse rounded-[2rem] bg-ink/10 motion-reduce:animate-none">
          <span className="sr-only">Loading your trips</span>
        </div>
      ) : (
        (() => {
          const shown = favouritesFirst(trips.filter((t) => isBucketList(t) !== past));
          if (!shown.length)
            return (
              <EmptyState
                title={past ? "No trips with dates yet" : "Your bucket list is empty"}
                body={
                  past
                    ? "When a trip has dates, it lands here with its days, photos and journal."
                    : "Save the places you dream of. Posts from Instagram or TikTok, food and things to do all land in one place."
                }
                action={
                  <button
                    className={btnOlive}
                    onClick={() => {
                      setStartDated(past);
                      setOpen(true);
                    }}
                  >
                    <Plus size={18} /> {past ? "Start a trip" : "Start a bucket list"}
                  </button>
                }
              />
            );
          return (
            <>
              {!seeAll && <PlacesCarousel key={past ? "past" : "bucket"} trips={shown} onCurrent={onCurrent} />}
              {(seeAll || shown.length > 1) && (
                <div className="mt-3 flex justify-end">
                  <button className="min-h-12 px-2 text-sm font-medium underline underline-offset-4" style={{ color: "var(--sj-olive)" }} onClick={() => setSeeAll(!seeAll)}>
                    {seeAll ? "Back to the carousel" : `See all ${shown.length}`}
                  </button>
                </div>
              )}
              {seeAll && (
                <ul className="grid grid-cols-2 gap-3">
                  {shown.map((t) => (
                    <li key={t.id}>
                      <button onClick={() => go(`t/${t.id}`)} className={`${raised} block w-full overflow-hidden text-left`} style={outline}>
                        {t.coverMediaId ? (
                          <Thumb mediaId={t.coverMediaId} className="aspect-square w-full" />
                        ) : (
                          <span className="grid aspect-square w-full place-items-center bg-ink/5 font-serif text-4xl">{placeName(t).slice(0, 1)}</span>
                        )}
                        <span className="block p-3">
                          <span className="block truncate font-serif text-lg leading-tight">{placeName(t)}</span>
                          <span className="block truncate text-xs text-muted">{t.title === placeName(t) ? subtitle(t) : t.title}</span>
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

      {!!routes?.size && (
        <section className="mt-8">
          <p className="mb-2 font-hand text-xl" style={{ color: "var(--sj-olive)" }}>your trails</p>
          <ul className="space-y-2">
            {[...routes.values()].map((r) => {
              const stops = trips ? trailStops(trips, r.id) : [];
              return (
                <li key={r.id}>
                  <button
                    onClick={() => go(`trail/${r.id}`)}
                    className={`${raised} flex w-full items-center gap-3 p-4 text-left`}
                  >
                    <Route size={20} className="shrink-0" style={{ color: "var(--sj-olive)" }} />
                    <div className="min-w-0">
                      <p className="truncate font-serif text-xl">{r.title}</p>
                      <p className="truncate text-sm" style={{ color: "var(--sj-trips-fg-soft)" }}>{stops.length ? stops.map((t) => t.title).join(" → ") : "No places yet"}</p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="mt-8 flex flex-col gap-3 text-ink sm:grid sm:grid-cols-2">
        <button
          className={btnOlive}
          onClick={() => {
            setStartDated(true);
            setOpen(true);
          }}
        >
          <Plus size={18} /> New trip
        </button>
        {naming ? (
          <form
            className="flex gap-2"
            onSubmit={async (e) => {
              e.preventDefault();
              const t = await createTrail(trailName);
              setNaming(false);
              setTrailName("");
              go(`trail/${t.id}`);
            }}
          >
            <input className={input} value={trailName} onChange={(e) => setTrailName(e.target.value)} placeholder="Trail name, like Iberia someday" aria-label="New trail name" autoFocus />
            <button className={btnGhost}>Start</button>
          </form>
        ) : (
          <button className={btnGhost} onClick={() => setNaming(true)}>
            <Route size={16} /> New trail
          </button>
        )}
        <button className={btnGhost} onClick={() => go("share")}>
          <Link2 size={16} /> Paste a link from Instagram or TikTok
        </button>
        <button className={btnGhost} onClick={() => go("import")}>
          <FileDown size={16} /> Import all my saved posts
        </button>
        {!!trips?.length && (
          <button className={btnGhost} onClick={() => go("places")}>
            <MapPinned size={16} /> Map of everything I saved
          </button>
        )}
        {!trips?.some((t) => t.title === "Bangkok" && t.startDate === "2026-12-01") && (
          <button className={btnGhost} onClick={loadTest} disabled={busy}>
            <BookOpen size={16} /> {busy ? "Loading…" : "Load the Bangkok test trip"}
          </button>
        )}
      </div>

      </div>
      <NewTripSheet key={`${open}-${startDated}`} open={open} onClose={() => setOpen(false)} startDated={startDated} />
    </main>
  );
}

/** First visit: a dark hero where the photos stack up, one button, then what's inside on scroll. */
function Welcome({ onStart, onSample, busy }: { onStart: () => void; onSample: () => void; busy: boolean }) {
  const session = authClient.useSession();
  return (
    <main className="min-h-dvh bg-navy-deep text-cream">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-5 pt-6">
        <span className="font-serif text-2xl tracking-tight">
          sojourn<span className="text-cream/50">(al)</span>
        </span>
        {!session.isPending && !session.data?.user && (
          <button className="text-sm text-cream/70 underline-offset-4 hover:underline" onClick={() => go("settings")}>
            Sign in
          </button>
        )}
      </header>
      <section className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-md flex-col items-center justify-center gap-8 px-5 pb-10 text-center">
        <p className="font-serif text-4xl tracking-tight sm:text-5xl">Where to next?</p>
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
        <button className="mt-14 text-sm text-cream/60 underline underline-offset-4" onClick={onSample} disabled={busy}>
          Or look around a sample trip to Bangkok
        </button>
      </section>
    </main>
  );
}

function NewTripSheet({ open, onClose, trailId, startDated = true }: { open: boolean; onClose: () => void; trailId?: string | null; startDated?: boolean }) {
  const here = guessTimeZone();
  const today = todayIn(here);
  const [country, setCountry] = useState<string | null>(null);
  const [place, setPlace] = useState("");
  const [start, setStart] = useState(today);
  const [end, setEnd] = useState(addDays(today, 6));
  const [tz, setTz] = useState(here);
  const [home, setHome] = useState(here);
  const [currency, setCurrency] = useState(countryForZone(here)?.currency ?? "USD");
  const [dated, setDated] = useState(startDated);
  const [trail, setTrail] = useState<string>(trailId ?? "");
  const [trailName, setTrailName] = useState("");
  const [err, setErr] = useState("");
  const [cats, setCats] = useState<string[]>(() => usualCategories());
  const trails = useLiveQuery(async () => (await db().routes.toArray()).filter((r) => !r.deleted), []);
  const c = countryByCode(country);

  function pickCountry(code: string | null) {
    setCountry(code);
    const next = countryByCode(code);
    if (next) {
      setTz(next.zone);
      if (next.currency) setCurrency(next.currency);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!country && !place.trim()) return setErr("Pick a country, or name the place.");
    if (dated && end < start) return setErr("The end date is before the start date.");
    if (trail === "new" && !trailName.trim()) return setErr("Give the new trail a name.");
    const toTrail = trail === "new" ? (await createTrail(trailName)).id : trail || null;
    const t = await startTrip({
      countryCode: country,
      place,
      startDate: dated ? start : "",
      endDate: dated ? end : "",
      timeZone: tz,
      homeTimeZone: home,
      currency,
      trailId: toTrail,
    });
    await patch("trips", t.id, { categories: cats });
    rememberUsualCategories(cats);
    onClose();
    go(`t/${t.id}`);
  }

  return (
    <Sheet open={open} onClose={onClose} title="New trip">
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className={label} htmlFor="tco">Where to?</label>
          <CountrySelect id="tco" value={country} onChange={pickCountry} />
          {c && (
            <p className="mt-1 text-xs text-muted">
              {c.capital ? `Capital ${c.capital} · ` : ""}
              {c.languages.slice(0, 3).join(", ")}
              {c.calling ? ` · calling code ${c.calling}` : ""}
            </p>
          )}
        </div>
        <div>
          <label className={label} htmlFor="tt">City or place (optional)</label>
          <input id="tt" className={input} value={place} onChange={(e) => setPlace(e.target.value)} placeholder={c?.capital ?? "Lisbon"} />
        </div>
        <div>
          <span className={label}>When</span>
          <div className="grid grid-cols-2 gap-1 rounded-full border border-ink/15 bg-card p-1 text-sm" role="radiogroup" aria-label="When">
            {(
              [
                [true, "I have dates"],
                [false, "Bucket list, no dates"],
              ] as const
            ).map(([v, l]) => (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={dated === v}
                onClick={() => setDated(v)}
                className={`rounded-full px-3 py-1.5 ${dated === v ? "bg-ink text-paper" : "text-muted hover:bg-cream/60"}`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
        {dated ? (
          <DateRangeField
            start={start}
            end={end}
            onChange={(a, b) => {
              setStart(a);
              setEnd(b);
            }}
          />
        ) : (
          <p className="text-sm text-muted">Save links, places, food and things to do now. Add dates whenever the trip is real.</p>
        )}
        <div>
          <label className={label} htmlFor="tz">Time zone there</label>
          <ZoneSelect id="tz" value={tz} onChange={setTz} country={country} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label} htmlFor="th">Home time zone</label>
            <ZoneSelect id="th" value={home} onChange={setHome} country={countryForZone(here)?.code} />
          </div>
          <div>
            <label className={label} htmlFor="tc">Currency</label>
            <CurrencySelect id="tc" value={currency} onChange={setCurrency} />
          </div>
        </div>
        <div>
          <label className={label} htmlFor="ttr">Part of a trail?</label>
          <select id="ttr" className={input} value={trail} onChange={(e) => setTrail(e.target.value)}>
            <option value="">No</option>
            {trails?.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
            <option value="new">Start a new trail…</option>
          </select>
          {trail === "new" && (
            <input className={`${input} mt-2`} value={trailName} onChange={(e) => setTrailName(e.target.value)} placeholder="Trail name, like Iberia someday" aria-label="New trail name" />
          )}
        </div>
        <div>
          <span className={label}>What will you save here?</span>
          <CategoryPicker value={cats} onChange={setCats} />
        </div>
        {err && <p className="text-sm text-accent">{err}</p>}
        <button className={`${btnPrimary} w-full`} type="submit">
          {dated ? "Start the trip" : "Start the bucket list"}
        </button>
      </form>
    </Sheet>
  );
}
