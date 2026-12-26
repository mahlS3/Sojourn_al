"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { CaretRightIcon, PlusIcon } from "@phosphor-icons/react";
import { savedName } from "../caption-place";
import {
  itemCategory,
  moveToCategory,
  tripCategories,
  type Category,
} from "../categories";
import { db, patch } from "../db";
import type { Item, Trip } from "../types";
import { btnPrimary } from "./bits";
import { go } from "./hooks";
import {
  CategoryArt,
  EmptyState,
  LoadingState,
  PickerSheet,
  PlanSheet,
  PreviewSheet,
  SavedCard,
} from "./kit";

const OLIVE = "var(--sj-olive)";

/**
 * Everything saved for a trip (Mahlet, 23 Dec): linen page, olive tabs, the category line
 * drawings in dark olive on the filter chips and headings. Adding happens in one place, the save
 * form behind the plus at the top.
 * 26 Dec mockup, frame 8: white cards nearly full width, named for the place. No "Not sorted yet"
 * heading: unsorted saves sit at the top of All with a "Pick a category" chip.
 */
export default function SavedView({
  trip,
  onAdd,
}: {
  trip: Trip;
  onAdd: () => void;
}) {
  const cats = tripCategories(trip);
  const items = useLiveQuery(
    async () =>
      (await db().items.where("tripId").equals(trip.id).toArray())
        .filter((i) => !i.deleted)
        .sort((a, b) => b.createdAt - a.createdAt),
    [trip.id],
  );
  const places = useLiveQuery(
    async () => new Map((await db().places.toArray()).map((p) => [p.id, p])),
    [],
  );
  const [filter, setFilter] = useState<string>("all");
  const [peek, setPeek] = useState<Item | null>(null);
  const [planning, setPlanning] = useState<Item | null>(null);
  const [sorting, setSorting] = useState<Item | null>(null);

  if (!items) return <LoadingState label="Loading your saves" rows={3} height="h-14" />;

  const catOf = (i: Item) => itemCategory(i, cats);
  const placeOf = (i: Item) => (i.placeId ? places?.get(i.placeId) : undefined);
  const nameOf = (i: Item) => savedName(i, placeOf(i)?.name).name;
  /** The quiet line under the name: the area, else the place, else the site it came from. */
  const where = (i: Item) => {
    const p = placeOf(i);
    const name = nameOf(i);
    const area = p?.address?.split(",")[0]?.trim();
    if (area && area !== name) return area;
    if (p?.name && p.name !== name) return p.name;
    return i.preview?.siteName || "";
  };
  const shown =
    filter === "all" ? items : items.filter((i) => catOf(i)?.id === filter);
  const unsorted = items.filter((i) => !catOf(i));
  const count = (c: Category) => items.filter((i) => catOf(i)?.id === c.id).length;

  const card = (i: Item) => (
    <SavedCard
      key={i.id}
      look="card"
      item={i}
      name={nameOf(i)}
      category={catOf(i)?.label}
      place={where(i)}
      onOpen={() => go(`t/${trip.id}/i/${i.id}`)}
      onPreview={() => setPeek(i)}
      onToggleSaved={() => setPlanning(i)}
      onPickCategory={() => setSorting(i)}
    />
  );
  const heading = (label: string, n: number, c?: Category) => (
    <h2 className="mb-2 mt-6 flex items-center gap-2 font-serif text-[1.35rem]">
      {c && <CategoryArt id={c.id} icon={c.icon} size={24} color={OLIVE} />}
      {label}
      <span className="font-sans text-sm" style={{ color: "var(--sj-trips-fg-soft)" }}>
        {n}
      </span>
    </h2>
  );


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
          body="Save a post, map link or note."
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

          {filter === "all" ? (
              <>
                {/* Unsorted saves first, with no heading; each card asks for a category. */}
                {unsorted.length > 0 && <ul className="mt-3">{unsorted.map(card)}</ul>}
                {cats.map((c) => {
                  const list = shown.filter((i) => catOf(i)?.id === c.id);
                  return list.length ? (
                    <section key={c.id}>
                      {heading(c.label, list.length, c)}
                      <ul>{list.map(card)}</ul>
                    </section>
                  ) : null;
                })}
              </>
            ) : (
              <ul className="mt-3">{shown.map(card)}</ul>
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
      <PickerSheet
        open={!!sorting}
        onOpenChange={(o) => !o && setSorting(null)}
        title="Pick a category"
        value={null}
        options={cats.map((c) => ({
          value: c.id,
          label: c.label,
          hint: c.description,
          icon: <CategoryArt id={c.id} icon={c.icon} size={26} color={OLIVE} />,
        }))}
        onPick={(id) => {
          const c = cats.find((x) => x.id === id);
          if (sorting && c) void patch("items", sorting.id, moveToCategory(sorting, c, cats));
        }}
      />
    </div>
  );
}
