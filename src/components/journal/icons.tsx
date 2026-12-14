"use client";

import { BedIcon, ForkKnifeIcon, LinkIcon, MapPinIcon, NotePencilIcon, SparkleIcon, TicketIcon, TrainSimpleIcon, type Icon } from "@phosphor-icons/react";
import type { ItemStatus, ItemType } from "@/lib/journal/types";

export const TYPE_ICON: Record<ItemType, Icon> = {
  place: MapPinIcon,
  food: ForkKnifeIcon,
  stay: BedIcon,
  transport: TrainSimpleIcon,
  activity: SparkleIcon,
  booking: TicketIcon,
  note: NotePencilIcon,
  link: LinkIcon,
};

export const STATUS_STYLE: Record<ItemStatus, string> = {
  idea: "bg-ink/5 text-muted",
  planned: "bg-navy/10 text-navy",
  booked: "bg-emerald-600/10 text-emerald-800",
  needs_confirming: "bg-accent text-cream",
  done: "bg-mustard/25 text-ink",
  skipped: "bg-ink/5 text-muted line-through",
};
