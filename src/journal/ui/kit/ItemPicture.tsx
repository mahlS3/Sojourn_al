"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../../db";
import type { Item } from "../../types";
import { Thumb } from "../bits";

/** An item's own photo, else its link preview picture, else its first letter. */
export function ItemPicture({ item, className }: { item: Item; className: string }) {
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
