"use client";

import { Stars } from "./Stars";
import { useRatings } from "../itinerary/data";

import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { PlusIcon } from "@phosphor-icons/react";
import { itemCategory, tripCategories } from "../../categories";
import { db } from "../../db";
import type { Item, Trip } from "../../types";
import { BottomSheet } from "./BottomSheet";
import { CategoryArt } from "./CategoryArt";
import { ItemPicture } from "./ItemPicture";

/**
 * Fetch a save into a day, from inside the Itinerary (Mahlet, 23 Dec: saves move both ways).
 * Lists the trip's saves that aren't on a day yet, with the category chips in dark olive; tapping
 * one hands it back so the day's plan sheet can ask for a rough time.
 */
export function AddFromSaved({
  trip,
  open,
  dayLabel,
  onPick,
  onClose,
}: {
  trip: Trip;
  open: boolean;
  dayLabel: string;
  onPick: (item: Item) => void;
  onClose: () => void;
}) {
  const cats = tripCategories(trip);
  const items = useLiveQuery(
    async () =>
      (await db().items.where("tripId").equals(trip.id).toArray())
        .filter((i) => !i.deleted && !i.dayId && !i.roughDay)
        .sort((a, b) => b.createdAt - a.createdAt),
    [trip.id],
  );
  const ratings = useRatings(trip.id);
  const saved = useLiveQuery(
    async () => (await db().items.where("tripId").equals(trip.id).toArray()).some((i) => !i.deleted),
    [trip.id],
  );
  const [filter, setFilter] = useState("all");
  const catOf = (i: Item) => itemCategory(i, cats);
  const shown =
    filter === "all" ? items : items?.filter((i) => catOf(i)?.id === filter);
  const chips = [
    { id: "all", label: "All", c: undefined },
    ...cats
      .filter((c) => items?.some((i) => catOf(i)?.id === c.id))
      .map((c) => ({ id: c.id, label: c.label, c })),
  ];

  return (
    <BottomSheet
      open={open}
      onOpenChange={(o) => !o && onClose()}
      linen
      kicker={dayLabel}
      title="Add from saved"
    >
      {items && items.length === 0 ? (
        <p className="text-[15px]" style={{ color: "var(--sj-trips-fg-soft)" }}>
          {saved
            ? "Everything saved is already on a day. Save something new with the plus on the Saved page."
            : "Nothing saved here yet. Save a post, a link or a note with the plus on the Saved page."}
        </p>
      ) : (
        <>
          <div
            role="radiogroup"
            aria-label="Show"
            className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {chips.map((f) => {
              const on = filter === f.id;
              return (
                <button
                  key={f.id}
                  role="radio"
                  aria-checked={on}
                  onClick={() => setFilter(f.id)}
                  className="flex min-h-12 shrink-0 items-center gap-2 rounded-full border-2 px-4 text-sm font-medium shadow-[0_6px_16px_-12px_rgba(23,43,70,0.5)]"
                  style={
                    on
                      ? { background: "var(--sj-olive)", borderColor: "var(--sj-olive)", color: "var(--sj-olive-fg)" }
                      : { background: "white", borderColor: "white" }
                  }
                >
                  {f.c && (
                    <CategoryArt
                      id={f.c.id}
                      icon={f.c.icon}
                      size={18}
                      color={on ? "var(--sj-olive-fg)" : "var(--sj-olive)"}
                    />
                  )}
                  {f.label}
                </button>
              );
            })}
          </div>
          <ul className="mt-2 space-y-2">
            {shown?.map((i) => (
              <li key={i.id}>
                <button
                  onClick={() => onPick(i)}
                  className="flex w-full items-center gap-3 rounded-2xl bg-white p-2.5 text-left shadow-[0_8px_20px_-14px_rgba(23,43,70,0.55)]"
                >
                  <ItemPicture item={i} className="h-14 w-14 shrink-0 rounded-xl" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-serif text-[16px]">{i.title}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-xs" style={{ color: "var(--sj-trips-fg-soft)" }}>
                      {catOf(i) && (
                        <CategoryArt id={catOf(i)!.id} icon={catOf(i)!.icon} size={14} />
                      )}
                      {catOf(i)?.label ?? "Not sorted"}
                      {!!ratings?.get(i.id) && <Stars value={ratings.get(i.id)!} size={11} />}
                    </span>
                  </span>
                  <span
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-full"
                    style={{ background: "var(--sj-olive)", color: "var(--sj-olive-fg)" }}
                    aria-hidden
                  >
                    <PlusIcon size={18} weight="bold" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </BottomSheet>
  );
}
