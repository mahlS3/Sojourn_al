"use client";

import { useRef } from "react";
import { useLongPress } from "use-long-press";
import type { Item } from "../../types";
import { CategoryChip } from "./CategoryChip";
import { Icon } from "./Icon";
import { BookmarkSimpleIcon } from "./icons";
import { ItemPicture } from "./ItemPicture";

/**
 * One row of the saved list, after the day-list reference: rough day on the left, square picture,
 * name, category tag and place, bookmark on the right. Tap opens, press and hold previews
 * (use-long-press). No sideways slide, per the UX guide.
 */
export function SavedCard({
  item,
  category,
  place,
  onOpen,
  onPreview,
  onToggleSaved,
}: {
  item: Item;
  category?: string | null;
  place?: string;
  onOpen: () => void;
  onPreview: () => void;
  onToggleSaved: () => void;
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
        {...bind()}
        onClick={() => {
          if (!previewed.current) onOpen();
        }}
        onContextMenu={(e) => e.preventDefault()}
        className="flex min-h-14 min-w-0 flex-1 select-none items-center gap-3 text-left [-webkit-touch-callout:none]"
        aria-label={`${item.title}. Tap to open, press and hold to preview.`}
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
        aria-label={
          planned
            ? `Planned: ${item.title}. Tap to move it or take it off the plan.`
            : `Add ${item.title} to the plan`
        }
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
