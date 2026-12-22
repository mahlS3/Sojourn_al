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
  Menu,
  Moon,
  Plus,
  ShoppingBag,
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
import { importPhotos } from "../media";
import { PHOTOS } from "./WelcomeStack";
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
export function CategoryIcon({ icon, size = 28 }: { icon: string; size?: number }) {
  const I = ICONS[icon] ?? Tag;
  return <I size={size} strokeWidth={1.3} aria-hidden />;
}

/** The green reference's own colours, sampled from it (Mahlet: "match it one to one"). Kept in
 *  globals.css so the palette can be swapped. More than four bands blend between these stops. */
const STOPS = ["--sj-panel-1", "--sj-panel-2", "--sj-panel-3", "--sj-panel-4"];
function tone(i: number, n: number) {
  if (n === STOPS.length) return `var(${STOPS[i]})`;
  const pos = n === 1 ? 0 : (i * (STOPS.length - 1)) / (n - 1);
  const lo = Math.floor(pos);
  const hi = Math.min(lo + 1, STOPS.length - 1);
  const mix = Math.round((pos - lo) * 100);
  return mix === 0 ? `var(${STOPS[lo]})` : `color-mix(in srgb, var(${STOPS[lo]}) ${100 - mix}%, var(${STOPS[hi]}) ${mix}%)`;
}

/** Template pictures until the traveller adds their own. Same ones as the welcome screen. */
export function templatePicture(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const p = PHOTOS[h % PHOTOS.length];
  return { url: `https://images.unsplash.com/${p.id}?w=900&q=75&auto=format&fit=crop`, alt: p.alt };
}

export type Panel = { key: string; label: string; icon: ReactNode; onClick: () => void };
export type MenuEntry = { label: string; onClick: () => void };

/**
 * Both green reference screens, matched as closely as we can:
 * 1. It opens on a big picture of the place (the trip's own, or a template), the short question
 *    sitting just above the bands, and the first band with its icon peeking in at the bottom.
 * 2. Scrolling down slides the slanted bands up until they fill the whole screen: a plain green
 *    top with the small pill and the question, then full-width bands with parallel edges rising to
 *    the right, each with a thin white icon over a small white label. Flat colours, no shadows.
 * The round white button at the bottom right opens a small menu, as in the reference.
 */
export function PanelScreen({
  trip,
  pill,
  onPill,
  line,
  panels,
  menu,
}: {
  trip: Trip;
  pill: string;
  onPill: () => void;
  line: string;
  panels: Panel[];
  menu: MenuEntry[];
}) {
  const n = panels.length;
  const [menuOpen, setMenuOpen] = useState(false);
  const pic = templatePicture(trip.id);
  const fileRef = useRef<HTMLInputElement>(null);
  const [adding, setAdding] = useState(false);
  async function addPicture(files: FileList | null) {
    if (!files?.length) return;
    setAdding(true);
    try {
      const sum = await importPhotos(trip, [files[0]]);
      if (sum.mediaIds[0]) await patch("trips", trip.id, { coverMediaId: sum.mediaIds[0] });
    } finally {
      setAdding(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }
  const LINE_AREA = 92; // the question's strip, which overlaps the picture's bottom edge
  const BAR = 76; // our bottom bar
  return (
    <div
      className="fixed inset-0 z-30 mx-auto max-w-md snap-y snap-proximity overflow-y-auto text-white [scrollbar-width:none]"
      style={{ background: "var(--sj-panel-top)", ["--s" as string]: "32vw" }}
    >
      {/* The pill stays at the top over both views. */}
      <div className="sticky top-0 z-30 h-0">
        <div className="flex items-center px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <button onClick={onPill} className="flex min-h-12 items-center">
            <span className="flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-[12.5px] font-medium backdrop-blur-sm">
              <ArrowLeft size={13} aria-hidden /> {pill}
            </span>
          </button>
        </div>
      </div>

      {/* Picture view */}
      <div className="relative snap-start overflow-hidden" style={{ height: `calc(100dvh - var(--s) - ${BAR + 124}px)` }}>
        {trip.coverMediaId ? (
          <Thumb mediaId={trip.coverMediaId} size="preview" className="h-full w-full" alt={pill} />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={pic.url} alt={pic.alt} className="h-full w-full object-cover" draggable={false} />
        )}
        <span className="absolute inset-x-0 bottom-0 h-40" style={{ background: "linear-gradient(to bottom, transparent, var(--sj-panel-top))" }} aria-hidden />
        <button onClick={() => fileRef.current?.click()} disabled={adding} className="absolute right-2 top-[max(0.75rem,env(safe-area-inset-top))] grid h-12 w-12 place-items-center" aria-label={adding ? "Adding your picture" : "Use my own picture for this place"}>
          <span className="grid h-8 w-8 place-items-center rounded-full bg-white/20 backdrop-blur-sm">
            <Camera size={15} />
          </span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => addPicture(e.target.files)} />
      </div>

      {/* Full-band view: the question strip, then the bands filling the rest of the height. */}
      <div className="relative z-10 flex min-h-dvh snap-start flex-col" style={{ marginTop: -LINE_AREA }}>
        <div className="flex shrink-0 items-end justify-center px-6 pb-3" style={{ height: LINE_AREA }}>
          <p className="text-center text-[13.5px] font-semibold">{line}</p>
        </div>
        <ul className="flex flex-1 flex-col">
          {panels.map((p, i) => (
            <li
              key={p.key}
              className="relative flex flex-1"
              style={{
                zIndex: i + 1,
                marginTop: i === 0 ? 0 : "calc(-1 * var(--s))",
                minHeight: `calc(var(--s) + ${i === n - 1 ? 96 + BAR : 96}px)`,
              }}
            >
              <button
                onClick={p.onClick}
                className="flex w-full flex-col items-center justify-center gap-1.5 active:brightness-110"
                style={{
                  background: tone(i, n),
                  clipPath: "polygon(0 var(--s), 100% 0, 100% 100%, 0 100%)",
                  paddingTop: "var(--s)",
                  paddingBottom: i === n - 1 ? BAR : 0,
                }}
              >
                {p.icon}
                <span className="text-[11.5px] tracking-wide">{p.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* Round white menu button, bottom right, as in the reference. */}
      <button
        onClick={() => setMenuOpen(true)}
        aria-label="Menu"
        className="fixed z-40 grid h-12 w-12 place-items-center rounded-full bg-white text-[#2B3A26] shadow-[0_4px_12px_-4px_rgba(0,0,0,0.5)]"
        style={{ bottom: BAR + 16, right: "max(1rem, calc((100vw - 28rem) / 2 + 1rem))" }}
      >
        <Menu size={20} />
      </button>
      <Sheet open={menuOpen} onClose={() => setMenuOpen(false)} title={pill}>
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
      </Sheet>
    </div>
  );
}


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
        trip={trip}
        pill={placeName(trip)}
        onPill={() => go("trips")}
        line="What's it gonna be today?"
        menu={[
          { label: "Choose categories", onClick: () => setEditing(true) },
          { label: "All saved ideas", onClick: () => go(`t/${trip.id}/plan`) },
          { label: "Map", onClick: () => go(`t/${trip.id}/map`) },
          { label: "Trip settings", onClick: () => go(`t/${trip.id}/settings`) },
        ]}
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
  const icon = (I: LucideIcon) => <I size={28} strokeWidth={1.3} aria-hidden />;
  return (
    <PanelScreen
      trip={trip}
      pill={placeName(trip)}
      onPill={() => go("trips/past")}
      line="What's it gonna be today?"
      menu={[
        { label: "Overview", onClick: () => go(`t/${trip.id}/overview`) },
        { label: "Map", onClick: () => go(`t/${trip.id}/map`) },
        { label: "Trip settings", onClick: () => go(`t/${trip.id}/settings`) },
      ]}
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
