"use client";

import { useRef, type MouseEvent } from "react";
import { useLongPress } from "use-long-press";
import type { Item } from "../../types";
import { CategoryChip } from "./CategoryChip";
import { Icon } from "./Icon";
import { BookmarkSimpleIcon } from "./icons";
import { ItemPicture } from "./ItemPicture";

/**
 * One saved place. Two looks:
 * - "row" (category pages): the day-list reference, rough day on the left, square picture, name,
 *   category tag and place, bookmark on the right.
 * - "card" (the Saved list, 26 Dec mockup frame 8): a white card nearly full width, 56px rounded
 *   picture, serif name, a "place · category" line, mauve bookmark on the right. An unsorted save
 *   shows a small "Pick a category" chip instead of the category.
 * Tap opens, press and hold previews (use-long-press). No sideways slide, per the UX guide.
 */
export function SavedCard({
  item,
  category,
  place,
  onOpen,
  onPreview,
  onToggleSaved,
  look = "row",
  onPickCategory,
  name,
}: {
  item: Item;
  /** Card look: the name to show (the place's name); defaults to the item's title. */
  name?: string;
  category?: string | null;
  place?: string;
  onOpen: () => void;
  onPreview: () => void;
  onToggleSaved: () => void;
  look?: "row" | "card";
  /** Card look: shown as a "Pick a category" chip when the save has no category. */
  onPickCategory?: () => void;
}) {
  // A press that turned into a preview should not also open the item on release.
  const previewed = useRef(false);
  const bind = useLongPress(
    () => {
      previewed.current = true;
      navigator.vibrate?.(10);
      onPreview();
    },
    {
      threshold: 450,
      cancelOnMovement: 10,
      onStart: () => (previewed.current = false),
    },
  );
  const planned = item.status === "planned";
  const openProps = {
    ...bind(),
    onClick: () => {
      if (!previewed.current) onOpen();
    },
    onContextMenu: (e: MouseEvent) => e.preventDefault(),
    "aria-label": `${(look === "card" && name) || item.title}. Tap to open, press and hold to preview.`,
  };
  const bookmarkLabel = planned
    ? `Planned: ${item.title}. Tap to move it or take it off the plan.`
    : `Add ${item.title} to the plan`;

  if (look === "card")
    return (
      <li
        className="relative mb-2 flex items-center gap-2.5 rounded-2xl bg-white p-2 shadow-[0_4px_14px_-12px_rgba(23,43,70,0.45)]"
        style={{ border: "1px solid #E3DED4" }}
      >
        {/* The whole card opens (a stretched button under the content); the chip and the
            bookmark sit above it as their own buttons. */}
        <button
          {...openProps}
          className="absolute inset-0 select-none rounded-2xl [-webkit-touch-callout:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sj-olive)]"
        />
        <ItemPicture item={item} className="pointer-events-none relative h-14 w-14 shrink-0 rounded-xl" />
        <div className="pointer-events-none min-w-0 flex-1">
          <p className="truncate font-serif text-base leading-snug">{name ?? item.title}</p>
          {(place || category) && (
            <p className="truncate text-xs" style={{ color: "var(--sj-trips-fg-soft)" }}>
              {[place, category].filter(Boolean).join(" · ")}
            </p>
          )}
          {!category && onPickCategory && (
            <button
              onClick={onPickCategory}
              className="pointer-events-auto relative z-10 mt-1 rounded-full border border-dashed px-2 py-0.5 text-[11px] font-semibold before:absolute before:-inset-x-1 before:-inset-y-2.5 before:content-['']"
              style={{ borderColor: "var(--sj-olive)", color: "var(--sj-olive)", background: "#F3F0E8" }}
              aria-label={`Pick a category for ${name ?? item.title}`}
            >
              Pick a category
            </button>
          )}
        </div>
        <button
          onClick={onToggleSaved}
          aria-pressed={planned}
          aria-label={bookmarkLabel}
          className="relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#8C5A72] hover:bg-ink/5"
        >
          <Icon icon={BookmarkSimpleIcon} size={20} weight={planned ? "fill" : "regular"} />
        </button>
      </li>
    );

  return (
    <li className="group relative flex items-center gap-3 py-2.5">
      {/* A thin line joins the pictures down the list, as in the day-list reference. */}
      <span
        aria-hidden
        className="absolute bottom-0 top-0 w-px bg-ink/15 group-first:top-1/2 group-last:bottom-1/2"
        style={{ left: "calc(3rem + 0.75rem + 1.75rem)" }}
      />
      <span className="w-12 shrink-0 text-right text-xs font-medium text-muted">
        {item.roughDay ? `Day ${item.roughDay}` : ""}
      </span>
      <button
        {...openProps}
        className="flex min-h-14 min-w-0 flex-1 select-none items-center gap-3 text-left [-webkit-touch-callout:none]"
      >
        <ItemPicture
          item={item}
          className="relative h-14 w-14 shrink-0 rounded-xl ring-4 ring-paper"
        />
        <span className="min-w-0">
          <span className="block truncate font-serif text-lg leading-snug">
            {item.title}
          </span>
          <span className="flex items-center gap-2 text-xs text-muted">
            {category && <CategoryChip label={category} />}
            {place && <span className="truncate">{place}</span>}
          </span>
        </span>
      </button>
      <button
        onClick={onToggleSaved}
        aria-pressed={planned}
        aria-label={bookmarkLabel}
        className="grid h-12 w-12 shrink-0 place-items-center rounded-full hover:bg-ink/5"
      >
        <Icon
          icon={BookmarkSimpleIcon}
          size={22}
          weight={planned ? "fill" : "light"}
        />
      </button>
    </li>
  );
}
