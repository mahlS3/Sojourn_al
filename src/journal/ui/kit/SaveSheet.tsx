"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useMemo, useState } from "react";
import {
  CheckIcon,
  ClipboardTextIcon,
  LinkSimpleIcon,
  PlusIcon,
} from "@phosphor-icons/react";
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
import { CategoryIcon } from "./CategoryIcon";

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

  const chip = (on: boolean) =>
    `flex min-h-12 shrink-0 items-center gap-2 rounded-full border px-4 text-sm transition ${
      on
        ? "border-transparent bg-[var(--sj-accent)] text-[var(--sj-accent-fg)]"
        : "border-ink/15 bg-white"
    }`;

  return (
    <BottomSheet
      open={open}
      onOpenChange={(o) => !o && close()}
      title={done ? "Saved" : "Save a link"}
    >
      {done ? (
        <div className="space-y-4">
          <p className="flex items-center gap-2 text-[15px]">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--sj-accent)] text-[var(--sj-accent-fg)]">
              <CheckIcon size={16} weight="bold" />
            </span>
            Saved to {placeName(done.trip)}
            {done.cat ? ` · ${done.cat.label}` : " · uncategorised"}
          </p>
          <div className="flex gap-3">
            <button className={btnGhost} onClick={reset}>
              Save another
            </button>
            <button
              className={`${btnPrimary} flex-1`}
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
        <div className="space-y-5">
          <div>
            <label
              htmlFor="save-link"
              className="mb-1.5 block text-sm font-medium"
            >
              Link
            </label>
            <div className="flex gap-2">
              <input
                id="save-link"
                className={input}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste from Instagram, TikTok, Maps or anywhere"
                inputMode="url"
                autoComplete="off"
              />
              <button
                type="button"
                className={`${btnGhost} shrink-0 px-4`}
                onClick={pasteFromClipboard}
                aria-label="Paste from clipboard"
              >
                <ClipboardTextIcon size={18} />
              </button>
            </div>
            {urls.length > 0 && (
              <ul className="mt-2 space-y-1">
                {urls.map((u) => (
                  <li
                    key={u}
                    className="flex items-center gap-2 truncate text-sm text-muted"
                  >
                    <LinkSimpleIcon size={14} className="shrink-0" />
                    <span className="truncate">
                      {linkKind(u) === "instagram"
                        ? "Instagram"
                        : linkKind(u) === "tiktok"
                          ? "TikTok"
                          : linkKind(u) === "google_maps"
                            ? "Google Maps"
                            : new URL(u).hostname}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {!fixedTrip && (
            <div>
              <p className="mb-1.5 text-sm font-medium">Trip</p>
              <div
                role="radiogroup"
                aria-label="Trip"
                className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {trips?.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="radio"
                    aria-checked={chosenId === t.id}
                    onClick={() => setTripId(t.id)}
                    className={chip(chosenId === t.id)}
                  >
                    {placeName(t)}
                    <span className="text-xs opacity-70">
                      {isBucketList(t) ? "Bucket list" : "Trip"}
                    </span>
                  </button>
                ))}
                <button
                  type="button"
                  role="radio"
                  aria-checked={chosenId === "new"}
                  onClick={() => setTripId("new")}
                  className={chip(chosenId === "new")}
                >
                  <PlusIcon size={14} /> New bucket list
                </button>
              </div>
              {chosenId === "new" && (
                <input
                  className={`${input} mt-2`}
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Where? Like Lisbon"
                  aria-label="Name of the new bucket list"
                />
              )}
            </div>
          )}

          <div>
            <p className="mb-1.5 text-sm font-medium">
              Category{" "}
              <span className="font-normal text-muted">(optional)</span>
            </p>
            <div
              role="radiogroup"
              aria-label="Category"
              className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <button
                type="button"
                role="radio"
                aria-checked={!catId}
                onClick={() => setCatId(null)}
                className={chip(!catId)}
              >
                None
              </button>
              {cats.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={catId === c.id}
                  onClick={() => setCatId(c.id)}
                  className={chip(catId === c.id)}
                >
                  <CategoryIcon
                    icon={c.icon}
                    size={18}
                    weight={catId === c.id ? "regular" : "light"}
                  />
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {/* What will happen, in plain words, so the chosen category is always in view. */}
          <p className="rounded-2xl bg-[color-mix(in_srgb,var(--sj-olive)_10%,transparent)] px-4 py-3 text-sm">
            Saving to{" "}
            <strong>
              {chosenId === "new"
                ? newName.trim() || "a new bucket list"
                : chosen
                  ? placeName(chosen)
                  : "…"}
            </strong>
            {cat ? (
              <>
                {" "}
                in <strong>{cat.label}</strong>
              </>
            ) : (
              ", uncategorised"
            )}
          </p>
          {err && (
            <p
              role="alert"
              className="text-sm"
              style={{ color: "var(--sj-accent)" }}
            >
              {err}
            </p>
          )}
          <button
            className={`${btnPrimary} w-full`}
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
