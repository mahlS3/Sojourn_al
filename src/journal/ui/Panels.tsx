"use client";

import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowLeft,
  Bed,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  Bus,
  Camera,
  Compass,
  Leaf,
  List,
  Moon,
  Plus,
  Settings,
  ShoppingBag,
  SlidersHorizontal,
  Store,
  Tag,
  Ticket,
  Trees,
  Utensils,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { CATALOGUE, DEFAULT_CATEGORIES, PANEL_CAP, categoryById, inCategory, itemCategory, tripCategories, type Category } from "../categories";
import { db, patch } from "../db";
import type { Item, Trip } from "../types";
import { Sheet, Thumb, btnGhost, btnPrimary, input } from "./bits";
import { go } from "./hooks";
import { placeName } from "./PlacesCarousel";

const ICONS: Record<string, LucideIcon> = {
  utensils: Utensils,
  compass: Compass,
  bed: Bed,
  camera: Camera,
  moon: Moon,
  trees: Trees,
  bag: ShoppingBag,
  store: Store,
  bus: Bus,
  ticket: Ticket,
  leaf: Leaf,
  tag: Tag,
};
export function CategoryIcon({ icon, size = 30 }: { icon: string; size?: number }) {
  const I = ICONS[icon] ?? Tag;
  return <I size={size} strokeWidth={1.4} aria-hidden />;
}

/** Olive (Mahlet, 22 Dec), as deep as the green reference. The shading comes from opacity: one deep
 *  olive, solid on the bottom band, each band going up a step more see-through over a light olive,
 *  so the shades lighten toward the top. The top band stops at 56% so white text still passes 4.5:1. */
function layer(alpha: number) {
  return `linear-gradient(rgb(from var(--sj-panel-deep) r g b / ${alpha.toFixed(3)}) 0 0), var(--sj-panel-light)`;
}
function bandAlpha(i: number, n: number) {
  const top = 0.56;
  return n === 1 ? 0.8 : top + ((1 - top) * i) / (n - 1);
}

export type Panel = { key: string; label: string; icon: ReactNode; onClick: () => void };

/**
 * After the green reference, matched as closely as we can: the whole screen in one colour family,
 * a small pill at the top, one short line, then full-width bands with parallel slanted edges rising
 * to the right, a small white outline icon over a small white label in the middle of each. Flat.
 */
export function PanelScreen({
  pill,
  onPill,
  line,
  panels,
  actions,
}: {
  pill: string;
  onPill: () => void;
  line: string;
  panels: Panel[];
  actions?: ReactNode;
}) {
  const n = panels.length;
  return (
    <div className="fixed inset-0 z-30 mx-auto flex max-w-md flex-col overflow-y-auto text-white" style={{ background: layer(0.88), ["--s" as string]: "min(30vw, 128px)" }}>
      <div className="flex items-center justify-between gap-2 px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <button onClick={onPill} className="flex min-h-12 items-center">
          <span className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-[13px] font-medium">
            <ArrowLeft size={14} aria-hidden /> {pill}
          </span>
        </button>
        <div className="flex items-center">{actions}</div>
      </div>
      <p className="px-6 pb-2 pt-3 text-center text-[15px] font-semibold">{line}</p>
      <nav aria-label={line} className="flex flex-1 flex-col">
        <ul className="flex flex-1 flex-col">
          {panels.map((p, i) => (
            <li
              key={p.key}
              className="relative flex flex-1"
              style={{
                zIndex: i + 1,
                marginTop: i === 0 ? 0 : "calc(-1 * var(--s))",
                minHeight: `calc(var(--s) + ${i === n - 1 ? 190 : 104}px)`,
              }}
            >
              <button
                onClick={p.onClick}
                className="flex w-full flex-col items-center justify-center gap-2 transition-[filter] active:brightness-110"
                style={{
                  background: layer(bandAlpha(i, n)),
                  // Parallel slants top and bottom, so the see-through layers never overlap.
                  clipPath: i === n - 1 ? "polygon(0 var(--s), 100% 0, 100% 100%, 0 100%)" : "polygon(0 var(--s), 100% 0, 100% calc(100% - var(--s)), 0 100%)",
                  paddingTop: "var(--s)",
                  paddingBottom: i === n - 1 ? 96 : 0,
                }}
              >
                {p.icon}
                <span className="text-[12.5px] tracking-wide">{p.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

const pillBtn = "grid h-12 w-12 place-items-center";
const pillIn = "grid h-8 w-8 place-items-center rounded-full bg-white/15";

function useTripItems(tripId: string) {
  return useLiveQuery(async () => (await db().items.where("tripId").equals(tripId).toArray()).filter((i) => !i.deleted), [tripId]);
}

/** A bucket-list place opens on its category panels. */
export function CategoryPanels({ trip }: { trip: Trip }) {
  const cats = tripCategories(trip);
  const [editing, setEditing] = useState(false);
  return (
    <>
      <PanelScreen
        pill={placeName(trip)}
        onPill={() => go("trips")}
        line="What's it going to be?"
        actions={
          <>
            <button onClick={() => go(`t/${trip.id}/plan`)} className={pillBtn} aria-label="All saved ideas">
              <span className={pillIn}><List size={16} /></span>
            </button>
            <button onClick={() => setEditing(true)} className={pillBtn} aria-label="Choose categories">
              <span className={pillIn}><SlidersHorizontal size={16} /></span>
            </button>
          </>
        }
        panels={cats.map((c) => ({
          key: c.id,
          label: c.label,
          icon: <CategoryIcon icon={c.icon} />,
          onClick: () => go(`t/${trip.id}/cat/${encodeURIComponent(c.id)}`),
        }))}
      />
      <Sheet open={editing} onClose={() => setEditing(false)} title="Categories for this trip">
        <CategoryPicker trip={trip} onDone={() => setEditing(false)} />
      </Sheet>
    </>
  );
}

/** Set up per trip: a default set comes ticked; people add or remove their own. */
export function CategoryPicker({ trip, onDone }: { trip: Trip; onDone?: () => void }) {
  const [picked, setPicked] = useState<string[]>(trip.categories?.length ? trip.categories : DEFAULT_CATEGORIES);
  const [custom, setCustom] = useState("");
  const customs = picked.filter((id) => id.startsWith("tag:"));
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">
        Each one becomes a panel. Up to {PANEL_CAP} fit on one screen; more scroll.
      </p>
      <ul className="grid grid-cols-2 gap-2">
        {[...CATALOGUE, ...customs.map(categoryById)].map((c) => {
          const on = picked.includes(c.id);
          return (
            <li key={c.id}>
              <button
                role="checkbox"
                aria-checked={on}
                onClick={() => toggle(c.id)}
                className={`flex min-h-12 w-full items-center gap-2 rounded-xl border px-3 text-left text-sm ${on ? "border-ink bg-ink text-paper" : "bg-card"}`}
                style={on ? undefined : { borderColor: "var(--sj-outline)" }}
              >
                <CategoryIcon icon={c.icon} size={18} />
                {c.label}
              </button>
            </li>
          );
        })}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const name = custom.trim().toLowerCase().slice(0, 24);
          if (name && !picked.includes(`tag:${name}`)) setPicked([...picked, `tag:${name}`]);
          setCustom("");
        }}
      >
        <input className={input} value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Your own, like street art" aria-label="Your own category" />
        <button className={btnGhost}>Add</button>
      </form>
      <button
        className={`${btnPrimary} w-full`}
        disabled={!picked.length}
        onClick={async () => {
          await patch("trips", trip.id, { categories: picked });
          onDone?.();
        }}
      >
        Save categories
      </button>
    </div>
  );
}

// ---- Saved cards for one category: a day-list like the first reference.

function useLongPress(onLong: () => void, ms = 450) {
  const timer = useRef<number | null>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);
  const clear = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  };
  return {
    fired,
    handlers: {
      onPointerDown: (e: React.PointerEvent) => {
        fired.current = false;
        start.current = { x: e.clientX, y: e.clientY };
        clear();
        timer.current = window.setTimeout(() => {
          fired.current = true;
          navigator.vibrate?.(10);
          onLong();
        }, ms);
      },
      onPointerMove: (e: React.PointerEvent) => {
        if (start.current && Math.hypot(e.clientX - start.current.x, e.clientY - start.current.y) > 10) clear();
      },
      onPointerUp: clear,
      onPointerCancel: clear,
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    },
  };
}

function ItemPicture({ item, className }: { item: Item; className: string }) {
  const own = useLiveQuery(
    async () => (await db().mediaLinks.where("targetId").equals(item.id).toArray()).find((l) => !l.deleted)?.mediaId ?? null,
    [item.id],
  );
  if (own) return <Thumb mediaId={own} className={className} />;
  if (item.preview?.image)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={item.preview.image} alt="" referrerPolicy="no-referrer" className={`object-cover ${className}`} draggable={false} />;
  return <span className={`grid place-items-center bg-ink/5 font-serif text-xl ${className}`}>{item.title.slice(0, 1)}</span>;
}

function SavedCard({ trip, item, cat, placeLabel, onPreview }: { trip: Trip; item: Item; cat: Category | null; placeLabel: string; onPreview: () => void }) {
  const { fired, handlers } = useLongPress(onPreview);
  const planned = item.status === "planned";
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="w-12 shrink-0 text-right text-xs font-medium text-muted">{item.roughDay ? `Day ${item.roughDay}` : ""}</span>
      <button
        {...handlers}
        onClick={() => {
          if (fired.current) return;
          go(`t/${trip.id}/i/${item.id}`);
        }}
        className="flex min-h-14 min-w-0 flex-1 select-none items-center gap-3 text-left [-webkit-touch-callout:none]"
        aria-label={`${item.title}. Tap to open, press and hold to preview.`}
      >
        <ItemPicture item={item} className="h-14 w-14 shrink-0 rounded-xl" />
        <span className="min-w-0">
          <span className="block truncate font-serif text-lg leading-snug">{item.title}</span>
          <span className="flex items-center gap-2 text-xs text-muted">
            {cat && (
              <span className="rounded-full border px-2 py-0.5 text-[11px] text-ink" style={{ borderColor: "var(--sj-outline)" }}>
                {cat.label}
              </span>
            )}
            <span className="truncate">{placeLabel}</span>
          </span>
        </span>
      </button>
      <button
        onClick={() => patch("items", item.id, { status: planned ? "idea" : "planned" })}
        aria-pressed={planned}
        aria-label={planned ? `Planned: ${item.title}. Tap to undo.` : `Mark ${item.title} as planned`}
        className="grid h-12 w-12 shrink-0 place-items-center rounded-full hover:bg-ink/5"
      >
        {planned ? <BookmarkCheck size={20} fill="currentColor" /> : <Bookmark size={20} />}
      </button>
    </li>
  );
}

export function CategoryList({ trip, catId, onAdd }: { trip: Trip; catId: string; onAdd: () => void }) {
  const cats = tripCategories(trip);
  const cat = cats.find((c) => c.id === catId) ?? categoryById(catId);
  const items = useTripItems(trip.id);
  const places = useLiveQuery(async () => new Map((await db().places.toArray()).map((p) => [p.id, p.name])), []);
  const [peek, setPeek] = useState<Item | null>(null);
  const list = items?.filter((i) => inCategory(i, cat, cats)).sort((a, b) => (a.roughDay ?? 99) - (b.roughDay ?? 99) || b.createdAt - a.createdAt);
  const where = (i: Item) => (i.placeId && places?.get(i.placeId)) || i.preview?.siteName || "";

  return (
    <div>
      <button onClick={() => go(`t/${trip.id}/panels`, true)} className="mb-2 flex min-h-12 items-center gap-1.5 text-sm text-muted">
        <ArrowLeft size={16} /> All categories
      </button>
      <h2 className="mb-1 flex items-center gap-2 font-serif text-3xl">
        <CategoryIcon icon={cat.icon} size={24} /> {cat.label}
      </h2>
      <p className="mb-3 text-sm text-muted">{placeName(trip)}</p>
      {list === undefined ? (
        <div role="status" className="space-y-3">
          {[0, 1, 2].map((k) => (
            <div key={k} className="h-14 animate-pulse rounded-xl bg-ink/5 motion-reduce:animate-none" />
          ))}
          <span className="sr-only">Loading</span>
        </div>
      ) : list.length === 0 ? (
        <div className="rounded-2xl border bg-card p-6 text-center shadow-[0_6px_18px_-10px_rgba(23,43,70,0.35)]" style={{ borderColor: "var(--sj-outline)" }}>
          <p className="font-serif text-2xl">Nothing in {cat.label} yet</p>
          <p className="mx-auto mt-2 max-w-xs text-sm text-muted">
            Save a post from Instagram or TikTok, a map link or a note, and tag it {cat.label.toLowerCase()} to see it here.
          </p>
          <button className={`${btnPrimary} mt-5`} onClick={onAdd}>
            <Plus size={18} /> Add something
          </button>
        </div>
      ) : (
        <ul className="divide-y divide-ink/10">
          {list.map((i) => (
            <SavedCard key={i.id} trip={trip} item={i} cat={itemCategory(i, cats)} placeLabel={where(i)} onPreview={() => setPeek(i)} />
          ))}
        </ul>
      )}
      <Sheet open={!!peek} onClose={() => setPeek(null)} title={peek?.title ?? "Preview"}>
        {peek && (
          <div className="space-y-3">
            <ItemPicture item={peek} className="aspect-[4/3] w-full rounded-2xl" />
            <p className="text-sm text-muted">{[itemCategory(peek, cats)?.label, where(peek), peek.roughDay ? `Day ${peek.roughDay}` : ""].filter(Boolean).join(" · ")}</p>
            {peek.note && <p className="line-clamp-4 text-sm">{peek.note}</p>}
            <button className={`${btnPrimary} w-full`} onClick={() => go(`t/${trip.id}/i/${peek.id}`)}>
              Open
            </button>
          </div>
        )}
      </Sheet>
    </div>
  );
}

// ---- A trip with dates opens on the same slanted panels: its main parts, wired to what already works.

export function TripPanels({ trip, firstDay }: { trip: Trip; firstDay: string | null }) {
  const icon = (I: LucideIcon) => <I size={30} strokeWidth={1.4} aria-hidden />;
  return (
    <PanelScreen
      pill={placeName(trip)}
      onPill={() => go("trips/past")}
      line="Where to today?"
      actions={
        <button onClick={() => go(`t/${trip.id}/settings`)} className={pillBtn} aria-label="Trip settings">
          <span className={pillIn}><Settings size={16} /></span>
        </button>
      }
      panels={[
        { key: "itinerary", label: "Itinerary", icon: icon(Compass), onClick: () => go(firstDay ? `t/${trip.id}/d/${firstDay}` : `t/${trip.id}/inbox`) },
        { key: "food", label: "Food", icon: icon(Utensils), onClick: () => go(`t/${trip.id}/cat/food`) },
        { key: "budget", label: "Budget", icon: icon(Wallet), onClick: () => go(`t/${trip.id}/budget`) },
        { key: "journal", label: "Journal and gallery", icon: icon(BookOpen), onClick: () => go(`t/${trip.id}/journal`) },
        { key: "bookings", label: "Bookings and documents", icon: icon(Ticket), onClick: () => go(`t/${trip.id}/bookings`) },
      ]}
    />
  );
}
