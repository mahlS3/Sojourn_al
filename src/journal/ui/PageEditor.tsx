"use client";

import { ImageSquareIcon, LayoutIcon, PaletteIcon, StickerIcon, TextTIcon } from "@phosphor-icons/react";
import { useLiveQuery } from "dexie-react-hooks";
import { motion, useDragControls, useMotionValue } from "motion/react";
import { useRef, useState } from "react";
import { db } from "../db";
import {
  LAYOUTS,
  PAGE_COLOURS,
  clearBox,
  layoutById,
  pageFor,
  pageKey,
  putPhoto,
  savePage,
  switchLayout,
  templateById,
  type PageLayout,
} from "../journal-pages";
import type { Day, JournalPage, Trip } from "../types";
import { Thumb } from "./bits";
import { go } from "./hooks";
import { BackPill, BottomSheet } from "./kit";
import { placeName } from "./PlacesCarousel";

type Sheet = null | "layout" | "colours" | "stickers";

/**
 * The layout editor (26 Dec mockup frame 3b): the template's page as photo boxes and a caption line.
 * Drag a photo from the tray into a box, or tap a box to pick one. Every change saves on the trip.
 * Dragging uses Motion's drag with drag controls on one floating copy of the photo, so the tray can
 * keep scrolling sideways; a photo starts to drag once it is pulled up out of the tray.
 */
export default function PageEditor({ trip, days, date }: { trip: Trip; days: Day[]; date?: string }) {
  const day = date ? (days.find((d) => d.date === date) ?? null) : null;
  const key = pageKey(day?.id);
  const page = pageFor(trip, key);
  const layout = layoutById(page.layout);
  const template = templateById(trip.journalTemplate);
  const photos = useLiveQuery(
    async () =>
      (day ? await db().media.where("dayId").equals(day.id).toArray() : await db().media.where("tripId").equals(trip.id).toArray())
        .filter((m) => !m.deleted && !m.deviceOnly && m.kind !== "scan")
        .sort((a, b) => (a.capturedLocal ?? "").localeCompare(b.capturedLocal ?? "") || a.createdAt - b.createdAt)
        .map((m) => m.id),
    [trip.id, day?.id],
  );
  const known = new Set(photos ?? []);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [pickFor, setPickFor] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const caption = useRef<HTMLInputElement>(null);
  // Typing stays in a draft so a fast typist never loses a letter while the save catches up.
  const [draft, setDraft] = useState<string | null>(null);
  const set = (p: JournalPage) => void savePage(trip.id, key, p);
  const back = () => go(`t/${trip.id}/journal`);

  // Drag from the tray: one floating copy follows the finger, and the box under it takes the photo.
  const controls = useDragControls();
  const gx = useMotionValue(0);
  const gy = useMotionValue(0);
  const press = useRef<{ x: number; y: number; id: string } | null>(null);
  const dragged = useRef(false);
  const boxAt = (p: { x: number; y: number }) =>
    (document.elementFromPoint(p.x - window.scrollX, p.y - window.scrollY)?.closest("[data-box]") as HTMLElement | null)?.dataset.box ?? null;

  function onTrayMove(e: React.PointerEvent) {
    const s = press.current;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    // A mouse drags any way; a finger pulls up, so a sideways swipe still scrolls the tray.
    const pulled = e.pointerType === "mouse" ? Math.hypot(dx, dy) > 6 : -dy > 8 && Math.abs(dy) > Math.abs(dx);
    if (!pulled) return;
    press.current = null;
    dragged.current = true;
    setDragging(s.id);
    controls.start(e, { snapToCursor: true });
  }

  function fillFirstEmpty(id: string) {
    const free = layout.boxes.find((b) => !page.photos[b] || !known.has(page.photos[b]));
    if (free) set(putPhoto(page, free, id));
  }

  const filled = (b: string) => (page.photos[b] && known.has(page.photos[b]) ? page.photos[b] : null);
  const kicker = [
    template.id === "custom" ? "My page" : template.label,
    placeName(trip),
    day ? `Day ${String(days.indexOf(day) + 1).padStart(2, "0")}` : null,
  ]
    .filter(Boolean)
    .join(" · ")
    .toUpperCase();

  return (
    <div className="min-h-dvh" style={{ background: "#EAE5DB", color: "var(--sj-trips-fg)" }}>
      <div className="mx-auto max-w-md pb-32">
        <header className="flex items-center justify-between px-3 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <BackPill label="Journal" onClick={back} />
          <button type="button" onClick={back} className="min-h-12 px-3 text-[15px] font-semibold text-[var(--sj-olive)]">
            Done
          </button>
        </header>

        <div className="mx-4 mt-1 rounded-md p-3 shadow-[0_10px_24px_-14px_rgba(0,0,0,0.5)]" style={{ background: page.colour ?? PAGE_COLOURS[0] }}>
          <p className="mb-2 text-[10px] tracking-[0.2em] text-[#776D59]">{kicker}</p>
          <div className="grid gap-1.5" style={{ gridTemplateAreas: layout.areas, gridTemplateColumns: layout.columns, gridTemplateRows: layout.rows }}>
            {layout.boxes.map((b, i) => {
              const m = filled(b);
              return (
                <button
                  key={b}
                  type="button"
                  data-box={b}
                  onClick={() => setPickFor(b)}
                  style={{ gridArea: b }}
                  aria-label={m ? `Photo box ${i + 1}. Change the photo` : `Empty photo box ${i + 1}. Pick a photo`}
                  className={`relative min-h-14 overflow-hidden rounded-[4px] ${m ? "" : "grid place-items-center content-center gap-1 border-[1.5px] border-dashed border-[#B9AE98] bg-[#F3EDE1] text-[#8A806C]"} ${hover === b ? "ring-[3px] ring-[var(--sj-olive)]" : ""}`}
                >
                  {m ? (
                    <Thumb mediaId={m} size="preview" className="absolute inset-0 h-full w-full" />
                  ) : (
                    <>
                      <ImageSquareIcon size={18} weight="light" aria-hidden />
                      <span className="text-[10px]">{i === 0 ? "Tap to add a photo" : "Add"}</span>
                    </>
                  )}
                </button>
              );
            })}
            <input
              ref={caption}
              value={draft ?? page.caption}
              onChange={(e) => {
                setDraft(e.target.value);
                set({ ...page, caption: e.target.value });
              }}
              onBlur={() => setDraft(null)}
              placeholder="Add a line about it"
              aria-label="Caption"
              style={{ gridArea: "t" }}
              className="min-h-11 w-full bg-transparent py-1 font-serif text-[15px] outline-none placeholder:text-[#9A917F]"
            />
          </div>
        </div>

        <p className="mx-4 mb-1.5 mt-4 text-[10px] tracking-[0.12em] text-[var(--sj-trips-fg-soft)]">YOUR PHOTOS · DRAG ONE INTO A BOX</p>
        {photos && photos.length === 0 ? (
          <p className="mx-4 text-sm text-[var(--sj-trips-fg-soft)]">
            {day ? "No photos on this day yet. Add some from the journal." : "No photos on this trip yet. Add some to a day in the journal."}
          </p>
        ) : (
          <ul className="flex gap-1.5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Your photos">
            {(photos ?? []).map((id) => (
              <li key={id} className="shrink-0">
                <button
                  type="button"
                  aria-label="Put this photo in the first empty box"
                  style={{ touchAction: "pan-x" }}
                  className={`block h-[58px] w-[58px] overflow-hidden rounded-[10px] ${dragging === id ? "opacity-40" : ""}`}
                  onPointerDown={(e) => {
                    dragged.current = false;
                    press.current = { x: e.clientX, y: e.clientY, id };
                  }}
                  onPointerMove={onTrayMove}
                  onPointerUp={() => (press.current = null)}
                  onPointerCancel={() => (press.current = null)}
                  onClick={() => {
                    if (dragged.current) dragged.current = false;
                    else fillFirstEmpty(id);
                  }}
                >
                  <Thumb mediaId={id} className="h-full w-full" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* The floating copy that follows the finger while dragging. */}
      <motion.div
        aria-hidden
        drag
        dragControls={controls}
        dragListener={false}
        dragMomentum={false}
        style={{ x: gx, y: gy, opacity: dragging ? 1 : 0 }}
        onDrag={(_, info) => setHover(boxAt(info.point))}
        onDragEnd={(_, info) => {
          const b = boxAt(info.point);
          if (b && dragging) set(putPhoto(page, b, dragging));
          setDragging(null);
          setHover(null);
          gx.set(0);
          gy.set(0);
        }}
        className="pointer-events-none fixed left-0 top-0 z-50 h-16 w-16 overflow-hidden rounded-xl shadow-[0_14px_30px_-10px_rgba(0,0,0,0.6)] ring-2 ring-white"
      >
        {dragging && <Thumb mediaId={dragging} className="h-full w-full" />}
      </motion.div>

      <nav
        aria-label="Page tools"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-[calc(28rem-1.5rem)] justify-around rounded-[18px] bg-white p-1 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.4)]"
      >
        <Tool icon={<LayoutIcon size={22} weight="light" />} label="Layout" onClick={() => setSheet("layout")} />
        <Tool icon={<TextTIcon size={22} weight="light" />} label="Text" onClick={() => caption.current?.focus()} />
        <Tool icon={<StickerIcon size={22} weight="light" />} label="Stickers" onClick={() => setSheet("stickers")} />
        <Tool icon={<PaletteIcon size={22} weight="light" />} label="Colours" onClick={() => setSheet("colours")} />
      </nav>

      <BottomSheet open={!!pickFor} onOpenChange={(o) => !o && setPickFor(null)} title="Pick a photo" linen>
        {photos && photos.length > 0 ? (
          <ul className="grid grid-cols-4 gap-1.5">
            {photos.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  aria-label="Use this photo"
                  aria-pressed={!!pickFor && page.photos[pickFor] === id}
                  className={`block aspect-square w-full overflow-hidden rounded-lg ${pickFor && page.photos[pickFor] === id ? "ring-[3px] ring-[var(--sj-olive)]" : ""}`}
                  onClick={() => {
                    if (pickFor) set(putPhoto(page, pickFor, id));
                    setPickFor(null);
                  }}
                >
                  <Thumb mediaId={id} className="h-full w-full" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[var(--sj-trips-fg-soft)]">No photos yet. Add some to a day in the journal.</p>
        )}
        {pickFor && filled(pickFor) && (
          <button
            type="button"
            className="mt-4 min-h-12 w-full rounded-full border border-[var(--sj-outline)] text-sm font-medium"
            onClick={() => {
              set(clearBox(page, pickFor));
              setPickFor(null);
            }}
          >
            Take the photo out
          </button>
        )}
      </BottomSheet>

      <BottomSheet open={sheet === "layout"} onOpenChange={(o) => !o && setSheet(null)} title="Layout" linen>
        <ul className="grid grid-cols-2 gap-3">
          {LAYOUTS.map((l) => (
            <li key={l.id}>
              <button
                type="button"
                aria-pressed={l.id === layout.id}
                onClick={() => {
                  set(switchLayout(page, l.id));
                  setSheet(null);
                }}
                className={`block w-full rounded-xl bg-white p-2 text-left ${l.id === layout.id ? "ring-[3px] ring-[var(--sj-olive)]" : "ring-1 ring-[var(--sj-outline)]/40"}`}
              >
                <LayoutPreview layout={l} />
                <span className="mt-1.5 block text-[13px] font-semibold">{l.label}</span>
              </button>
            </li>
          ))}
        </ul>
      </BottomSheet>

      <BottomSheet open={sheet === "colours"} onOpenChange={(o) => !o && setSheet(null)} title="Page colour" linen>
        <ul className="flex gap-3">
          {PAGE_COLOURS.map((c, i) => (
            <li key={c}>
              <button
                type="button"
                aria-label={["Cream", "White", "Sage", "Blush"][i]}
                aria-pressed={(page.colour ?? PAGE_COLOURS[0]) === c}
                onClick={() => set({ ...page, colour: c })}
                className={`h-14 w-14 rounded-full border border-[var(--sj-outline)] ${(page.colour ?? PAGE_COLOURS[0]) === c ? "ring-[3px] ring-[var(--sj-olive)] ring-offset-2" : ""}`}
                style={{ background: c }}
              />
            </li>
          ))}
        </ul>
      </BottomSheet>

      <BottomSheet open={sheet === "stickers"} onOpenChange={(o) => !o && setSheet(null)} title="Stickers" linen>
        <p className="text-sm text-[var(--sj-trips-fg-soft)]">Coming soon.</p>
      </BottomSheet>
    </div>
  );
}

function Tool({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex min-h-14 min-w-16 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px]">
      <span aria-hidden>{icon}</span>
      {label}
    </button>
  );
}

/** A small drawing of a layout's boxes, for the Layout picker. */
function LayoutPreview({ layout }: { layout: PageLayout }) {
  // Shrink the row heights; the caption becomes a thin line.
  const rows = layout.rows.replace(/(\d+)px/g, (_, n) => `${Math.round(Number(n) / 4)}px`).replace("auto", "6px");
  return (
    <span className="grid gap-[3px]" style={{ gridTemplateAreas: layout.areas, gridTemplateColumns: layout.columns, gridTemplateRows: rows }} aria-hidden>
      {layout.boxes.map((b) => (
        <span key={b} className="rounded-[2px] bg-[#D9D2C2]" style={{ gridArea: b }} />
      ))}
      <span className="self-center rounded-full bg-[#B9AE98]" style={{ gridArea: "t", height: 2 }} />
    </span>
  );
}
