"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { CaretRightIcon, PlusIcon } from "@phosphor-icons/react";
import {
  itemCategory,
  tripCategories,
  type Category,
} from "../categories";
import { db } from "../db";
import { isBucketList } from "../trip";
import type { Item, Trip } from "../types";
import { btnPrimary } from "./bits";
import { go } from "./hooks";
import {
  CategoryArt,
  EmptyState,
  LoadingState,
  PlanSheet,
  PreviewSheet,
  SavedCard,
  SegmentedTabs,
} from "./kit";

const OLIVE = "var(--sj-olive)";

/**
 * Everything saved for a trip (Mahlet, 23 Dec): linen page, olive tabs, the category line
 * drawings in dark olive on the filter chips and headings, and the same saved cards as the
 * category pages. Adding happens in one place, the save form behind the plus at the top.
 */
export default function SavedView({
  trip,
  onAdd,
}: {
  trip: Trip;
  onAdd: () => void;
}) {
  const cats = tripCategories(trip);
  const bucket = isBucketList(trip);
  const items = useLiveQuery(
    async () =>
      (await db().items.where("tripId").equals(trip.id).toArray())
        .filter((i) => !i.deleted)
        .sort((a, b) => b.createdAt - a.createdAt),
    [trip.id],
  );
  const places = useLiveQuery(
    async () =>
      new Map((await db().places.toArray()).map((p) => [p.id, p.name])),
    [],
  );
  const [filter, setFilter] = useState<string>("all");
  const [mode, setMode] = useState<"cat" | "days">("cat");
  const [peek, setPeek] = useState<Item | null>(null);
  const [planning, setPlanning] = useState<Item | null>(null);

  if (!items) return <LoadingState label="Loading your saves" rows={3} height="h-14" />;

  const catOf = (i: Item) => itemCategory(i, cats);
  const where = (i: Item) =>
    (i.placeId && places?.get(i.placeId)) || i.preview?.siteName || "";
  const shown =
    filter === "all"
      ? items
      : filter === "none"
        ? items.filter((i) => !catOf(i))
        : items.filter((i) => catOf(i)?.id === filter);
  const unsorted = items.filter((i) => !catOf(i));
  const count = (c: Category) => items.filter((i) => catOf(i)?.id === c.id).length;

  const card = (i: Item) => (
    <SavedCard
      key={i.id}
      item={i}
      category={catOf(i)?.label}
      place={where(i)}
      onOpen={() => go(`t/${trip.id}/i/${i.id}`)}
      onPreview={() => setPeek(i)}
      onToggleSaved={() => setPlanning(i)}
    />
  );
  const heading = (label: string, n: number, c?: Category) => (
    <h2 className="mb-1 mt-7 flex items-center gap-2 font-serif text-[1.35rem]">
      {c && <CategoryArt id={c.id} icon={c.icon} size={24} color={OLIVE} />}
      {label}
      <span className="font-sans text-sm" style={{ color: "var(--sj-trips-fg-soft)" }}>
        {n}
      </span>
    </h2>
  );

  const maxDay = Math.max(0, ...items.map((i) => i.roughDay ?? 0));
  const dayCount = Math.max(3, maxDay);

  return (
    <div style={{ color: "var(--sj-trips-fg)" }}>
      <div className="flex items-center justify-between">
        <p className="text-sm" style={{ color: "var(--sj-trips-fg-soft)" }}>
          {items.length} saved
        </p>
        <button
          onClick={() => go(`t/${trip.id}/info`)}
          className="flex min-h-12 items-center gap-0.5 text-sm font-medium"
          style={{ color: OLIVE }}
        >
          Weather, budget and packing <CaretRightIcon size={13} weight="bold" />
        </button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<CategoryArt id="spots" icon="spots" size={26} color={OLIVE} />}
          title="Nothing saved yet"
          body="Save a post from Instagram or TikTok, a map link or a note. It shows up here, sorted by category."
          action={
            <button className={btnPrimary} onClick={onAdd}>
              <PlusIcon size={18} weight="bold" aria-hidden /> Save something
            </button>
          }
        />
      ) : (
        <>
          {/* Filter by category: each chip carries its line drawing in dark olive. */}
          <div
            role="radiogroup"
            aria-label="Show"
            className="-mx-4 mt-1 flex gap-2 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {[
              { id: "all", label: "All", n: items.length, c: undefined as Category | undefined },
              ...cats.map((c) => ({ id: c.id, label: c.label, n: count(c), c })),
              ...(unsorted.length ? [{ id: "none", label: "Not sorted", n: unsorted.length, c: undefined }] : []),
            ].map((f) => {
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
                      ? { background: OLIVE, borderColor: OLIVE, color: "var(--sj-olive-fg)" }
                      : { background: "white", borderColor: "white" }
                  }
                >
                  {f.c && (
                    <CategoryArt
                      id={f.c.id}
                      icon={f.c.icon}
                      size={18}
                      color={on ? "var(--sj-olive-fg)" : OLIVE}
                    />
                  )}
                  {f.label}
                  <span className="text-xs opacity-75">{f.n}</span>
                </button>
              );
            })}
          </div>

          {bucket && (
            <div className="mt-3">
              <SegmentedTabs
                label="Sort saves"
                tone="olive"
                value={mode}
                onChange={setMode}
                options={[
                  { key: "cat", label: "By category" },
                  { key: "days", label: "Rough days" },
                ]}
              />
            </div>
          )}

          {mode === "cat" || !bucket ? (
            filter === "all" ? (
              <>
                {cats.map((c) => {
                  const list = shown.filter((i) => catOf(i)?.id === c.id);
                  return list.length ? (
                    <section key={c.id}>
                      {heading(c.label, list.length, c)}
                      <ul>{list.map(card)}</ul>
                    </section>
                  ) : null;
                })}
                {unsorted.length > 0 && (
                  <section>
                    {heading("Not sorted yet", unsorted.length)}
                    <ul>{unsorted.map(card)}</ul>
                  </section>
                )}
              </>
            ) : (
              <ul className="mt-4">{shown.map(card)}</ul>
            )
          ) : (
            <>
              {Array.from({ length: dayCount }, (_, n) => n + 1).map((n) => {
                const list = shown.filter((i) => i.roughDay === n);
                return (
                  <section key={n}>
                    {heading(`Day ${n}`, list.length)}
                    {list.length ? (
                      <ul>{list.map(card)}</ul>
                    ) : (
                      <p className="text-sm" style={{ color: "var(--sj-trips-fg-soft)" }}>
                        Nothing yet. Tap the bookmark on a save to put it on Day {n}.
                      </p>
                    )}
                  </section>
                );
              })}
              {(() => {
                const list = shown.filter((i) => !i.roughDay);
                return list.length ? (
                  <section>
                    {heading("Not on a day yet", list.length)}
                    <ul>{list.map(card)}</ul>
                  </section>
                ) : null;
              })()}
            </>
          )}
        </>
      )}

      <PreviewSheet
        item={peek}
        meta={
          peek
            ? [catOf(peek)?.label, where(peek), peek.roughDay ? `Day ${peek.roughDay}` : ""]
                .filter(Boolean)
                .join(" · ")
            : undefined
        }
        onOpen={() => peek && go(`t/${trip.id}/i/${peek.id}`)}
        onPlan={() => {
          setPlanning(peek);
          setPeek(null);
        }}
        onClose={() => setPeek(null)}
      />
      <PlanSheet trip={trip} item={planning} onClose={() => setPlanning(null)} />
    </div>
  );
}
