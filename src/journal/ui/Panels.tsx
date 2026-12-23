"use client";

import { ArrowLeftIcon, BookmarkSimpleIcon, CameraIcon, ListIcon, PlusIcon } from "./kit/icons";
import { useLiveQuery } from "dexie-react-hooks";
import { motion, useScroll, useTransform } from "motion/react";
import { useRef, useState } from "react";
import {
  CATALOGUE,
  DEFAULT_CATEGORIES,
  PANEL_CAP,
  categoryById,
  inCategory,
  itemCategory,
  tripCategories,
} from "../categories";
import { db, patch } from "../db";
import { importPhotos } from "../media";
import type { Item, Trip } from "../types";
import { Thumb, btnGhost, btnPrimary, input } from "./bits";
import { go } from "./hooks";
import {
  BottomSheet,
  CategoryGrid,
  CategoryIcon,
  EmptyState,
  Icon,
  LoadingState,
  PlanSheet,
  PreviewSheet,
  SavedCard,
  SavedRow,
  SaveSheet,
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
 * The round white button at the bottom right opens a small menu, as in the reference.
 */
export function PanelScreen({
  trip,
  pill,
  onPill,
  line,
  panels,
  menu,
  onSave,
}: {
  trip: Trip;
  pill: string;
  onPill: () => void;
  line: string;
  panels: Panel[];
  menu: MenuEntry[];
  /** The Save button at the top, beside the camera (Mahlet, 23 Dec). */
  onSave?: () => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pic = templatePicture(trip.id);
  const fileRef = useRef<HTMLInputElement>(null);
  const [adding, setAdding] = useState(false);
  async function addPicture(files: FileList | null) {
    if (!files?.length) return;
    setAdding(true);
    try {
      const sum = await importPhotos(trip, [files[0]]);
      if (sum.mediaIds[0])
        await patch("trips", trip.id, { coverMediaId: sum.mediaIds[0] });
    } finally {
      setAdding(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }
  // As the bands slide up over the picture, the picture dims behind them.
  const scroller = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ container: scroller });
  const picDim = useTransform(scrollYProgress, [0, 1], [1, 0.35]);
  const LINE_AREA = 92; // the question's strip, which overlaps the picture's bottom edge
  const BAR = 76; // our bottom bar
  return (
    <div
      ref={scroller}
      className="fixed inset-0 z-30 mx-auto max-w-md snap-y snap-proximity overflow-y-auto text-white [scrollbar-width:none]"
      style={{ background: "var(--sj-panel-top)", ["--s" as string]: "32vw" }}
    >
      {/* The pill stays at the top over both views. */}
      <div className="sticky top-0 z-30 h-0">
        <div className="flex items-center px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <button onClick={onPill} className="flex min-h-12 items-center">
            <span className="flex items-center gap-1 rounded-full px-3 py-1.5 text-[12.5px] font-medium bg-black/40 text-white shadow-[0_2px_10px_rgba(0,0,0,0.3)] ring-1 ring-white/30 backdrop-blur-md">
              <Icon icon={ArrowLeftIcon} size={13} weight="bold" /> {pill}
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
          style={{ opacity: picDim }}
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
        {/* A soft dark wash at the top so the back pill and buttons read on bright photos. */}
        <span className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/45 to-transparent" aria-hidden />
        <span
          className="absolute inset-x-0 bottom-0 h-64"
          style={{
            background:
              "linear-gradient(to bottom, transparent, var(--sj-panel-top))",
          }}
          aria-hidden
        />
        {/* The trip's latest saves sit over the bottom of the picture, above the question strip. */}
        <div className="absolute inset-x-0" style={{ bottom: LINE_AREA - 8 }}>
          <SavedRow tripId={trip.id} />
        </div>
        {onSave && (
          <button
            onClick={onSave}
            className="absolute right-14 top-[max(0.75rem,env(safe-area-inset-top))] grid h-12 w-12 place-items-center"
            aria-label="Save a link to this trip"
          >
            <span className="grid h-9 w-9 place-items-center rounded-full bg-black/40 text-white shadow-[0_2px_10px_rgba(0,0,0,0.3)] ring-1 ring-white/30 backdrop-blur-md">
              <Icon icon={BookmarkSimpleIcon} size={16} weight="regular" />
            </span>
          </button>
        )}
        <button
          onClick={() => fileRef.current?.click()}
          disabled={adding}
          className="absolute right-2 top-[max(0.75rem,env(safe-area-inset-top))] grid h-12 w-12 place-items-center"
          aria-label={
            adding ? "Adding your picture" : "Use my own picture for this place"
          }
        >
          <span className="grid h-9 w-9 place-items-center rounded-full bg-black/40 text-white shadow-[0_2px_10px_rgba(0,0,0,0.3)] ring-1 ring-white/30 backdrop-blur-md">
            <Icon icon={CameraIcon} size={16} weight="regular" />
          </span>
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => addPicture(e.target.files)}
        />
      </div>

      {/* Full-band view: the question strip, then the bands filling the rest of the height. */}
      <div
        className="relative z-10 flex min-h-dvh snap-start flex-col"
        style={{ marginTop: -LINE_AREA }}
      >
        <div
          className="flex shrink-0 items-end justify-center px-6 pb-3"
          style={{ height: LINE_AREA }}
        >
          <p className="text-center text-[13.5px] font-semibold">{line}</p>
        </div>
        <SlantedBands bands={panels} bottomPad={BAR} />
      </div>

      {/* Round white menu button, bottom right, as in the reference. */}
      <button
        onClick={() => setMenuOpen(true)}
        aria-label="Menu"
        className="fixed z-40 grid h-12 w-12 place-items-center rounded-full bg-white text-[#2B3A26] shadow-[0_4px_12px_-4px_rgba(0,0,0,0.5)]"
        style={{
          bottom: BAR + 16,
          right: "max(1rem, calc((100vw - 28rem) / 2 + 1rem))",
        }}
      >
        <Icon icon={ListIcon} size={22} weight="regular" />
      </button>
      <BottomSheet open={menuOpen} onOpenChange={setMenuOpen} title={pill}>
        <ul className="divide-y divide-ink/10">
          {menu.map((m) => (
            <li key={m.label}>
              <button
                className="flex min-h-12 w-full items-center text-left text-ink"
                onClick={() => {
                  setMenuOpen(false);
                  m.onClick();
                }}
              >
                {m.label}
              </button>
            </li>
          ))}
          <li>
            <button
              className="flex min-h-12 w-full items-center text-left text-ink"
              onClick={() => {
                setMenuOpen(false);
                fileRef.current?.click();
              }}
            >
              Use my own picture
            </button>
          </li>
        </ul>
      </BottomSheet>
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
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  return (
    <>
      <SaveSheet
        open={saving}
        onClose={() => setSaving(false)}
        tripId={trip.id}
      />
      <PanelScreen
        trip={trip}
        pill={placeName(trip)}
        onPill={() => go("trips")}
        line="What's it gonna be today?"
        onSave={() => setSaving(true)}
        menu={[
          { label: "Choose categories", onClick: () => setEditing(true) },
          { label: "Save a link", onClick: () => setSaving(true) },
          { label: "All saved ideas", onClick: () => go(`t/${trip.id}/plan`) },
          { label: "Map", onClick: () => go(`t/${trip.id}/map`) },
          { label: "Budget", onClick: () => go(`t/${trip.id}/budget`) },
          {
            label: "Trip settings",
            onClick: () => go(`t/${trip.id}/settings`),
          },
        ]}
        panels={cats.map((c) => ({
          key: c.id,
          label: c.label,
          icon: <CategoryIcon icon={c.icon} />,
          onClick: () => go(`t/${trip.id}/cat/${encodeURIComponent(c.id)}`),
        }))}
      />
      <BottomSheet
        open={editing}
        onOpenChange={setEditing}
        title="Categories for this trip"
      >
        <CategoryPicker
          value={trip.categories}
          onSave={async (ids) => {
            await patch("trips", trip.id, { categories: ids });
            setEditing(false);
          }}
        />
      </BottomSheet>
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
  const [saving, setSaving] = useState(false);
  return (
    <>
      <SaveSheet
        open={saving}
        onClose={() => setSaving(false)}
        tripId={trip.id}
      />
      <PanelScreen
        trip={trip}
        pill={placeName(trip)}
        onPill={() => go("trips/past")}
        line="What's it gonna be today?"
      onSave={() => setSaving(true)}
        menu={[
          { label: "Save a link", onClick: () => setSaving(true) },
          { label: "Overview", onClick: () => go(`t/${trip.id}/overview`) },
          { label: "Map", onClick: () => go(`t/${trip.id}/map`) },
          {
            label: "Trip settings",
            onClick: () => go(`t/${trip.id}/settings`),
          },
        ]}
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
