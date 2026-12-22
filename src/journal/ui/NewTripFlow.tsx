"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { AnimatePresence, motion } from "motion/react";
import { useRef, useState } from "react";
import { DayPicker, type DateRange } from "react-day-picker";
import { format, parseISO } from "date-fns";
import { CameraIcon, CaretLeftIcon, CaretRightIcon, CheckIcon, UserIcon, UsersThreeIcon, XIcon } from "@phosphor-icons/react";
import { rememberUsualCategories, usualCategories } from "../categories";
import { countryByCode, countryForZone } from "../countries";
import { db, patch } from "../db";
import { importPhotos } from "../media";
import { PHOTOS, src as photoSrc, templatePhotoFile } from "../photos";
import { addDays, todayIn } from "../time";
import { createTrail, startTrip } from "../trails";
import { guessTimeZone } from "../trip";
import { btnGhost, btnPrimary, input } from "./bits";
import { go } from "./hooks";
import { CategoryPicker } from "./Panels";
import { CountrySelect, CurrencySelect, ZoneSelect } from "./Pickers";
import { SegmentedTabs } from "./kit";

/**
 * New trip, one step per screen (agreed 22 Dec): where, when, cover photo, companions, categories,
 * budget. Styled after Mahlet's light reference (her second picture, 22 Dec): linen page, small
 * olive kicker, serif headline, a short line under it, white rounded cards numbered #01, #02...
 * Built from the parts we have: Pickers, SegmentedTabs, CategoryPicker; react-day-picker for the
 * calendar; Motion for the slide between steps.
 */
const STEPS = ["where", "when", "cover", "people", "categories", "budget"] as const;
type Step = (typeof STEPS)[number];

const field = `${input} border-white bg-white shadow-[0_6px_18px_-14px_rgba(23,43,70,0.5)]`;
const fieldLabel = "mb-1.5 block text-sm font-medium";
const ymd = (d: Date) => format(d, "yyyy-MM-dd");

export default function NewTripFlow({ onClose, startDated = true, trailId }: { onClose: () => void; startDated?: boolean; trailId?: string | null }) {
  const here = guessTimeZone();
  const today = todayIn(here);
  const [i, setI] = useState(0);
  const [dir, setDir] = useState(1);
  const [country, setCountry] = useState<string | null>(null);
  const [place, setPlace] = useState("");
  const [dated, setDated] = useState(startDated);
  const [range, setRange] = useState<DateRange | undefined>({ from: parseISO(today), to: parseISO(addDays(today, 6)) });
  const [cover, setCover] = useState<number | "own" | null>(null);
  const [ownFile, setOwnFile] = useState<File | null>(null);
  const [withOthers, setWithOthers] = useState<boolean | null>(null);
  const [cats, setCats] = useState<string[]>(() => usualCategories());
  const [budget, setBudget] = useState("");
  const [tz, setTz] = useState(here);
  const [home, setHome] = useState(here);
  const [currency, setCurrency] = useState(countryForZone(here)?.currency ?? "USD");
  const [trail, setTrail] = useState<string>(trailId ?? "");
  const [trailName, setTrailName] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const trails = useLiveQuery(async () => (await db().routes.toArray()).filter((r) => !r.deleted), []);
  const c = countryByCode(country);
  const step: Step = STEPS[i];
  const last = i === STEPS.length - 1;

  function pickCountry(code: string | null) {
    setCountry(code);
    const next = countryByCode(code);
    if (next) {
      setTz(next.zone);
      if (next.currency) setCurrency(next.currency);
    }
  }

  function check(): string {
    if (step === "where" && !country && !place.trim()) return "Pick a country, or name the place.";
    if (step === "where" && trail === "new" && !trailName.trim()) return "Give the new trail a name.";
    if (step === "when" && dated && (!range?.from || !range?.to)) return "Tap the first day, then the last day.";
    if (step === "categories" && !cats.length) return "Pick at least one.";
    return "";
  }

  function move(by: number) {
    const problem = by > 0 ? check() : "";
    setErr(problem);
    if (problem) return;
    if (by > 0 && last) return void finish();
    if (i + by < 0) return onClose();
    setDir(by);
    setI(i + by);
  }

  async function finish() {
    setBusy(true);
    try {
      const toTrail = trail === "new" ? (await createTrail(trailName)).id : trail || null;
      const t = await startTrip({
        countryCode: country,
        place,
        startDate: dated && range?.from ? ymd(range.from) : "",
        endDate: dated && range?.to ? ymd(range.to) : "",
        timeZone: tz,
        homeTimeZone: home,
        currency,
        trailId: toTrail,
      });
      const amount = Number(budget.replace(/[^\d.]/g, ""));
      await patch("trips", t.id, { categories: cats, ...(amount > 0 ? { budget: amount } : {}) });
      rememberUsualCategories(cats);
      const file = cover === "own" ? ownFile : cover !== null ? await templatePhotoFile(cover, t.title) : null;
      if (file) {
        const sum = await importPhotos(t, [file]).catch(() => null);
        if (sum?.mediaIds[0]) await patch("trips", t.id, { coverMediaId: sum.mediaIds[0] });
      }
      onClose();
      go(withOthers ? `t/${t.id}/info` : `t/${t.id}`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  const head: Record<Step, [string, string, string]> = {
    where: ["Where to", "Where are you going?", "A country, a city, or both. You can change it later."],
    when: ["When", dated ? "Pick your dates" : "Someday works", dated ? "Tap the first day, then the last day." : "Save places and ideas now, and add dates when the trip is real."],
    cover: ["Cover photo", "Choose a cover", "It sits at the top of the trip. Pick one of ours or use your own."],
    people: ["Companions", "Who's coming?", "Travelling with others? You'll get a link to send them once the trip is made."],
    categories: ["What you'll save", "Pick your categories", "Your usual picks are ticked. Add or take away any."],
    budget: ["Budget", "Set a budget", "Optional. A rough total helps you see what's left as you go."],
  };
  const [kicker, title, lede] = head[step];

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: "var(--sj-trips-bg)", color: "var(--sj-trips-fg)" }} role="dialog" aria-modal="true" aria-label="New trip">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col overflow-hidden">
        <header className="flex items-center justify-between px-5 pt-[max(1rem,env(safe-area-inset-top))]">
          <button onClick={onClose} className="grid h-12 w-12 place-items-center rounded-full hover:bg-ink/5" aria-label="Close">
            <XIcon size={22} weight="light" />
          </button>
          <span className="font-serif text-lg tabular-nums" style={{ color: "var(--sj-trips-fg-soft)" }}>
            {String(i + 1).padStart(2, "0")} / {String(STEPS.length).padStart(2, "0")}
          </span>
        </header>
        <div className="mx-5 mt-2 h-1 overflow-hidden rounded-full bg-ink/10" aria-hidden>
          <motion.div className="h-full rounded-full" style={{ background: "var(--sj-olive)" }} animate={{ width: `${((i + 1) / STEPS.length) * 100}%` }} transition={{ type: "spring", stiffness: 260, damping: 32 }} />
        </div>

        <div className="relative flex-1 overflow-y-auto">
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.section
              key={step}
              custom={dir}
              variants={{ in: (d: number) => ({ x: d * 48, opacity: 0 }), show: { x: 0, opacity: 1 }, out: (d: number) => ({ x: d * -48, opacity: 0 }) }}
              initial="in"
              animate="show"
              exit="out"
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
              className="px-5 pt-7 pb-40"
            >
              <p className="text-sm font-medium" style={{ color: "var(--sj-olive)" }}>
                {kicker}
              </p>
              <h1 className="mt-1 font-serif text-[2rem] leading-tight">{title}</h1>
              <p className="mt-2 text-[15px]" style={{ color: "var(--sj-trips-fg-soft)" }}>
                {lede}
              </p>
              <div className="mt-6 space-y-5">
                {step === "where" && (
                  <>
                    <div>
                      <label className={fieldLabel} htmlFor="nt-country">
                        Country
                      </label>
                      <CountrySelect id="nt-country" value={country} onChange={pickCountry} />
                    </div>
                    <div>
                      <label className={fieldLabel} htmlFor="nt-place">
                        City or place <span className="font-normal text-muted">(optional)</span>
                      </label>
                      <input id="nt-place" className={field} value={place} onChange={(e) => setPlace(e.target.value)} placeholder={c?.capital ?? "Lisbon"} />
                    </div>
                    {!!trails?.length && (
                      <div>
                        <label className={fieldLabel} htmlFor="nt-trail">
                          Part of a trail? <span className="font-normal text-muted">(optional)</span>
                        </label>
                        <select id="nt-trail" className={field} value={trail} onChange={(e) => setTrail(e.target.value)}>
                          <option value="">No</option>
                          {trails.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.title}
                            </option>
                          ))}
                          <option value="new">Start a new trail…</option>
                        </select>
                        {trail === "new" && <input className={`${field} mt-2`} value={trailName} onChange={(e) => setTrailName(e.target.value)} placeholder="Trail name, like Iberia someday" aria-label="New trail name" />}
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
                          defaultMonth={range?.from}
                          components={{ Chevron: ({ orientation }) => (orientation === "left" ? <CaretLeftIcon size={18} /> : <CaretRightIcon size={18} />) }}
                          classNames={{
                            root: "w-full",
                            months: "relative",
                            month_caption: "flex h-11 items-center justify-center font-serif text-lg",
                            nav: "absolute inset-x-0 top-0 flex h-11 items-center justify-between",
                            button_previous: "grid h-11 w-11 place-items-center rounded-full hover:bg-ink/5",
                            button_next: "grid h-11 w-11 place-items-center rounded-full hover:bg-ink/5",
                            month_grid: "w-full border-separate border-spacing-1",
                            weekdays: "",
                            weekday: "pb-1 text-xs font-normal text-muted",
                            day: "p-0 text-center",
                            day_button: "aspect-square w-full rounded-xl text-sm tabular-nums transition hover:bg-ink/5",
                            today: "font-semibold",
                            outside: "opacity-30",
                            disabled: "opacity-30",
                            range_middle: "[&>button]:rounded-xl [&>button]:bg-[color-mix(in_srgb,var(--sj-olive)_16%,transparent)]",
                            range_start: "[&>button]:bg-[var(--sj-olive)] [&>button]:text-[var(--sj-olive-fg)]",
                            range_end: "[&>button]:bg-[var(--sj-olive)] [&>button]:text-[var(--sj-olive-fg)]",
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
                        <NumberedCard n={n + 1} on={cover === n} onClick={() => setCover(cover === n ? null : n)} label={p.alt}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={photoSrc(p.id)} alt="" loading="lazy" onError={(e) => (e.currentTarget.style.display = "none")} className="absolute inset-0 h-full w-full object-cover" />
                        </NumberedCard>
                      </li>
                    ))}
                    <li>
                      <NumberedCard n={PHOTOS.length + 1} on={cover === "own"} onClick={() => fileRef.current?.click()} label="Use my own photo">
                        {ownFile ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={URL.createObjectURL(ownFile)} alt="" className="absolute inset-0 h-full w-full object-cover" />
                        ) : (
                          <span className="absolute inset-0 grid place-items-center text-center text-sm" style={{ color: "var(--sj-olive)" }}>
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
                  <ul className="grid grid-cols-2 gap-3">
                    {(
                      [
                        [false, "Just me", "A trip of your own.", UserIcon],
                        [true, "With others", "Invite them with a link right after.", UsersThreeIcon],
                      ] as const
                    ).map(([v, name, note, Ico], n) => (
                      <li key={name}>
                        <NumberedCard n={n + 1} on={withOthers === v} onClick={() => setWithOthers(v)} label={name} tall={false}>
                          <span className="absolute inset-0 flex flex-col justify-end p-4 text-left">
                            <Ico size={30} weight="light" style={{ color: "var(--sj-olive)" }} />
                            <span className="mt-3 font-medium">{name}</span>
                            <span className="text-sm" style={{ color: "var(--sj-trips-fg-soft)" }}>
                              {note}
                            </span>
                          </span>
                        </NumberedCard>
                      </li>
                    ))}
                  </ul>
                )}

                {step === "categories" && <CategoryPicker value={cats} onChange={setCats} />}

                {step === "budget" && (
                  <>
                    <div className="space-y-5">
                      <div>
                        <label className={fieldLabel} htmlFor="nt-budget">
                          Total budget <span className="font-normal text-muted">(optional)</span>
                        </label>
                        <input id="nt-budget" inputMode="decimal" className={field} value={budget} onChange={(e) => setBudget(e.target.value)} placeholder="1500" />
                      </div>
                      <div>
                        <label className={fieldLabel} htmlFor="nt-cur">
                          Currency
                        </label>
                        <CurrencySelect id="nt-cur" value={currency} onChange={setCurrency} />
                      </div>
                    </div>
                    <details className="rounded-2xl bg-white/70 p-4">
                      <summary className="cursor-pointer text-sm font-medium">Time zones</summary>
                      <div className="mt-4 space-y-4">
                        <div>
                          <label className={fieldLabel} htmlFor="nt-tz">
                            There
                          </label>
                          <ZoneSelect id="nt-tz" value={tz} onChange={setTz} country={country} />
                        </div>
                        <div>
                          <label className={fieldLabel} htmlFor="nt-home">
                            At home
                          </label>
                          <ZoneSelect id="nt-home" value={home} onChange={setHome} country={countryForZone(here)?.code} />
                        </div>
                      </div>
                    </details>
                  </>
                )}
              </div>
            </motion.section>
          </AnimatePresence>
        </div>

        <footer className="fixed inset-x-0 bottom-0 mx-auto w-full max-w-md px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]" style={{ background: "linear-gradient(to top, var(--sj-trips-bg) 70%, transparent)" }}>
          {err && (
            <p role="alert" className="mb-2 text-sm" style={{ color: "var(--sj-accent)" }}>
              {err}
            </p>
          )}
          <div className="flex gap-3">
            <button type="button" className={`${btnGhost} min-w-24`} onClick={() => move(-1)} disabled={busy}>
              {i === 0 ? "Cancel" : "Back"}
            </button>
            <button type="button" className={`${btnPrimary} flex-1`} onClick={() => move(1)} disabled={busy}>
              {busy ? "Starting…" : last ? (dated ? "Start the trip" : "Start the bucket list") : (step === "cover" && cover === null) || (step === "people" && withOthers === null) ? "Skip" : "Next"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}

/** A white card numbered like the reference (#01), with a mauve check when chosen. */
function NumberedCard({ n, on, onClick, label, tall = true, children }: { n: number; on: boolean; onClick: () => void; label: string; tall?: boolean; children: React.ReactNode }) {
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
      <span className="pointer-events-none absolute top-2 right-3 font-serif text-lg text-white mix-blend-difference" aria-hidden>
        #{String(n).padStart(2, "0")}
      </span>
      {on && (
        <span className="absolute top-2 left-2 grid h-7 w-7 place-items-center rounded-full bg-[var(--sj-accent)] text-[var(--sj-accent-fg)]" aria-hidden>
          <CheckIcon size={14} weight="bold" />
        </span>
      )}
    </motion.button>
  );
}
