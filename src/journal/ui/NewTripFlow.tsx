"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { DayPicker, type DateRange } from "react-day-picker";
import { format, parseISO } from "date-fns";
import {
  CameraIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CheckIcon,
  CopyIcon,
  LinkSimpleIcon,
  ShareNetworkIcon,
  XIcon,
} from "@phosphor-icons/react";
import { rememberUsualCategories, usualCategories } from "../categories";
import { countryByCode, countryForZone } from "../countries";
import { db, patch } from "../db";
import { importPhotos } from "../media";
import { PHOTOS, src as photoSrc, templatePhotoFile } from "../photos";
import { todayIn } from "../time";
import {
  createTrail,
  refineDestination,
  roughDestination,
  startTrip,
} from "../trails";
import { guessTimeZone, setTripDates } from "../trip";
import { syncNow } from "../sync";
import type { Trip } from "../types";
import { authClient } from "@/lib/auth-client";
import { btnGhost, btnPrimary, input } from "./bits";
import { go, useOnline } from "./hooks";
import { CategoryPicker } from "./Panels";
import { CurrencySelect, ZoneSelect } from "./Pickers";
import { PlaceSearch, SegmentedTabs } from "./kit";
import {
  Root as Tabs,
  TabsList,
  TabsTrigger,
} from "@animate-ui/react/primitives/radix-ui/tabs";

/**
 * New trip, one step per screen (agreed 22 Dec): where, when, cover photo, companions, categories,
 * budget. Styled after Mahlet's light reference (her second picture, 22 Dec): linen page, small
 * olive kicker, serif headline, a short line under it, white rounded cards numbered #01, #02...
 * Built from the parts we have: Pickers, SegmentedTabs, CategoryPicker; react-day-picker for the
 * calendar; Motion for the slide between steps.
 */
const STEPS = [
  "where",
  "when",
  "cover",
  "people",
  "categories",
  "budget",
] as const;
type Step = (typeof STEPS)[number];

const field = `${input} border-white bg-white shadow-[0_6px_18px_-14px_rgba(23,43,70,0.5)]`;
const fieldLabel = "mb-1.5 block text-sm font-medium";
const ymd = (d: Date) => format(d, "yyyy-MM-dd");

export default function NewTripFlow({
  onClose,
  startDated = true,
  trailId,
  edit,
}: {
  onClose: () => void;
  startDated?: boolean;
  trailId?: string | null;
  /** Opens the same steps on an existing trip, filled in, to change anything (Mahlet, 23 Dec). */
  edit?: Trip;
}) {
  const here = guessTimeZone();
  const today = todayIn(here);
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const origCountry = edit?.destination?.countryCode ?? null;
  const origPlace = edit ? (edit.destination?.name ?? edit.title) : "";
  const [country, setCountry] = useState<string | null>(origCountry);
  const [place, setPlace] = useState(origPlace);
  const [dated, setDated] = useState(edit ? !!edit.startDate : startDated);
  // No dates are filled in for them: a trip only gets dates they picked, so a bucket list stays one.
  const [range, setRange] = useState<DateRange | undefined>(
    edit?.startDate
      ? {
          from: parseISO(edit.startDate),
          to: edit.endDate ? parseISO(edit.endDate) : undefined,
        }
      : undefined,
  );
  const [cover, setCover] = useState<number | "own" | null>(null);
  const [ownFile, setOwnFile] = useState<File | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [cats, setCats] = useState<string[]>(() =>
    edit?.categories?.length ? edit.categories : usualCategories(),
  );
  const [budget, setBudget] = useState(edit?.budget ? String(edit.budget) : "");
  const [tz, setTz] = useState(edit?.timeZone ?? here);
  const [home, setHome] = useState(edit?.homeTimeZone ?? here);
  const [currency, setCurrency] = useState(
    edit?.currency ?? countryForZone(here)?.currency ?? "USD",
  );
  const [trail, setTrail] = useState<string>(trailId ?? "");
  const [trailName, setTrailName] = useState("");
  const [tripId, setTripId] = useState<string | null>(edit?.id ?? null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const trails = useLiveQuery(
    async () => (await db().routes.toArray()).filter((r) => !r.deleted),
    [],
  );
  const step: Step = STEPS[i];
  const last = i === STEPS.length - 1;

  /** Makes the trip from the answers so far, or brings the one made earlier (for an invite) up to date. */
  async function ensureTrip(): Promise<Trip> {
    const start = dated && range?.from ? ymd(range.from) : "";
    const end = dated && range?.to ? ymd(range.to) : "";
    const existing = tripId ? await db().trips.get(tripId) : null;
    if (existing && !existing.deleted) {
      if (existing.startDate !== start || existing.endDate !== end)
        await setTripDates(existing, start, end);
      if (edit && (place.trim() !== origPlace || country !== origCountry)) {
        const c = countryByCode(country);
        const renamed = await patch("trips", existing.id, {
          title: place.trim() || c?.name || existing.title,
          destination: roughDestination(country, place),
        });
        if (renamed)
          void refineDestination(renamed, country, place).catch(() => undefined);
      }
      return (
        (await patch("trips", existing.id, {
          timeZone: tz,
          homeTimeZone: home,
          currency,
        })) ?? existing
      );
    }
    const toTrail =
      trail === "new" ? (await createTrail(trailName)).id : trail || null;
    const t = await startTrip({
      countryCode: country,
      place,
      startDate: start,
      endDate: end,
      timeZone: tz,
      homeTimeZone: home,
      currency,
      trailId: toTrail,
    });
    setTripId(t.id);
    return t;
  }

  function pickCountry(code: string | null) {
    setCountry(code);
    const next = countryByCode(code);
    if (next) {
      setTz(next.zone);
      if (next.currency) setCurrency(next.currency);
    }
  }

  function check(): string {
    if (step === "where" && !country && !place.trim())
      return "Pick a country, or name the place.";
    if (step === "where" && trail === "new" && !trailName.trim())
      return "Give the new trail a name.";
    if (step === "when" && dated && (!range?.from || !range?.to))
      return "Tap the first day, then the last day.";
    if (step === "categories" && !cats.length) return "Pick at least one.";
    return "";
  }

  function move(by: number) {
    const problem = by > 0 ? check() : "";
    setErr(problem);
    if (problem) return;
    // Editing: every step has Save changes, and the tabs move between steps.
    if (by > 0 && (last || edit)) return void finish();
    if (i + by < 0) return onClose();
    setDir(by);
    setI(i + by);
  }

  function jump(to: number) {
    if (to === i) return;
    setErr("");
    setDir(to > i ? 1 : -1);
    setI(to);
  }

  /** Before making the trip, check every step and open the first one that still needs an answer. */
  function firstProblem(): { at: number; msg: string } | null {
    if (!country && !place.trim())
      return { at: 0, msg: "Pick a country, or name the place." };
    if (trail === "new" && !trailName.trim())
      return { at: 0, msg: "Give the new trail a name." };
    if (dated && (!range?.from || !range?.to))
      return { at: 1, msg: "Tap the first day, then the last day." };
    if (!cats.length) return { at: 4, msg: "Pick at least one category." };
    return null;
  }

  async function finish() {
    const p = firstProblem();
    if (p) {
      jump(p.at);
      setErr(p.msg);
      return;
    }
    setBusy(true);
    try {
      const t = await ensureTrip();
      const amount = Number(budget.replace(/[^\d.]/g, ""));
      await patch("trips", t.id, {
        categories: cats,
        ...(amount > 0 ? { budget: amount } : {}),
      });
      if (!edit) rememberUsualCategories(cats);
      const file =
        cover === "own"
          ? ownFile
          : cover !== null
            ? await templatePhotoFile(cover, t.title)
            : null;
      if (file) {
        const sum = await importPhotos(t, [file]).catch(() => null);
        if (sum?.mediaIds[0])
          await patch("trips", t.id, { coverMediaId: sum.mediaIds[0] });
      }
      if (picked.length) await addCompanions(t.id, picked).catch(() => null);
      onClose();
      go(`t/${t.id}`);
    } catch (e) {
      setErr(
        e instanceof Error ? e.message : "Something went wrong. Try again.",
      );
      setBusy(false);
    }
  }

  const head: Record<Step, [string, string, string]> = {
    where: [
      "Where to",
      "Where are you going?",
      "Search a country or a city, then tap it. You can change it later.",
    ],
    when: [
      "When",
      dated ? "Pick your dates" : "Someday works",
      dated
        ? "Tap the first day, then the last day."
        : "Save places and ideas now, and add dates when the trip is real.",
    ],
    cover: [
      "Cover photo",
      "Choose a cover",
      "It sits at the top of the trip. Pick one of ours or use your own.",
    ],
    people: [
      "Companions",
      "Who's coming?",
      "Pick anyone coming along, or send a link. You can skip this and add people later.",
    ],
    categories: [
      "What you'll save",
      "Pick your categories",
      "Your usual picks are ticked. Add or take away any.",
    ],
    budget: [
      "Budget",
      "Set a budget",
      "Optional. A rough total helps you see what's left as you go.",
    ],
  };
  const [kicker, title, lede] = head[step];

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col"
      style={{ background: "var(--sj-trips-bg)", color: "var(--sj-trips-fg)" }}
      role="dialog"
      aria-modal="true"
      aria-label={edit ? "Edit trip" : "New trip"}
    >
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col overflow-hidden">
        <header className="flex items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))]">
          <button
            onClick={onClose}
            className="grid h-12 w-12 place-items-center rounded-full hover:bg-ink/5"
            aria-label="Close"
          >
            <XIcon size={22} weight="light" />
          </button>
          <span
            className="font-serif text-lg tabular-nums"
            style={{ color: "var(--sj-trips-fg-soft)" }}
          >
            {String(i + 1).padStart(2, "0")} /{" "}
            {String(STEPS.length).padStart(2, "0")}
          </span>
        </header>
        {/* Step tabs (Mahlet, 23 Dec): tap any step to jump there; answers stay. Animate UI Tabs. */}
        <StepTabs i={i} onJump={jump} />

        <div className="relative flex-1 overflow-y-auto">
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.section
              key={step}
              custom={dir}
              variants={{
                in: (d: number) => ({ x: d * 48, opacity: 0 }),
                show: { x: 0, opacity: 1 },
                out: (d: number) => ({ x: d * -48, opacity: 0 }),
              }}
              initial="in"
              animate="show"
              exit="out"
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              className="px-5 pt-7 pb-40"
            >
              <p
                className="text-sm font-medium"
                style={{ color: "var(--sj-olive)" }}
              >
                {kicker}
              </p>
              <h1 className="mt-1 font-serif text-[2rem] leading-tight">
                {title}
              </h1>
              <p
                className="mt-2 text-[15px]"
                style={{ color: "var(--sj-trips-fg-soft)" }}
              >
                {lede}
              </p>
              <div className="mt-6 space-y-5">
                {step === "where" && (
                  <>
                    <PlaceSearch
                      id="nt-where"
                      value={{ countryCode: country, place }}
                      onChange={(p) => {
                        pickCountry(p.countryCode);
                        setPlace(p.place);
                      }}
                    />
                    {!!trails?.length && (
                      <div>
                        <label className={fieldLabel} htmlFor="nt-trail">
                          Part of a trail?{" "}
                          <span className="font-normal text-muted">
                            (optional)
                          </span>
                        </label>
                        <select
                          id="nt-trail"
                          className={field}
                          value={trail}
                          onChange={(e) => setTrail(e.target.value)}
                        >
                          <option value="">No</option>
                          {trails.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.title}
                            </option>
                          ))}
                          <option value="new">Start a new trail…</option>
                        </select>
                        {trail === "new" && (
                          <input
                            className={`${field} mt-2`}
                            value={trailName}
                            onChange={(e) => setTrailName(e.target.value)}
                            placeholder="Trail name, like Iberia someday"
                            aria-label="New trail name"
                          />
                        )}
                      </div>
                    )}
                  </>
                )}

                {step === "when" && (
                  <>
                    <SegmentedTabs
                      label="When"
                      tone="olive"
                      options={[
                        { key: "dates", label: "I have dates" },
                        { key: "someday", label: "Someday" },
                      ]}
                      value={dated ? "dates" : "someday"}
                      onChange={(k) => setDated(k === "dates")}
                    />
                    {dated && (
                      <div className="rounded-3xl bg-white p-3 shadow-[0_6px_18px_-14px_rgba(23,43,70,0.5)]">
                        <DayPicker
                          mode="range"
                          selected={range}
                          onSelect={setRange}
                          weekStartsOn={1}
                          defaultMonth={range?.from ?? parseISO(today)}
                          components={{
                            Chevron: ({ orientation }) =>
                              orientation === "left" ? (
                                <CaretLeftIcon size={18} />
                              ) : (
                                <CaretRightIcon size={18} />
                              ),
                          }}
                          classNames={{
                            root: "w-full",
                            months: "relative",
                            month_caption:
                              "flex h-11 items-center justify-center font-serif text-lg",
                            nav: "absolute inset-x-0 top-0 flex h-11 items-center justify-between",
                            button_previous:
                              "grid h-11 w-11 place-items-center rounded-full hover:bg-ink/5",
                            button_next:
                              "grid h-11 w-11 place-items-center rounded-full hover:bg-ink/5",
                            month_grid:
                              "w-full border-separate border-spacing-1",
                            weekdays: "",
                            weekday: "pb-1 text-xs font-normal text-muted",
                            day: "p-0 text-center",
                            day_button:
                              "aspect-square w-full rounded-xl text-sm tabular-nums transition hover:bg-ink/5",
                            today: "font-semibold",
                            outside: "opacity-30",
                            disabled: "opacity-30",
                            range_middle:
                              "[&>button]:rounded-xl [&>button]:bg-[color-mix(in_srgb,var(--sj-olive)_16%,transparent)]",
                            range_start:
                              "[&>button]:bg-[var(--sj-olive)] [&>button]:text-[var(--sj-olive-fg)]",
                            range_end:
                              "[&>button]:bg-[var(--sj-olive)] [&>button]:text-[var(--sj-olive-fg)]",
                            selected: "",
                          }}
                        />
                      </div>
                    )}
                  </>
                )}

                {step === "cover" && (
                  <ul className="grid grid-cols-2 gap-3">
                    {PHOTOS.map((p, n) => (
                      <li key={p.id}>
                        <NumberedCard
                          n={n + 1}
                          on={cover === n}
                          onClick={() => setCover(cover === n ? null : n)}
                          label={p.alt}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photoSrc(p.id)}
                            alt=""
                            loading="lazy"
                            onError={(e) =>
                              (e.currentTarget.style.display = "none")
                            }
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                        </NumberedCard>
                      </li>
                    ))}
                    <li>
                      <NumberedCard
                        n={PHOTOS.length + 1}
                        on={cover === "own"}
                        onClick={() => fileRef.current?.click()}
                        label="Use my own photo"
                      >
                        {ownFile ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={URL.createObjectURL(ownFile)}
                            alt=""
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                        ) : (
                          <span
                            className="absolute inset-0 grid place-items-center text-center text-sm"
                            style={{ color: "var(--sj-olive)" }}
                          >
                            <span className="grid justify-items-center gap-1">
                              <CameraIcon size={26} weight="light" />
                              Use my own
                            </span>
                          </span>
                        )}
                      </NumberedCard>
                      <input
                        ref={fileRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            setOwnFile(f);
                            setCover("own");
                          }
                        }}
                      />
                    </li>
                  </ul>
                )}

                {step === "people" && (
                  <CompanionsStep
                    picked={picked}
                    onPicked={setPicked}
                    ensureTrip={ensureTrip}
                  />
                )}

                {step === "categories" && (
                  <CategoryPicker value={cats} onChange={setCats} />
                )}

                {step === "budget" && (
                  <>
                    <div className="space-y-5">
                      <div>
                        <label className={fieldLabel} htmlFor="nt-budget">
                          Total budget{" "}
                          <span className="font-normal text-muted">
                            (optional)
                          </span>
                        </label>
                        <input
                          id="nt-budget"
                          inputMode="decimal"
                          className={field}
                          value={budget}
                          onChange={(e) => setBudget(e.target.value)}
                          placeholder="1500"
                        />
                      </div>
                      <div>
                        <label className={fieldLabel} htmlFor="nt-cur">
                          Currency
                        </label>
                        <CurrencySelect
                          id="nt-cur"
                          value={currency}
                          onChange={setCurrency}
                        />
                      </div>
                    </div>
                    <details className="rounded-2xl bg-white/70 p-4">
                      <summary className="cursor-pointer text-sm font-medium">
                        Time zones
                      </summary>
                      <div className="mt-4 space-y-4">
                        <div>
                          <label className={fieldLabel} htmlFor="nt-tz">
                            There
                          </label>
                          <ZoneSelect
                            id="nt-tz"
                            value={tz}
                            onChange={setTz}
                            country={country}
                          />
                        </div>
                        <div>
                          <label className={fieldLabel} htmlFor="nt-home">
                            At home
                          </label>
                          <ZoneSelect
                            id="nt-home"
                            value={home}
                            onChange={setHome}
                            country={countryForZone(here)?.code}
                          />
                        </div>
                      </div>
                    </details>
                  </>
                )}
              </div>
            </motion.section>
          </AnimatePresence>
        </div>

        <footer
          className="fixed inset-x-0 bottom-0 mx-auto w-full max-w-md px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          style={{
            background:
              "linear-gradient(to top, var(--sj-trips-bg) 70%, transparent)",
          }}
        >
          {err && (
            <p
              role="alert"
              className="mb-2 text-sm"
              style={{ color: "var(--sj-accent)" }}
            >
              {err}
            </p>
          )}
          {edit && (
            <button
              type="button"
              onClick={() => {
                onClose();
                go(`t/${edit.id}/settings`);
              }}
              className="mb-2 flex min-h-12 items-center text-sm font-medium underline underline-offset-4"
            >
              More trip settings
            </button>
          )}
          <div className="flex gap-3">
            <button
              type="button"
              className={`${btnGhost} min-w-24`}
              onClick={() => (edit ? onClose() : move(-1))}
              disabled={busy}
            >
              {i === 0 || edit ? "Cancel" : "Back"}
            </button>
            <button
              type="button"
              className={`${btnPrimary} flex-1`}
              onClick={() => move(1)}
              disabled={busy}
            >
              {busy
                ? edit
                  ? "Saving…"
                  : "Starting…"
                : edit
                  ? "Save changes"
                  : last
                  ? dated
                    ? "Start the trip"
                    : "Start the bucket list"
                  : (step === "cover" && cover === null) ||
                      (step === "people" && picked.length === 0)
                    ? "Skip"
                    : "Next"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

/** A white card numbered like the reference (#01), with a mauve check when chosen. */
function NumberedCard({
  n,
  on,
  onClick,
  label,
  tall = true,
  children,
}: {
  n: number;
  on: boolean;
  onClick: () => void;
  label: string;
  tall?: boolean;
  children: React.ReactNode;
}) {
  return (
    <motion.button
      type="button"
      role="radio"
      aria-checked={on}
      aria-label={label}
      onClick={onClick}
      whileTap={{ scale: 0.97 }}
      className={`relative block w-full overflow-hidden rounded-2xl border-2 bg-white text-left shadow-[0_8px_20px_-14px_rgba(23,43,70,0.55)] ${tall ? "aspect-[4/5]" : "aspect-[1/1]"} ${on ? "border-[var(--sj-accent)]" : "border-white"}`}
    >
      {children}
      <span
        className="pointer-events-none absolute top-2 right-3 font-serif text-lg text-white mix-blend-difference"
        aria-hidden
      >
        #{String(n).padStart(2, "0")}
      </span>
      {on && (
        <span
          className="absolute top-2 left-2 grid h-7 w-7 place-items-center rounded-full bg-[var(--sj-accent)] text-[var(--sj-accent-fg)]"
          aria-hidden
        >
          <CheckIcon size={14} weight="bold" />
        </span>
      )}
    </motion.button>
  );
}

/* ---------- Who's coming ---------- */

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: "same-origin",
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok)
    throw new Error(
      (body as { error?: string })?.error ?? `error ${res.status}`,
    );
  return body as T;
}

async function addCompanions(tripId: string, memberIds: string[]) {
  await syncNow(); // the trip has to be backed up before people can be added to it
  await call("/api/group", {
    method: "POST",
    body: JSON.stringify({ action: "addCompanions", tripId, memberIds }),
  });
}

/**
 * Mahlet, 23 Dec: no "just me / with others" cards. People they've planned with before are listed
 * to tick (optional, Next works with nobody picked). The invite link sits right on this step.
 */
function CompanionsStep({
  picked,
  onPicked,
  ensureTrip,
}: {
  picked: string[];
  onPicked: (ids: string[]) => void;
  ensureTrip: () => Promise<Trip>;
}) {
  const session = authClient.useSession();
  const online = useOnline();
  const signedIn = !!session.data?.user;
  const [people, setPeople] = useState<{ id: string; name: string }[] | null>(
    null,
  );
  const [link, setLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!signedIn || !online) return;
    let live = true;
    call<{ companions: { id: string; name: string }[] }>(
      "/api/group?companions=1",
    )
      .then((b) => live && setPeople(b.companions))
      .catch(() => live && setPeople([]));
    return () => {
      live = false;
    };
  }, [signedIn, online]);

  async function makeLink() {
    setBusy(true);
    setErr("");
    try {
      const t = await ensureTrip();
      await syncNow();
      const r = await call<{ invite: string }>("/api/group", {
        method: "POST",
        body: JSON.stringify({ action: "invite", tripId: t.id }),
      });
      setLink(`${location.origin}/app#join/${r.invite}`);
    } catch {
      setErr("The link didn't come through. Check the signal and try again.");
    } finally {
      setBusy(false);
    }
  }

  const card =
    "rounded-3xl bg-white p-4 shadow-[0_6px_18px_-14px_rgba(23,43,70,0.5)]";
  if (session.isPending) return null;

  return (
    <div className="space-y-4">
      {signedIn && people && people.length > 0 && (
        <div className={card}>
          <p className="mb-3 text-sm font-medium">
            People you&apos;ve travelled with
          </p>
          <ul className="space-y-1">
            {people.map((p) => {
              const on = picked.includes(p.id);
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() =>
                      onPicked(
                        on
                          ? picked.filter((x) => x !== p.id)
                          : [...picked, p.id],
                      )
                    }
                    className="flex min-h-14 w-full items-center gap-3 rounded-2xl px-2 text-left hover:bg-ink/5"
                  >
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-full font-serif text-lg"
                      style={{
                        background:
                          "color-mix(in srgb, var(--sj-olive) 14%, transparent)",
                        color: "var(--sj-olive)",
                      }}
                      aria-hidden
                    >
                      {p.name.charAt(0).toUpperCase()}
                    </span>
                    <span className="flex-1 truncate">{p.name}</span>
                    <span
                      aria-hidden
                      className={`grid h-7 w-7 place-items-center rounded-full border ${on ? "border-transparent bg-[var(--sj-accent)] text-[var(--sj-accent-fg)]" : "border-ink/20"}`}
                    >
                      {on && <CheckIcon size={14} weight="bold" />}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className={card}>
        <p className="flex items-center gap-2 font-medium">
          <LinkSimpleIcon
            size={20}
            weight="light"
            style={{ color: "var(--sj-olive)" }}
          />
          {people && people.length > 0
            ? "Invite someone new"
            : "Invite people to plan with you"}
        </p>
        {!signedIn ? (
          <>
            <p
              className="mt-1 text-sm"
              style={{ color: "var(--sj-trips-fg-soft)" }}
            >
              Inviting needs an account, so the trip can be shared. You can skip
              this and invite people from the trip later.
            </p>
            <button
              type="button"
              className={`${btnGhost} mt-3`}
              onClick={() => go("settings")}
            >
              Sign in
            </button>
          </>
        ) : !online ? (
          <p
            className="mt-1 text-sm"
            style={{ color: "var(--sj-trips-fg-soft)" }}
          >
            Getting a link needs a signal. You can skip this and invite people
            later.
          </p>
        ) : link ? (
          <>
            <p className="mt-2 rounded-xl bg-[var(--sj-trips-bg)] px-3 py-2 font-mono text-xs break-all">
              {link}
            </p>
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                className={btnGhost}
                onClick={async () => {
                  await navigator.clipboard?.writeText(link).catch(() => {});
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
              >
                <CopyIcon size={16} /> {copied ? "Copied" : "Copy"}
              </button>
              {typeof navigator !== "undefined" && "share" in navigator && (
                <button
                  type="button"
                  className={btnPrimary}
                  onClick={() =>
                    navigator
                      .share({
                        title: "Plan this trip with me on Sojournal",
                        url: link,
                      })
                      .catch(() => {})
                  }
                >
                  <ShareNetworkIcon size={16} /> Send
                </button>
              )}
            </div>
            <p className="mt-2 text-xs text-muted">
              Anyone with this link can join and plan with you. You can turn it
              off in the trip.
            </p>
          </>
        ) : (
          <>
            <p
              className="mt-1 text-sm"
              style={{ color: "var(--sj-trips-fg-soft)" }}
            >
              Get a link to send. Anyone who opens it can join and plan the trip
              with you.
            </p>
            <button
              type="button"
              className={`${btnPrimary} mt-3`}
              onClick={makeLink}
              disabled={busy}
            >
              {busy ? "Making the link…" : "Get invite link"}
            </button>
          </>
        )}
        {err && (
          <p className="mt-2 text-sm" style={{ color: "var(--sj-accent)" }}>
            {err}
          </p>
        )}
      </div>
    </div>
  );
}

/* ---------- Step tabs ---------- */

const STEP_LABELS: Record<Step, string> = {
  where: "Where",
  when: "When",
  cover: "Cover",
  people: "Who's coming",
  categories: "Categories",
  budget: "Budget",
};

/** The steps as tabs across the top, scrolling sideways on narrow phones. The chosen pill slides. */
function StepTabs({ i, onJump }: { i: number; onJump: (to: number) => void }) {
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>('[role="tab"][data-state="active"]')
      ?.scrollIntoView({
        inline: "center",
        block: "nearest",
        behavior: "smooth",
      });
  }, [i]);
  return (
    <Tabs
      value={STEPS[i]}
      onValueChange={(v) => onJump(STEPS.indexOf(v as Step))}
    >
      <div
        ref={listRef}
        className="overflow-x-auto px-5 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <TabsList
          aria-label="Steps"
          className="relative inline-flex min-w-full gap-1 rounded-full border border-white/70 bg-white/70 p-1 shadow-[0_6px_18px_-12px_rgba(23,43,70,0.4)] backdrop-blur-md"
        >
          {STEPS.map((s, n) => (
            <TabsTrigger
              key={s}
              value={s}
              className="relative min-h-12 shrink-0 rounded-full px-3.5 text-sm whitespace-nowrap text-[var(--sj-trips-fg-soft)] data-[state=active]:bg-[var(--sj-olive)] data-[state=active]:font-medium data-[state=active]:text-[var(--sj-olive-fg)]"
            >
              <span className="mr-1 tabular-nums opacity-60">
                {String(n + 1).padStart(2, "0")}
              </span>
              {STEP_LABELS[s]}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
    </Tabs>
  );
}
