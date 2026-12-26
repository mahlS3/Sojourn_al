"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import {
  CheckIcon,
  ClipboardTextIcon,
  LinkSimpleIcon,
  PlusIcon,
  XIcon,
} from "@phosphor-icons/react";
import { flagOf, isSomeday, SOMEDAY, somedayList } from "../../bucket-add";
import { capturePaste, fetchPreview } from "../../capture";
import { categoryPatch, saveCategories, type Category } from "../../categories";
import { db, patch } from "../../db";
import { findUrls, linkKind } from "../../links";
import { todayIn } from "../../time";
import { isBucketList } from "../../trip";
import type { LinkPreview, Trip } from "../../types";
import { go } from "../hooks";
import { placeName } from "../PlacesCarousel";
import { NewBucketSheet } from "./NewBucketSheet";

const OLIVE = "var(--sj-olive)";
const OLIVE_FG = "var(--sj-olive-fg)";
const SOFT = "var(--sj-trips-fg-soft)";
const raised = "shadow-[0_8px_20px_-14px_rgba(23,43,70,0.55)]";

export type SavedTo = { trip: Trip; cat: Category | null };

/** The no-trip choice in the trip row: Someday, the list for saves with no place. */
const SOMEDAY_ID = "none";

/**
 * The quicker save (Mahlet, 23 Dec; reordered in the 26 Dec mockup, frames 5 and 6): the pasted
 * link as a card first, then a TRIP row (trips and bucket lists, Someday, and "+ New bucket list",
 * which opens its own drawer with the city and country search), then a CATEGORY row with every
 * category picked for that trip (all of them when it has none), then one button that says where it
 * goes ("Save to China · Landmarks"). Picks are olive. Used inline at the top of Trips (rows
 * appear once there's a link), in the Save drawer, and on the screen "Share to Sojournal" opens.
 * The save itself is the one the app always used (capturePaste: preview, place pin and all).
 */
export function QuickSave({
  initialText = "",
  fixedTrip,
  compact = false,
  inSheet = false,
  onSaved,
  autoFocus = false,
}: {
  initialText?: string;
  fixedTrip?: string;
  /** Inline on Trips: only the link box until something is pasted. */
  compact?: boolean;
  /** Inside a drawer already: the New bucket list drawer stacks on top of it. */
  inSheet?: boolean;
  onSaved?: (s: SavedTo) => void;
  autoFocus?: boolean;
}) {
  const trips = useLiveQuery(
    async () =>
      (await db().trips.toArray())
        .filter((t) => !t.deleted)
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [],
  );
  const [text, setText] = useState(initialText);
  const [tripId, setTripId] = useState<string>(fixedTrip ?? "");
  const [catId, setCatId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [making, setMaking] = useState(false);

  // Trip is optional (Mahlet, 23 Dec): nothing is picked for them; the trip happening today, if
  // any, goes first in the row. Someday has its own chip, so its list isn't repeated.
  const ordered = useMemo(() => {
    const list = (trips ?? []).filter((t) => !isSomeday(t));
    const now = list.find((t) => {
      if (isBucketList(t)) return false;
      const today = todayIn(t.timeZone);
      return t.startDate <= today && today <= t.endDate;
    });
    return now ? [now, ...list.filter((t) => t !== now)] : list;
  }, [trips]);
  const someday = trips?.find(isSomeday) ?? null;
  const [asking, setAsking] = useState(false);
  const chosen =
    tripId === SOMEDAY_ID ? someday : (trips?.find((t) => t.id === tripId) ?? null);
  const cats = saveCategories(chosen);
  const cat = cats.find((c) => c.id === catId) ?? null;
  const urls = findUrls(text);
  const open = !compact || text.trim().length > 0;
  const where = tripId === SOMEDAY_ID ? SOMEDAY : chosen ? placeName(chosen) : "";

  async function pasteFromClipboard() {
    try {
      const t = await navigator.clipboard.readText();
      if (t) setText((prev) => (prev ? `${prev}\n${t}` : t));
    } catch {
      setErr("Paste it into the box instead.");
    }
  }

  async function save(target?: string) {
    if (!text.trim()) return setErr("Paste a link first.");
    const to = target ?? tripId;
    if (!to) return setAsking(true);
    setBusy(true);
    setErr("");
    try {
      // "Save without a trip": items always belong to a list, so these go in Someday, made the
      // first time it's needed.
      const trip =
        to === SOMEDAY_ID ? await somedayList() : (trips?.find((t) => t.id === to) ?? null);
      if (!trip) return;
      const items = await capturePaste(trip.id, null, text);
      if (cat) for (const it of items) await patch("items", it.id, categoryPatch(it, cat));
      setText("");
      setCatId(null);
      setAsking(false);
      if (!fixedTrip) setTripId("");
      onSaved?.({ trip, cat });
    } catch {
      setErr("That didn't save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const chip = "flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium transition";
  const chipTone = (on: boolean) =>
    on
      ? "border-[var(--sj-olive)] bg-[var(--sj-olive)] text-[var(--sj-olive-fg)]"
      : "border-[#E3DED4] bg-white";
  const label = "mt-4 mb-1.5 text-[11px] font-semibold tracking-[0.1em] uppercase";

  return (
    <div style={{ color: "var(--sj-trips-fg)" }}>
      {urls.length > 0 ? (
        <LinkCard url={urls[0]} more={urls.length - 1} onClear={() => setText("")} />
      ) : (
        <div className={`flex items-center gap-2 rounded-2xl bg-white p-2 pl-4 ${raised}`}>
          <LinkSimpleIcon size={18} className="shrink-0" style={{ color: OLIVE }} />
          <label htmlFor={compact ? "quick-save-link" : "save-link"} className="sr-only">
            Link to save
          </label>
          <input
            id={compact ? "quick-save-link" : "save-link"}
            className="min-h-11 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-[var(--sj-trips-fg-soft)]"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={compact ? "Paste a link to save" : "Paste from Instagram, TikTok, Maps…"}
            inputMode="url"
            autoComplete="off"
            autoFocus={autoFocus}
          />
          {text ? (
            <button
              type="button"
              onClick={() => setText("")}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full"
              style={{ color: SOFT }}
              aria-label="Clear"
            >
              <XIcon size={16} weight="bold" />
            </button>
          ) : (
            <button
              type="button"
              className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold"
              style={{ background: OLIVE, color: OLIVE_FG }}
              onClick={pasteFromClipboard}
            >
              <ClipboardTextIcon size={16} /> Paste
            </button>
          )}
        </div>
      )}

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="chips"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            {!fixedTrip && !asking && (
              <>
                <p className={label} style={{ color: SOFT }} id="qs-trip">
                  Trip
                </p>
                <div role="radiogroup" aria-labelledby="qs-trip" className="flex flex-wrap gap-1.5">
                  {ordered.map((t) => {
                    const on = tripId === t.id;
                    const flag = flagOf(t.destination?.countryCode);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setTripId(on ? "" : t.id)}
                        className={`${chip} ${chipTone(on)}`}
                      >
                        {flag && <span aria-hidden>{flag}</span>}
                        {placeName(t)}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={tripId === SOMEDAY_ID}
                    onClick={() => setTripId(tripId === SOMEDAY_ID ? "" : SOMEDAY_ID)}
                    className={`${chip} ${chipTone(tripId === SOMEDAY_ID)}`}
                  >
                    {SOMEDAY}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMaking(true)}
                    className={`${chip} border-dashed border-[var(--sj-olive)] bg-transparent font-semibold`}
                    style={{ color: OLIVE }}
                  >
                    <PlusIcon size={14} weight="bold" /> New bucket list
                  </button>
                </div>
              </>
            )}

            <p className={label} style={{ color: SOFT }} id="qs-cat">
              Category
            </p>
            <div role="radiogroup" aria-labelledby="qs-cat" className="flex flex-wrap gap-1.5">
              {cats.map((c) => {
                const on = catId === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => setCatId(on ? null : c.id)}
                    className={`${chip} px-3 ${chipTone(on)}`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>

            {err && (
              <p role="alert" className="mt-3 text-sm" style={{ color: "#8A3B3B" }}>
                {err}
              </p>
            )}

            {asking ? (
              // Saved with no trip picked: ask which one, or keep it without a trip.
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`mt-5 rounded-2xl bg-white p-4 ${raised}`}
              >
                <p className="font-serif text-[1.3rem] leading-tight">Which trip should it go in?</p>
                <div className="-mx-4 mt-3 flex flex-wrap gap-2 px-4">
                  {ordered.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      disabled={busy}
                      onClick={() => save(t.id)}
                      className="flex min-h-12 items-center rounded-full px-4 text-sm font-medium"
                      style={{ background: "rgba(60,87,52,0.1)", color: OLIVE }}
                    >
                      {placeName(t)}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => save(SOMEDAY_ID)}
                  className="mt-4 flex min-h-12 w-full items-center justify-center rounded-full px-5 text-[15px] font-semibold"
                  style={{ background: OLIVE, color: OLIVE_FG }}
                >
                  {busy ? "Saving…" : "Save without a trip"}
                </button>
                <button
                  type="button"
                  onClick={() => setAsking(false)}
                  className="mt-1 flex min-h-12 w-full items-center justify-center text-sm font-medium"
                  style={{ color: SOFT }}
                >
                  Back
                </button>
              </motion.div>
            ) : (
              <button
                type="button"
                onClick={() => save()}
                disabled={busy || !text.trim()}
                className="mt-5 flex min-h-12 w-full items-center justify-center rounded-full px-5 text-[15px] font-semibold transition active:scale-[0.98] disabled:opacity-50"
                style={{ background: OLIVE, color: OLIVE_FG }}
              >
                {busy ? "Saving…" : saveLabel(where, cat)}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <NewBucketSheet
        open={making}
        nested={inSheet}
        onClose={() => setMaking(false)}
        onMade={(t) => {
          setMaking(false);
          setTripId(t.id);
          setCatId(null);
        }}
      />
    </div>
  );
}

/** The one button's words: "Save to China · Landmarks", "Save to Someday", or just "Save". */
export function saveLabel(where: string, cat: Pick<Category, "label"> | null) {
  return `Save${where ? ` to ${where}` : ""}${cat ? ` · ${cat.label}` : ""}`;
}

/** The pasted link as a card (frame 5): the post's picture, its title and where it's from. */
function LinkCard({ url, more, onClear }: { url: string; more: number; onClear: () => void }) {
  const [preview, setPreview] = useState<{ url: string; p: LinkPreview | null } | null>(null);
  useEffect(() => {
    let live = true;
    void fetchPreview(url).then((p) => live && setPreview({ url, p: p && !p.failed ? p : null }));
    return () => {
      live = false;
    };
  }, [url]);
  const p = preview?.url === url ? preview.p : null;
  const kind = linkKind(url);
  const site =
    kind === "instagram"
      ? "Instagram"
      : kind === "tiktok"
        ? "TikTok"
        : kind === "google_maps"
          ? "Google Maps"
          : (p?.siteName ?? null);
  let host = url;
  try {
    host = new URL(url).hostname.replace(/^www\./, "");
  } catch {
    // Not a full address: show it as typed.
  }
  const title = p?.title?.trim() || site || host;
  return (
    <div className="flex items-center gap-2.5 rounded-2xl border border-[#E3DED4] bg-white p-2">
      {p?.image ? (
        // eslint-disable-next-line @next/next/no-img-element -- the post's picture, any host
        <img src={p.image} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
      ) : (
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[#EEF0E6]">
          <LinkSimpleIcon size={20} style={{ color: OLIVE }} aria-hidden />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-semibold">
          {title}
          {site && title !== site ? ` · ${site}` : ""}
        </p>
        <p className="truncate text-[12px]" style={{ color: SOFT }}>
          {host}
          {more > 0 ? ` · and ${more} more` : ""}
        </p>
      </div>
      <button
        type="button"
        onClick={onClear}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full"
        style={{ color: SOFT }}
        aria-label="Remove the link"
      >
        <XIcon size={16} weight="bold" />
      </button>
    </div>
  );
}

/** What shows once a save has gone in: where it went, and a way to open it. */
export function SavedNote({ saved, onAgain }: { saved: SavedTo; onAgain?: () => void }) {
  const to = saved.cat
    ? `t/${saved.trip.id}/cat/${encodeURIComponent(saved.cat.id)}`
    : `t/${saved.trip.id}/plan`;
  return (
    <div className={`flex items-center gap-3 rounded-2xl bg-white p-3 ${raised}`} role="status">
      <span
        className="grid h-10 w-10 shrink-0 place-items-center rounded-full"
        style={{ background: OLIVE, color: OLIVE_FG }}
      >
        <CheckIcon size={18} weight="bold" />
      </span>
      <p className="min-w-0 flex-1 text-[15px]">
        Saved to <strong>{placeName(saved.trip)}</strong>
        {saved.cat ? (
          <>
            {" "}
            in <strong>{saved.cat.label}</strong>
          </>
        ) : (
          ", unsorted"
        )}
      </p>
      <button
        onClick={() => go(to)}
        className="min-h-11 shrink-0 rounded-full px-3 text-sm font-semibold"
        style={{ color: OLIVE }}
      >
        Open
      </button>
      {onAgain && (
        <button
          onClick={onAgain}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full"
          style={{ color: SOFT }}
          aria-label="Close"
        >
          <XIcon size={16} weight="bold" />
        </button>
      )}
    </div>
  );
}
