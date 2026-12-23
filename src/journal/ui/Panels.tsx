"use client";

import { ArrowLeftIcon, BookmarkSimpleIcon, PencilSimpleIcon, PlusIcon } from "./kit/icons";
import { useLiveQuery } from "dexie-react-hooks";
import { motion } from "motion/react";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";

// Loaded on demand: the setup steps import the category picker from this file.
const NewTripFlow = dynamic(() => import("./NewTripFlow"), { ssr: false });
import {
  CATALOGUE,
  DEFAULT_CATEGORIES,
  PANEL_CAP,
  categoryById,
  inCategory,
  itemCategory,
  tripCategories,
} from "../categories";
import { db } from "../db";
import type { Item, Trip } from "../types";
import { Thumb, btnGhost, btnPrimary, input } from "./bits";
import { go } from "./hooks";
import {
  CategoryGrid,
  CategoryIcon,
  EmptyState,
  Icon,
  LoadingState,
  PlanSheet,
  PreviewSheet,
  SavedCard,
  SlantedBands,
  type Band,
} from "./kit";
import { placeName } from "./PlacesCarousel";
import { PHOTOS } from "../photos";

export { CategoryIcon };

/** Template pictures until the traveller adds their own. Same ones as the welcome screen. */
export function templatePicture(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return templatePictureAt(h);
}
export function templatePictureAt(i: number) {
  const p = PHOTOS[i % PHOTOS.length];
  return {
    url: `https://images.unsplash.com/${p.id}?w=900&q=75&auto=format&fit=crop`,
    alt: p.alt,
  };
}

export type Panel = Band;
export type MenuEntry = { label: string; onClick: () => void };

/**
 * Both green reference screens, matched as closely as we can:
 * 1. It opens on a big picture of the place (the trip's own, or a template), the short question
 *    sitting just above the bands, and the first band with its icon peeking in at the bottom.
 * 2. Scrolling down slides the slanted bands up until they fill the whole screen: a plain green
 *    top with the small pill and the question, then the bands (kit/SlantedBands).
 * The round white button at the bottom right is Save: it opens everything saved, with a plus at the
 * top to add more. Edit, top right, opens the trip's setup steps to change anything (Mahlet, 23 Dec).
 */
export function PanelScreen({
  trip,
  pill,
  onPill,
  panels,
}: {
  trip: Trip;
  pill: string;
  onPill: () => void;
  panels: Panel[];
}) {
  const [editing, setEditing] = useState(false);
  const pic = templatePicture(trip.id);
  const scroller = useRef<HTMLDivElement>(null);
  const EDGE = 28; // the drawer's rounded top edge, which sits over the picture's bottom
  const BAR = 76; // our bottom bar
  return (
    <div
      ref={scroller}
      className="fixed inset-0 z-30 mx-auto max-w-md snap-y snap-proximity overflow-y-auto text-white [scrollbar-width:none]"
      style={{ background: "var(--sj-panel-top)", ["--s" as string]: "32vw" }}
    >
      {/* The pill stays at the top over both views. */}
      <div className="sticky top-0 z-30 h-0">
        <div className="pointer-events-none flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <button onClick={onPill} className="pointer-events-auto flex min-h-12 items-center">
            <span className="flex items-center gap-1 rounded-full px-3.5 py-2 text-[13px] font-semibold bg-[#FFF9F3] text-[#2B3A26] shadow-[0_2px_8px_rgba(0,0,0,0.25)]">
              <Icon icon={ArrowLeftIcon} size={13} weight="bold" /> {pill}
            </span>
          </button>
          <button
            onClick={() => setEditing(true)}
            className="pointer-events-auto flex min-h-12 items-center"
            aria-label="Edit this trip: place, dates, cover, people, categories, budget"
          >
            <span className="flex items-center gap-1.5 rounded-full bg-[#FFF9F3] px-3.5 py-2 text-[13px] font-semibold text-[#2B3A26] shadow-[0_2px_8px_rgba(0,0,0,0.25)]">
              <Icon icon={PencilSimpleIcon} size={14} weight="bold" /> Edit
            </span>
          </button>
        </div>
      </div>

      {/* Picture view */}
      <div
        className="relative snap-start overflow-hidden"
        style={{ height: `calc(100dvh - var(--s) - ${BAR + 92}px)` }}
      >
        {/* The picture opens with a soft clip-path reveal (Emil Kowalski, "The magic of clip-path"). */}
        <motion.div
          className="h-full w-full"
          initial={{ clipPath: "inset(10% 8% 10% 8% round 28px)", scale: 1.04 }}
          animate={{ clipPath: "inset(0% 0% 0% 0% round 0px)", scale: 1 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          {trip.coverMediaId ? (
            <Thumb
              mediaId={trip.coverMediaId}
              size="preview"
              className="h-full w-full"
              alt={pill}
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={pic.url}
              alt={pic.alt}
              className="h-full w-full object-cover"
              draggable={false}
            />
          )}
        </motion.div>
      </div>

      {/* The panels sit in a drawer with a rounded top edge and a handle, kept apart from the
          picture (Mahlet, 23 Dec); scrolling up slides the drawer over the picture. */}
      <div
        className="relative z-10 flex min-h-dvh snap-start flex-col overflow-hidden rounded-t-[28px] shadow-[0_-6px_18px_-8px_rgba(0,0,0,0.45)]"
        style={{ marginTop: -EDGE, background: "var(--sj-panel-top)" }}
      >
        <div className="flex shrink-0 justify-center pt-2.5" style={{ height: EDGE }} aria-hidden>
          <span className="h-1 w-10 rounded-full bg-white/45" />
        </div>
        <SlantedBands bands={panels} bottomPad={BAR} />
      </div>

      {/* Round white button, bottom right, as in the reference: Save. */}
      <button
        onClick={() => go(`t/${trip.id}/plan`)}
        aria-label="Saved: everything saved for this trip"
        className="fixed z-40 grid h-14 w-14 place-items-center rounded-full bg-white text-[#2B3A26] shadow-[0_4px_12px_-4px_rgba(0,0,0,0.5)]"
        style={{
          bottom: BAR + 16,
          right: "max(1rem, calc((100vw - 28rem) / 2 + 1rem))",
        }}
      >
        <Icon icon={BookmarkSimpleIcon} size={24} weight="regular" />
      </button>
      {/* Sent to the page body, so it sits above the bottom bar like the new-trip steps do. */}
      {editing &&
        createPortal(
          <NewTripFlow edit={trip} onClose={() => setEditing(false)} />,
          document.body,
        )}
    </div>
  );
}

function useTripItems(tripId: string) {
  return useLiveQuery(
    async () =>
      (await db().items.where("tripId").equals(tripId).toArray()).filter(
        (i) => !i.deleted,
      ),
    [tripId],
  );
}

/** A bucket-list place opens on its category panels. */
export function CategoryPanels({ trip }: { trip: Trip }) {
  const cats = tripCategories(trip);
  return (
    <>
      <PanelScreen
        trip={trip}
        pill={placeName(trip)}
        onPill={() => go("trips")}
        panels={cats.map((c) => ({
          key: c.id,
          label: c.label,
          icon: <CategoryIcon icon={c.icon} />,
          onClick: () => go(`t/${trip.id}/cat/${encodeURIComponent(c.id)}`),
        }))}
      />
    </>
  );
}

/**
 * Categories are set up per trip: Food, Activities, Stays and Spots come ticked; people add or
 * remove their own. Used when starting a trip, from the panels menu and in trip settings.
 */
export function CategoryPicker({
  value,
  onSave,
  onChange,
  saveLabel = "Save categories",
}: {
  value?: string[] | null;
  /** Shown with a Save button when given. */
  onSave?: (ids: string[]) => void | Promise<void>;
  /** Called on every change, for forms that save later (the new-trip sheet). */
  onChange?: (ids: string[]) => void;
  saveLabel?: string;
}) {
  const [picked, setPickedState] = useState<string[]>(
    value?.length ? value : DEFAULT_CATEGORIES,
  );
  const [custom, setCustom] = useState("");
  const setPicked = (next: string[]) => {
    setPickedState(next);
    onChange?.(next);
  };
  const customs = picked.filter((id) => id.startsWith("tag:"));
  const toggle = (id: string) =>
    setPicked(
      picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id],
    );
  const addCustom = () => {
    const name = custom.trim().toLowerCase().slice(0, 24);
    if (name && !picked.includes(`tag:${name}`))
      setPicked([...picked, `tag:${name}`]);
    setCustom("");
  };
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Each one becomes a panel.{" "}
        {picked.length > PANEL_CAP
          ? `You've picked ${picked.length}; the ones past ${PANEL_CAP} scroll.`
          : `Up to ${PANEL_CAP} fit on one screen.`}
      </p>
      <CategoryGrid
        all={[...CATALOGUE, ...customs.map(categoryById)]}
        picked={picked}
        onToggle={toggle}
      />
      <div className="flex gap-2">
        <input
          className={input}
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustom();
            }
          }}
          placeholder="Your own, like street art"
          aria-label="Your own category"
        />
        <button type="button" className={btnGhost} onClick={addCustom}>
          Add
        </button>
      </div>
      {onSave && (
        <button
          type="button"
          className={`${btnPrimary} w-full`}
          disabled={!picked.length}
          onClick={() => onSave(picked)}
        >
          {saveLabel}
        </button>
      )}
    </div>
  );
}

/** The page behind a category panel: its saved places as day-list cards (kit/SavedCard). */
export function CategoryList({
  trip,
  catId,
  onAdd,
}: {
  trip: Trip;
  catId: string;
  onAdd: () => void;
}) {
  const cats = tripCategories(trip);
  const cat = cats.find((c) => c.id === catId) ?? categoryById(catId);
  const items = useTripItems(trip.id);
  const places = useLiveQuery(
    async () =>
      new Map((await db().places.toArray()).map((p) => [p.id, p.name])),
    [],
  );
  const [peek, setPeek] = useState<Item | null>(null);
  const [planning, setPlanning] = useState<Item | null>(null);
  const list = items
    ?.filter((i) => inCategory(i, cat, cats))
    .sort(
      (a, b) =>
        (a.roughDay ?? 99) - (b.roughDay ?? 99) || b.createdAt - a.createdAt,
    );
  const where = (i: Item) =>
    (i.placeId && places?.get(i.placeId)) || i.preview?.siteName || "";
  const open = (i: Item) => go(`t/${trip.id}/i/${i.id}`);

  return (
    <div>
      {list === undefined ? (
        <LoadingState label={`Loading ${cat.label}`} rows={3} height="h-14" />
      ) : list.length === 0 ? (
        <EmptyState
          icon={<CategoryIcon icon={cat.icon} size={24} weight="light" />}
          title={`Nothing in ${cat.label} yet`}
          body={`Save a post from Instagram or TikTok, a map link or a note, and tag it ${cat.label.toLowerCase()} to see it here.`}
          action={
            <button className={btnPrimary} onClick={onAdd}>
              <PlusIcon size={18} weight="bold" aria-hidden /> Add something
            </button>
          }
        />
      ) : (
        <ul>
          {list.map((i) => (
            <SavedCard
              key={i.id}
              item={i}
              category={itemCategory(i, cats)?.label}
              place={where(i)}
              onOpen={() => open(i)}
              onPreview={() => setPeek(i)}
              onToggleSaved={() => setPlanning(i)}
            />
          ))}
        </ul>
      )}
      <PreviewSheet
        item={peek}
        meta={
          peek
            ? [
                itemCategory(peek, cats)?.label,
                where(peek),
                peek.roughDay ? `Day ${peek.roughDay}` : "",
              ]
                .filter(Boolean)
                .join(" · ")
            : undefined
        }
        onOpen={() => peek && open(peek)}
        onPlan={() => {
          setPlanning(peek);
          setPeek(null);
        }}
        onClose={() => setPeek(null)}
      />
      <PlanSheet
        trip={trip}
        item={planning}
        onClose={() => setPlanning(null)}
      />
    </div>
  );
}

/** A trip with dates opens on the same slanted panels: its main parts, wired to what already works. */
export function TripPanels({
  trip,
  firstDay,
}: {
  trip: Trip;
  firstDay: string | null;
}) {
  return (
    <>
      <PanelScreen
        trip={trip}
        pill={placeName(trip)}
        onPill={() => go("trips/past")}
        panels={[
          {
            key: "itinerary",
            label: "Itinerary",
            icon: <CategoryIcon icon="route" />,
            onClick: () =>
              go(
                firstDay ? `t/${trip.id}/d/${firstDay}` : `t/${trip.id}/inbox`,
              ),
          },
          {
            key: "food",
            label: "Food",
            icon: <CategoryIcon icon="utensils" />,
            onClick: () => go(`t/${trip.id}/cat/food`),
          },
          {
            key: "budget",
            label: "Budget",
            icon: <CategoryIcon icon="wallet" />,
            onClick: () => go(`t/${trip.id}/budget`),
          },
          {
            key: "journal",
            label: "Journal and gallery",
            icon: <CategoryIcon icon="journal" />,
            onClick: () => go(`t/${trip.id}/journal`),
          },
          {
            key: "bookings",
            label: "Bookings and documents",
            icon: <CategoryIcon icon="documents" />,
            onClick: () => go(`t/${trip.id}/bookings`),
          },
        ]}
      />
    </>
  );
}
