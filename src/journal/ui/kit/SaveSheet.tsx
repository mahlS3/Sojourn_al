"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useMemo, useState } from "react";
import {
  BookmarkSimpleIcon,
  CheckIcon,
  ClipboardTextIcon,
  LinkSimpleIcon,
  PlusIcon,
} from "@phosphor-icons/react";
import { motion } from "motion/react";
import { capturePaste } from "../../capture";
import { categoryPatch, tripCategories, type Category } from "../../categories";
import { db, patch } from "../../db";
import { findUrls, linkKind } from "../../links";
import { todayIn } from "../../time";
import { createTrip, guessTimeZone, isBucketList } from "../../trip";
import type { Trip } from "../../types";
import { btnGhost, btnPrimary, input } from "../bits";
import { go } from "../hooks";
import { placeName } from "../PlacesCarousel";
import { BottomSheet } from "./BottomSheet";
import { CategoryArt } from "./CategoryArt";

/** Save form colours (Mahlet, 23 Dec: no mauve, no green): charcoal text, mauve buttons and picks, line drawings in dark olive for categories. */
const INK = "#1C1C1A";
/** Buttons and the summary bar (Mahlet, 23 Dec: "Not black. Mauve"). */
const MAUVE = "#8A6274";

/**
 * The one Save button's sheet (Mahlet, 23 Dec): paste a link, pick the trip, and optionally a
 * category. With no category it saves uncategorised. The save itself is the same one the old
 * "Add to a trip" screen used (capturePaste: preview, place pin and all), with a new look.
 */
export function SaveSheet({
  open,
  onClose,
  tripId: fixedTrip,
}: {
  open: boolean;
  onClose: () => void;
  tripId?: string;
}) {
  const trips = useLiveQuery(
    async () =>
      (await db().trips.toArray())
        .filter((t) => !t.deleted)
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [],
  );
  const [text, setText] = useState("");
  const [tripId, setTripId] = useState<string>(fixedTrip ?? "");
  const [newName, setNewName] = useState("");
  const [catId, setCatId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<{ trip: Trip; cat: Category | null } | null>(
    null,
  );

  // Default trip: the one happening today, else the most recently touched.
  const current = useMemo(
    () =>
      trips?.find((t) => {
        if (isBucketList(t)) return false;
        const today = todayIn(t.timeZone);
        return t.startDate <= today && today <= t.endDate;
      }) ?? trips?.[0],
    [trips],
  );
  const chosenId =
    tripId || current?.id || (trips && !trips.length ? "new" : "");
  const chosen = trips?.find((t) => t.id === chosenId) ?? null;
  const cats = chosen ? tripCategories(chosen) : tripCategories({});
  const cat = cats.find((c) => c.id === catId) ?? null;
  const urls = findUrls(text);

  function reset() {
    setText("");
    setTripId(fixedTrip ?? "");
    setNewName("");
    setCatId(null);
    setErr("");
    setDone(null);
    setBusy(false);
  }
  const close = () => {
    reset();
    onClose();
  };

  async function pasteFromClipboard() {
    try {
      const t = await navigator.clipboard.readText();
      if (t) setText((prev) => (prev ? `${prev}\n${t}` : t));
    } catch {
      setErr(
        "Paste it into the box instead; this browser didn't let us read the clipboard.",
      );
    }
  }

  async function save() {
    if (!text.trim()) return setErr("Paste a link first.");
    if (chosenId === "new" && !newName.trim())
      return setErr("Name the new bucket list.");
    setBusy(true);
    setErr("");
    try {
      let trip = chosen;
      if (chosenId === "new") {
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
      if (cat)
        for (const it of items)
          await patch("items", it.id, categoryPatch(it, cat));
      setDone({ trip, cat });
    } catch {
      setErr("That didn't save. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const card =
    "rounded-2xl bg-white p-4 shadow-[0_8px_20px_-14px_rgba(23,43,70,0.55)]";
  const step = (n: number, label: string, extra?: string) => (
    <p className="mb-2.5 flex items-baseline gap-2 text-sm font-semibold">
      <span className="font-serif text-base" style={{ color: INK }}>
        #{String(n).padStart(2, "0")}
      </span>
      {label}
      {extra && (
        <span className="font-normal" style={{ color: "var(--sj-trips-fg-soft)" }}>
          {extra}
        </span>
      )}
    </p>
  );
  const pill = (on: boolean) =>
    `flex min-h-12 shrink-0 items-center gap-2 rounded-full border-2 px-4 text-sm font-medium transition ${
      on
        ? "border-[#8A6274] bg-[#8A6274] text-[#FFF9F3]"
        : "border-white bg-white shadow-[0_6px_16px_-12px_rgba(23,43,70,0.5)]"
    }`;
  const where =
    chosenId === "new"
      ? newName.trim() || "a new bucket list"
      : chosen
        ? placeName(chosen)
        : "…";

  return (
    <BottomSheet
      open={open}
      onOpenChange={(o) => !o && close()}
      linen
      kicker={done ? "All set" : "Save"}
      title={done ? "Saved" : "Save a link"}
    >
      {done ? (
        <div className="space-y-5">
          <div className={`${card} flex items-center gap-3`}>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#8A6274] text-[#FFF9F3]">
              <CheckIcon size={20} weight="bold" />
            </span>
            <p className="text-[15px]">
              Saved to <strong>{placeName(done.trip)}</strong>
              {done.cat ? (
                <>
                  {" "}
                  in <strong>{done.cat.label}</strong>
                </>
              ) : (
                ", uncategorised"
              )}
            </p>
          </div>
          <div className="flex gap-3">
            <button className={`${btnGhost} min-w-28`} onClick={reset}>
              Save another
            </button>
            <button
              className={`${btnPrimary} flex-1 !bg-[#8A6274] !text-[#FFF9F3]`}
              onClick={() => {
                const to = done.cat
                  ? `t/${done.trip.id}/cat/${encodeURIComponent(done.cat.id)}`
                  : `t/${done.trip.id}/plan`;
                close();
                go(to);
              }}
            >
              Open {done.cat ? done.cat.label : "saved list"}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div>
            {step(1, "Link")}
            <div className={`${card} flex items-center gap-2 p-2 pl-4`}>
              <LinkSimpleIcon size={18} className="shrink-0" style={{ color: INK }} />
              <label htmlFor="save-link" className="sr-only">
                Link
              </label>
              <input
                id="save-link"
                className="min-h-12 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-[var(--sj-trips-fg-soft)]"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste from Instagram, TikTok, Maps…"
                inputMode="url"
                autoComplete="off"
              />
              <button
                type="button"
                className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold"
                style={{ background: MAUVE, color: "#FFF9F3" }}
                onClick={pasteFromClipboard}
                aria-label="Paste from clipboard"
              >
                <ClipboardTextIcon size={16} /> Paste
              </button>
            </div>
            {urls.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {urls.map((u) => (
                  <li
                    key={u}
                    className="flex items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium"
                    style={{ background: "rgba(28,28,26,0.07)", color: INK }}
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
          </div>

          {!fixedTrip && (
            <div>
              {step(2, "Trip")}
              <div
                role="radiogroup"
                aria-label="Trip"
                className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {trips?.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={chosenId === t.id}
                    onClick={() => setTripId(t.id)}
                    className={pill(chosenId === t.id)}
                  >
                    {placeName(t)}
                    <span className="text-xs opacity-75">
                      {isBucketList(t) ? "Bucket list" : "Trip"}
                    </span>
                  </button>
                ))}
                <button
                  type="button"
                  role="radio"
                  aria-checked={chosenId === "new"}
                  onClick={() => setTripId("new")}
                  className={pill(chosenId === "new")}
                >
                  <PlusIcon size={14} weight="bold" /> New bucket list
                </button>
              </div>
              {chosenId === "new" && (
                <input
                  className={`${input} mt-2 border-white bg-white shadow-[0_6px_18px_-14px_rgba(23,43,70,0.5)]`}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Where? Like Lisbon"
                  aria-label="Name of the new bucket list"
                />
              )}
            </div>
          )}

          <div>
            {step(fixedTrip ? 2 : 3, "Category", "optional")}
            <div
              role="radiogroup"
              aria-label="Category"
              className="-mx-5 flex gap-2.5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <CatTile on={!catId} label="None" onClick={() => setCatId(null)} />
              {cats.map((c) => (
                <CatTile
                  key={c.id}
                  on={catId === c.id}
                  label={c.label}
                  id={c.id}
                  icon={c.icon}
                  onClick={() => setCatId(c.id)}
                />
              ))}
            </div>
          </div>

          {/* What will happen, in plain words, so the chosen category is always in view. */}
          <div
            className="flex items-center gap-3 rounded-2xl px-4 py-3.5 text-[15px]"
            style={{ background: MAUVE, color: "#FFF9F3" }}
            aria-live="polite"
          >
            <BookmarkSimpleIcon size={20} weight="fill" className="shrink-0" />
            <p>
              Saving to <strong>{where}</strong>
              {cat ? (
                <>
                  {" "}
                  in <strong>{cat.label}</strong>
                </>
              ) : (
                ", uncategorised"
              )}
            </p>
          </div>
          {err && (
            <p role="alert" className="text-sm" style={{ color: "#8A6274" }}>
              {err}
            </p>
          )}
          <button
            className={`${btnPrimary} min-h-12 w-full !bg-[#8A6274] text-[15px] !text-[#FFF9F3]`}
            onClick={save}
            disabled={busy || !text.trim()}
          >
            {busy ? "Saving…" : "Save"}
          </button>
        </div>
      )}
    </BottomSheet>
  );
}

/** A small card for a category with its line drawing; the picked one gets a light mauve fill, a mauve edge and a check. */
function CatTile({
  on,
  label,
  id,
  icon,
  onClick,
}: {
  on: boolean;
  label: string;
  id?: string;
  icon?: string;
  onClick: () => void;
}) {
  return (
    <motion.button
      type="button"
      role="radio"
      aria-checked={on}
      onClick={onClick}
      whileTap={{ scale: 0.96 }}
      className={`relative flex h-24 w-24 shrink-0 flex-col items-center justify-center gap-1.5 rounded-2xl border-2 shadow-[0_8px_18px_-12px_rgba(23,43,70,0.55)] ${on ? "border-[#8A6274] bg-[#F3EAEE]" : "border-white bg-white"}`}
    >
      {id && icon ? (
        <CategoryArt id={id} icon={icon} size={34} color="var(--sj-olive)" />
      ) : (
        <span className="h-[34px]" aria-hidden />
      )}
      <span className="max-w-full truncate px-2 text-[13px] font-semibold">
        {label}
      </span>
      {on && (
        <span className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-[#8A6274] text-[#FFF9F3]">
          <CheckIcon size={13} weight="bold" />
        </span>
      )}
    </motion.button>
  );
}
