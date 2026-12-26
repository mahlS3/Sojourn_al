"use client";

import { ArrowLeftIcon, BookmarkSimpleIcon, PencilSimpleIcon, PlusIcon, SquaresFourIcon } from "./kit/icons";
import { useLiveQuery } from "dexie-react-hooks";
import { motion } from "motion/react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Drawer } from "@animate-ui/react/primitives/radix-ui/drawer";
import { createPortal } from "react-dom";

// Loaded on demand: the setup steps import the category picker from this file.
const NewTripFlow = dynamic(() => import("./NewTripFlow"), { ssr: false });
const AddWidgetSheet = dynamic(() => import("./Widgets").then((m) => m.AddWidgetSheet), { ssr: false });

/** How steep the bands are: rise over width. 26 Dec mockup (frame 1): wider, gentler bands
 *  (46px over a 360px screen), so each reads as a big button and its label always fits. */
const SLOPE = 0.128;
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
import { btnGhost, btnPrimary, input } from "./bits";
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
import { GROUND, sceneFor, tripArt } from "../trip-art";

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
  const [widgets, setWidgets] = useState(false);
  // Mahlet, 24 Dec: no photo on top, an illustration of the place instead (style A, with buildings).
  const art = tripArt(sceneFor(trip), trip.id, trip.destination?.countryCode);
  const BAR = 76; // our bottom bar
  const TOP = 76; // room kept above the open drawer for the back and Edit buttons
  // Where the drawer rests: the first band whole and the next one mostly showing (mockup frame 1).
  // Pulled up, it covers the picture.
  const [peek] = useState(() =>
    typeof window === "undefined"
      ? 420
      : Math.round(Math.min(window.innerWidth, 448) * SLOPE + BAR + 240),
  );
  const snaps = [`${peek}px`, 1];
  const [snap, setSnap] = useState<number | string | null>(snaps[0]);
  const full = snap === 1;
  return (
    <div className="fixed inset-0 z-20 mx-auto max-w-md overflow-hidden text-white" style={{ background: GROUND }}>
      {/* The picture fills the screen behind the drawer. */}
      <motion.div
        className="absolute inset-0"
        initial={{ clipPath: "inset(10% 8% 10% 8% round 28px)", scale: 1.04 }}
        animate={{
          clipPath: "inset(0% 0% 0% 0% round 0px)",
          scale: full ? 0.96 : 1,
          opacity: full ? 0.55 : 1,
        }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        {/* The picture ends in light ground just above where the drawer rests, so the two stand apart. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- an inline SVG drawing */}
        <img
          src={art}
          alt=""
          aria-hidden
          className="absolute inset-x-0 top-0 w-full object-cover object-bottom"
          style={{ height: `calc(100dvh - ${peek - BAR}px + 40px)` }}
          draggable={false}
        />
      </motion.div>

      {/* Back and Edit stay at the top, above the picture and the open drawer. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <button onClick={onPill} className="pointer-events-auto flex min-h-12 items-center">
          <span className="flex items-center gap-1 rounded-full bg-[#FFF9F3] px-3.5 py-2 text-[13px] font-semibold text-[#2B3A26] shadow-[0_2px_8px_rgba(0,0,0,0.25)]">
            <Icon icon={ArrowLeftIcon} size={13} weight="bold" /> {pill}
          </span>
        </button>
        {/* Edit, and under it Add widget (mockup 26 Dec, frames 1 and 4). */}
        <div className="flex flex-col items-end">
          <button
            onClick={() => setEditing(true)}
            className="pointer-events-auto flex min-h-12 items-center"
            aria-label="Edit this trip: place, dates, cover, people, categories, budget"
          >
            <span className="flex items-center gap-1.5 rounded-full bg-[#FFF9F3] px-3.5 py-2 text-[13px] font-semibold text-[#2B3A26] shadow-[0_2px_8px_rgba(0,0,0,0.25)]">
              <Icon icon={PencilSimpleIcon} size={14} weight="bold" /> Edit
            </span>
          </button>
          <button
            onClick={() => setWidgets(true)}
            className="pointer-events-auto flex min-h-11 items-center"
            aria-label="Add a widget for this trip to your Home tab"
          >
            <span className="flex items-center gap-1.5 rounded-full bg-[#FFF9F3]/95 px-3 py-2 text-[12.5px] font-semibold text-[#2B3A26] shadow-[0_2px_8px_rgba(0,0,0,0.2)]">
              <Icon icon={SquaresFourIcon} size={14} weight="bold" /> Add widget
            </span>
          </button>
        </div>
      </div>

      {/* The panels in a real drawer (Mahlet, 23 Dec: "a drawer like feel"): Animate UI's Drawer
          (Vaul underneath) with two resting points, drag or flick it up over the picture and back
          down. It never closes; the bands scroll inside it once it's all the way up. */}
      <Drawer.Root
        open
        modal={false}
        dismissible={false}
        snapPoints={snaps}
        activeSnapPoint={snap}
        setActiveSnapPoint={setSnap}
        direction="bottom"
        handleOnly
      >
        <Drawer.Portal>
          <Drawer.Content
            className="fixed inset-x-0 bottom-0 z-30 mx-auto flex w-full max-w-md flex-col overflow-hidden rounded-t-[28px] text-white shadow-[0_-10px_28px_-10px_rgba(0,0,0,0.55)] outline-none"
            style={{
              height: `calc(100dvh - ${TOP}px)`,
              background: "var(--sj-drawer)",
              ["--s" as string]: `min(${SLOPE * 100}vw, ${Math.round(448 * SLOPE)}px)`,
            }}
            onOpenAutoFocus={(e) => e.preventDefault()}
          >
            <Drawer.Title className="sr-only">{pill}: categories</Drawer.Title>
            <Drawer.Description className="sr-only">
              Drag up to see every category, down to see the picture.
            </Drawer.Description>
            {/* Only this top strip drags the drawer (and a tap on it opens or lowers it), so a tap
                on a panel is always a tap: on phones, letting the panels drag too swallowed taps. */}
            <Drawer.Handle
              preventCycle={false}
              className="relative flex !h-9 !w-full shrink-0 items-center justify-center !rounded-none !bg-transparent !opacity-100"
              aria-label={full ? "Pull down to see the picture" : "Pull up to see every category"}
            >
              {/* Vaul wraps this in an absolutely placed hit area, so centre it there; an inline span
                  also ignores width and height, which is why the handle never showed. */}
              <span className="absolute left-1/2 top-1/2 block h-1.5 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/90 shadow-[0_1px_3px_rgba(0,0,0,0.25)]" aria-hidden />
            </Drawer.Handle>
            <div className={`flex-1 ${full ? "overflow-y-auto" : "overflow-hidden"} [scrollbar-width:none]`}>
              <SlantedBands bands={panels} bottomPad={BAR} />
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>

      {/* Round white button, bottom right, as in the reference: Save. On the page body so it sits
          over the drawer. */}
      {createPortal(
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
        </button>,
        document.body,
      )}
      {/* Sent to the page body, so it sits above the bottom bar like the new-trip steps do. */}
      {widgets && <AddWidgetSheet trip={trip} open={widgets} onOpenChange={setWidgets} />}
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
        panels={[
          // A bucket list opens on one pile of all its ideas, no Day 1, Day 2 (26 Dec mockup,
          // frame 4); an idea goes on a day only when the person plans it.
          {
            key: "ideas",
            label: "All ideas",
            icon: <CategoryIcon icon="ideas" />,
            onClick: () => go(`t/${trip.id}/ideas`),
          },
          ...cats.map((c) => ({
          key: c.id,
          label: c.label,
          icon: <CategoryIcon icon={c.icon} />,
          onClick: () => go(`t/${trip.id}/cat/${encodeURIComponent(c.id)}`),
          })),
        ]}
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
          // The trip's journal lives here now that Journal left the bottom bar (Mahlet, 26 Dec).
          {
            key: "journal",
            label: "Journal",
            icon: <CategoryIcon icon="journal" />,
            onClick: () => go(`t/${trip.id}/journal`),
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
            key: "bookings",
            label: "Trip documents",
            icon: <CategoryIcon icon="documents" />,
            onClick: () => go(`t/${trip.id}/bookings`),
          },
        ]}
      />
    </>
  );
}
