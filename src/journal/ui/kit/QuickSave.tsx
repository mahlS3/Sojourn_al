"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import {
  CheckIcon,
  ClipboardTextIcon,
  LinkSimpleIcon,
  PlusIcon,
  XIcon,
} from "@phosphor-icons/react";
import { capturePaste } from "../../capture";
import {
  categoryPatch,
  tripCategories,
  type Category,
} from "../../categories";
import { db, patch } from "../../db";
import { findUrls, linkKind } from "../../links";
import { todayIn } from "../../time";
import { createTrip, guessTimeZone, isBucketList } from "../../trip";
import type { Trip } from "../../types";
import { go } from "../hooks";
import { placeName } from "../PlacesCarousel";
import { CategoryArt } from "./CategoryArt";

const OLIVE = "var(--sj-olive)";
const OLIVE_FG = "var(--sj-olive-fg)";
const SOFT = "var(--sj-trips-fg-soft)";
const raised = "shadow-[0_8px_20px_-14px_rgba(23,43,70,0.55)]";
const LATER = "Saved for later";

export type SavedTo = { trip: Trip; cat: Category | null };

/**
 * The quicker save (Mahlet, 23 Dec, her yes to the mockup): a link box, then trip chips and
 * category chips, then one button that says where it goes ("Save to Thailand · Food"). Picks are
 * olive. Used inline at the top of Trips (chips appear once there's a link), in the Save sheet
 * inside a trip (trip already known), and on the screen that "Share to Sojournal" opens.
 * The save itself is the one the app always used (capturePaste: preview, place pin and all).
 */
export function QuickSave({
  initialText = "",
  fixedTrip,
  compact = false,
  onSaved,
  autoFocus = false,
}: {
  initialText?: string;
  fixedTrip?: string;
  /** Inline on Trips: only the link box until something is pasted. */
  compact?: boolean;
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
  const [newName, setNewName] = useState("");
  const [catId, setCatId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  // Trip is optional (Mahlet, 23 Dec): nothing is picked for them; the trip happening today, if
  // any, goes first in the row. If they save with no trip, they're asked which one, or none.
  const ordered = useMemo(() => {
    const now = trips?.find((t) => {
      if (isBucketList(t)) return false;
      const today = todayIn(t.timeZone);
      return t.startDate <= today && today <= t.endDate;
    });
    return now ? [now, ...(trips ?? []).filter((t) => t !== now)] : (trips ?? []);
  }, [trips]);
  const [asking, setAsking] = useState(false);
  const chosenId = tripId;
  const chosen = trips?.find((t) => t.id === chosenId) ?? null;
  const cats = chosen ? tripCategories(chosen) : tripCategories({});
  const cat = cats.find((c) => c.id === catId) ?? null;
  const urls = findUrls(text);
  const open = !compact || text.trim().length > 0;
  const where =
    chosenId === "new" ? newName.trim() || "a new bucket list" : chosen ? placeName(chosen) : "";

  /** "Save without a trip": items always belong to a list, so these go in one bucket list kept
   * for them, Saved for later, made the first time it's needed. */
  async function laterList(): Promise<Trip> {
    const found = trips?.find((t) => t.title === LATER && isBucketList(t));
    if (found) return found;
    const here = guessTimeZone();
    return createTrip({ title: LATER, startDate: "", endDate: "", timeZone: here, homeTimeZone: here });
  }

  async function pasteFromClipboard() {
    try {
      const t = await navigator.clipboard.readText();
      if (t) setText((prev) => (prev ? `${prev}\n${t}` : t));
    } catch {
      setErr("Paste it into the box instead; this browser didn't let us read the clipboard.");
    }
  }

  async function save(target?: string) {
    if (!text.trim()) return setErr("Paste a link first.");
    const to = target ?? chosenId;
    if (!to) return setAsking(true);
    if (to === "new" && !newName.trim()) return setErr("Name the new bucket list.");
    setBusy(true);
    setErr("");
    try {
      let trip = trips?.find((t) => t.id === to) ?? null;
      if (to === "none") trip = await laterList();
      else if (to === "new") {
        const here = guessTimeZone();
        trip = await createTrip({
          title: newName.trim(),
          startDate: "",
          endDate: "",
          timeZone: here,
          homeTimeZone: here,
        });
      }
      if (!trip) return;
      const items = await capturePaste(trip.id, null, text);
      if (cat) for (const it of items) await patch("items", it.id, categoryPatch(it, cat));
      setText("");
      setCatId(null);
      setNewName("");
      setAsking(false);
      if (!fixedTrip) setTripId("");
      onSaved?.({ trip, cat });
    } catch {
      setErr("That didn't save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const chip = () =>
    `flex min-h-12 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium transition ${raised}`;
  const chipStyle = (on: boolean) =>
    on ? { background: OLIVE, color: OLIVE_FG } : { background: "white" };
  const row =
    "-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

  return (
    <div style={{ color: "var(--sj-trips-fg)" }}>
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
            aria-label="Clear the link"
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
      {urls.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {urls.map((u) => (
            <li
              key={u}
              className="flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium"
              style={{ background: "rgba(60,87,52,0.1)", color: OLIVE }}
            >
              <CheckIcon size={13} weight="bold" />
              {linkKind(u) === "instagram"
                ? "Instagram"
                : linkKind(u) === "tiktok"
                  ? "TikTok"
                  : linkKind(u) === "google_maps"
                    ? "Google Maps"
                    : new URL(u).hostname}
            </li>
          ))}
        </ul>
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
            <div className="mt-4">
              <p className="mb-2 text-sm font-semibold">
                Category <span className="font-normal" style={{ color: SOFT }}>optional</span>
              </p>
              <div role="radiogroup" aria-label="Category" className={row}>
                {cats.map((c) => {
                  const on = catId === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setCatId(on ? null : c.id)}
                      className={chip()}
                      style={chipStyle(on)}
                    >
                      <CategoryArt id={c.id} icon={c.icon} size={18} color={on ? OLIVE_FG : OLIVE} />
                      {c.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {!fixedTrip && !asking && (
              <div className="mt-4">
                <p className="mb-2 text-sm font-semibold">
                  Trip <span className="font-normal" style={{ color: SOFT }}>optional</span>
                </p>
                <div role="radiogroup" aria-label="Trip" className={row}>
                  {ordered.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={chosenId === t.id}
                      onClick={() => setTripId(chosenId === t.id ? "" : t.id)}
                      className={chip()}
                      style={chipStyle(chosenId === t.id)}
                    >
                      {placeName(t)}
                    </button>
                  ))}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={chosenId === "new"}
                    onClick={() => setTripId(chosenId === "new" ? "" : "new")}
                    className={chip()}
                    style={chipStyle(chosenId === "new")}
                  >
                    <PlusIcon size={14} weight="bold" /> New bucket list
                  </button>
                </div>
                {chosenId === "new" && (
                  <input
                    className={`mt-2 min-h-12 w-full rounded-2xl bg-white px-4 text-base outline-none ${raised}`}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Where? Like Lisbon"
                    aria-label="Name of the new bucket list"
                  />
                )}
              </div>
            )}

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
                  onClick={() => save("none")}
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
                {busy
                  ? "Saving…"
                  : `Save${where ? ` to ${where}` : ""}${cat ? ` · ${cat.label}` : ""}`}
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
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
