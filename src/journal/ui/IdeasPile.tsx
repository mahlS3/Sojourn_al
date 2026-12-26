"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { CalendarPlusIcon, LightbulbIcon } from "@phosphor-icons/react";
import { flagOf } from "../bucket-add";
import { tripCategories } from "../categories";
import { db } from "../db";
import { filterPile, ideasPile, pileChips } from "../ideas";
import type { Item, Trip } from "../types";
import { go } from "./hooks";
import { CategoryArt, EmptyState, LoadingState, PlanSheet } from "./kit";
import { placeName } from "./PlacesCarousel";

const OLIVE = "var(--sj-olive)";
const SOFT = "var(--sj-trips-fg-soft)";

/**
 * A bucket list's ideas as one pile (26 Dec mockup, frame 4): no Day 1, Day 2. Filter chips by
 * category; each idea has a small "Add a day" that puts it on a rough day (PlanSheet, item.roughDay)
 * when the person starts planning. Ideas already on a day show that day instead.
 */
export default function IdeasPile({ trip }: { trip: Trip }) {
  const items = useLiveQuery(
    () => db().items.where("tripId").equals(trip.id).toArray(),
    [trip.id],
  );
  const [filter, setFilter] = useState<string | null>(null);
  const [planning, setPlanning] = useState<Item | null>(null);
  const cats = tripCategories(trip);
  const flag = flagOf(trip.destination?.countryCode);

  const pile = items ? ideasPile(items, cats) : [];
  const shown = filterPile(pile, filter);

  return (
    <div style={{ color: "var(--sj-trips-fg)" }}>
      <h2 className="font-serif text-[1.75rem] leading-tight">
        {flag && <span aria-hidden>{flag} </span>}
        {placeName(trip)}
      </h2>
      <p className="text-[13px]" style={{ color: SOFT }}>
        Bucket list · no dates yet
      </p>

      {!items ? (
        <div className="mt-4">
          <LoadingState label="Loading ideas" rows={3} height="h-16" />
        </div>
      ) : pile.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            icon={<LightbulbIcon size={22} weight="light" />}
            title="No ideas yet"
            body="Save a link or add an idea and it lands here, ready for a day later."
            action={
              <button
                onClick={() => go(`t/${trip.id}/plan`)}
                className="min-h-12 rounded-full px-5 text-[15px] font-semibold"
                style={{ background: OLIVE, color: "var(--sj-olive-fg)" }}
              >
                Save something
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div
            role="radiogroup"
            aria-label="Show ideas in"
            className="mt-3 flex flex-wrap gap-1.5"
          >
            {pileChips(pile, cats).map((c) => {
              const on = filter === c.id;
              return (
                <button
                  key={c.id ?? "all"}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setFilter(c.id)}
                  className={`min-h-11 rounded-full border px-3.5 text-[13px] font-medium transition ${
                    on
                      ? "border-[var(--sj-olive)] bg-[var(--sj-olive)] text-[var(--sj-olive-fg)]"
                      : "border-[#E3DED4] bg-white"
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          {shown.length === 0 ? (
            <p
              className="mt-4 rounded-2xl bg-white p-5 text-center text-sm"
              style={{ color: SOFT }}
            >
              Nothing in this category yet.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {shown.map(({ item, cat }) => (
                <li
                  key={item.id}
                  className="flex items-center gap-2.5 rounded-2xl border border-[#E3DED4] bg-white p-2.5"
                >
                  <button
                    type="button"
                    onClick={() => go(`t/${trip.id}/i/${item.id}`)}
                    className="flex min-h-11 min-w-0 flex-1 items-center gap-2.5 text-left"
                  >
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EEF0E6]">
                      <CategoryArt
                        id={cat?.id ?? "spots"}
                        icon={cat?.icon ?? "spots"}
                        size={22}
                        weight="light"
                      />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-serif text-[15px] leading-snug">
                        {item.title}
                      </span>
                      {cat && (
                        <span
                          className="block text-[12px]"
                          style={{ color: SOFT }}
                        >
                          {cat.label}
                        </span>
                      )}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlanning(item)}
                    aria-label={
                      item.roughDay
                        ? `${item.title}: on Day ${item.roughDay}, change`
                        : `Add ${item.title} to a day`
                    }
                    className={`flex min-h-11 shrink-0 items-center gap-1 rounded-full border px-2.5 text-[12px] font-semibold whitespace-nowrap ${
                      item.roughDay
                        ? "border-[var(--sj-olive)] bg-[var(--sj-olive)] text-[var(--sj-olive-fg)]"
                        : "border-[#DCE3D3] text-[var(--sj-olive)]"
                    }`}
                  >
                    <CalendarPlusIcon size={14} />
                    {item.roughDay ? `Day ${item.roughDay}` : "Add a day"}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <p
            className="mt-3 rounded-xl px-3 py-2 text-[12px]"
            style={{ background: "#F3F0E8", color: SOFT }}
          >
            No Day 1, Day 2 until you&apos;re ready. Add a day to any idea when
            you plan it.
          </p>
        </>
      )}

      <PlanSheet trip={trip} item={planning} onClose={() => setPlanning(null)} />
    </div>
  );
}
