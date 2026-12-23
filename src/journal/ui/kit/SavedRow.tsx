"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { CaretRightIcon } from "@phosphor-icons/react";
import { db } from "../../db";
import type { Item } from "../../types";
import { go } from "../hooks";
import { ItemPicture } from "./ItemPicture";

const SHOWN = 6;

/**
 * A short row of the trip's most recent saves, under the cover picture (Mahlet, 23 Dec). Kept to a
 * handful so it doesn't crowd the page; See all opens the full list, and each category page keeps
 * its own. Plain sideways scroll; tap a save to open it.
 */
export function SavedRow({ tripId }: { tripId: string }) {
  const items = useLiveQuery(
    async () =>
      (await db().items.where("tripId").equals(tripId).toArray())
        .filter((i) => !i.deleted)
        .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0)),
    [tripId],
  );
  if (!items) return null;
  return (
    <section aria-label="Saved" className="text-white">
      <div className="flex items-center justify-between px-4 pb-2">
        <p className="text-[13px] font-semibold tracking-wide drop-shadow">
          Saved{items.length ? ` · ${items.length}` : ""}
        </p>
        <button
          onClick={() => go(`t/${tripId}/plan`)}
          className="flex min-h-12 items-center gap-0.5 text-[13px] font-medium drop-shadow"
        >
          {items.length ? "See all" : "Add ideas"}{" "}
          <CaretRightIcon size={13} weight="bold" />
        </button>
      </div>
      {items.length > 0 && (
        <ul className="flex snap-x gap-2.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.slice(0, SHOWN).map((i: Item) => (
            <li key={i.id} className="w-28 shrink-0 snap-start">
              <button
                onClick={() => go(`t/${tripId}/i/${i.id}`)}
                className="block w-full text-left"
                aria-label={`Open ${i.title}`}
              >
                <ItemPicture
                  item={i}
                  className="aspect-[4/3] w-full rounded-xl border border-white/40 text-ink"
                />
                <span className="mt-1 block truncate text-[12.5px] font-medium drop-shadow">
                  {i.title}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
