"use client";

import { BottomSheet } from "./BottomSheet";
import type { Item } from "../../types";
import { btnGhost, btnPrimary } from "../bits";
import { ItemPicture } from "./ItemPicture";

/** The long-press preview: a smaller version of the real item, with Open (Animate UI Drawer via BottomSheet). */
export function PreviewSheet({
  item,
  meta,
  onOpen,
  onPlan,
  onClose,
}: {
  item: Item | null;
  meta?: string;
  onOpen: () => void;
  /** Saved to plan: opens the day-and-time sheet. */
  onPlan?: () => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet
      open={!!item}
      onOpenChange={(o) => !o && onClose()}
      title={item?.title ?? ""}
      description={item ? `Preview of ${item.title}` : undefined}
    >
      {item && (
        <>
          <div className="space-y-3">
            <ItemPicture
              item={item}
              className="aspect-[4/3] w-full rounded-2xl"
            />
            {meta && <p className="text-sm text-muted">{meta}</p>}
            {item.note && <p className="line-clamp-4 text-sm">{item.note}</p>}
            <div className="flex gap-3">
              {onPlan && (
                <button className={`${btnGhost} flex-1`} onClick={onPlan}>
                  {item.dayId || item.roughDay
                    ? "Move on the plan"
                    : "Add to plan"}
                </button>
              )}
              <button className={`${btnPrimary} flex-1`} onClick={onOpen}>
                Open
              </button>
            </div>
          </div>
        </>
      )}
    </BottomSheet>
  );
}
