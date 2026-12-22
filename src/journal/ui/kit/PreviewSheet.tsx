"use client";

import { BottomSheet } from "./BottomSheet";
import type { Item } from "../../types";
import { btnPrimary } from "../bits";
import { ItemPicture } from "./ItemPicture";

/** The long-press preview: a smaller version of the real item, with Open (Animate UI Drawer via BottomSheet). */
export function PreviewSheet({
  item,
  meta,
  onOpen,
  onClose,
}: {
  item: Item | null;
  meta?: string;
  onOpen: () => void;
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
            <button className={`${btnPrimary} w-full`} onClick={onOpen}>
              Open
            </button>
          </div>
        </>
      )}
    </BottomSheet>
  );
}
