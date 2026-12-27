"use client";

import { CaretRightIcon, LinkSimpleIcon, SparkleIcon } from "@phosphor-icons/react";
import { useLiveQuery } from "dexie-react-hooks";
import { flagOf, isSomeday, SOMEDAY } from "../../bucket-add";
import { db } from "../../db";
import { isBucketList } from "../../trip";
import type { Item, Trip } from "../../types";
import { go } from "../hooks";

type Group = { trip: Trip; items: Item[] };

/** Bucket list ideas grouped by place, with the ideas that have no place last, under Someday. */
export function BucketGroups() {
  const groups = useLiveQuery(async (): Promise<Group[]> => {
    const trips = (await db().trips.toArray()).filter((t) => !t.deleted && isBucketList(t));
    const items = (await db().items.toArray()).filter((i) => !i.deleted && !i.booking);
    const by = new Map<string, Item[]>();
    for (const i of items) by.set(i.tripId, [...(by.get(i.tripId) ?? []), i]);
    const out = trips
      .map((trip) => ({ trip, items: (by.get(trip.id) ?? []).sort((a, b) => b.createdAt - a.createdAt) }))
      .filter((g) => g.items.length || !isSomeday(g.trip));
    return out.sort((a, b) => Number(isSomeday(a.trip)) - Number(isSomeday(b.trip)) || b.trip.updatedAt - a.trip.updatedAt);
  }, []);
  if (!groups?.length) return null;
  return (
    <section className="mt-8 space-y-3">
      <p className="font-hand text-xl" style={{ color: "var(--sj-olive)" }}>
        ideas by place
      </p>
      {groups.map(({ trip, items }) => {
        const someday = isSomeday(trip);
        const flag = flagOf(trip.destination?.countryCode);
        return (
          <div key={trip.id} className="overflow-hidden rounded-2xl border border-[var(--sj-outline)] bg-white shadow-[0_6px_18px_-12px_rgba(23,43,70,0.35)]">
            <button className="flex w-full items-center gap-2.5 px-4 py-3 text-left" onClick={() => go(`t/${trip.id}`)}>
              {someday ? (
                <SparkleIcon size={20} weight="duotone" color="var(--sj-olive)" aria-hidden />
              ) : (
                flag && <span className="text-xl leading-none" aria-hidden>{flag}</span>
              )}
              <span className="min-w-0 flex-1 truncate font-serif text-xl text-[var(--sj-trips-fg)]">{someday ? SOMEDAY : trip.destination?.name ?? trip.title}</span>
              <span className="text-sm text-[var(--sj-trips-fg-soft)]">{items.length || ""}</span>
              <CaretRightIcon size={16} color="var(--sj-trips-fg-soft)" aria-hidden />
            </button>
            {items.length > 0 && (
              <ul className="border-t border-[var(--sj-outline)]">
                {items.slice(0, 3).map((i) => (
                  <li key={i.id}>
                    <button className="flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left" onClick={() => go(`t/${trip.id}/i/${i.id}`)}>
                      {i.preview?.image ? (
                        // eslint-disable-next-line @next/next/no-img-element -- remote post picture, any host
                        <img src={i.preview.image} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />
                      ) : i.url ? (
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[color-mix(in_oklab,var(--sj-olive)_10%,white)]">
                          <LinkSimpleIcon size={18} color="var(--sj-olive)" />
                        </span>
                      ) : (
                        <span className="h-2 w-2 shrink-0 translate-x-4 rounded-full bg-[var(--sj-olive)] opacity-60" aria-hidden />
                      )}
                      <span className={`min-w-0 flex-1 truncate text-[15px] text-[var(--sj-trips-fg)] ${!i.url && !i.preview?.image ? "pl-6" : ""}`}>{i.title}</span>
                    </button>
                  </li>
                ))}
                {items.length > 3 && (
                  <li>
                    <button className="min-h-12 w-full px-4 pb-3 pt-1 text-left text-sm font-medium text-[var(--sj-olive)]" onClick={() => go(`t/${trip.id}`)}>
                      {items.length - 3} more
                    </button>
                  </li>
                )}
              </ul>
            )}
          </div>
        );
      })}
    </section>
  );
}
