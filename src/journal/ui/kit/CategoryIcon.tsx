"use client";

import type { Icon as PhosphorIcon, IconWeight } from "@phosphor-icons/react";
import {
  BedIcon,
  BinocularsIcon,
  BusIcon,
  CameraIcon,
  CompassIcon,
  FilesIcon,
  ForkKnifeIcon,
  LeafIcon,
  MapPinIcon,
  MapTrifoldIcon,
  MartiniIcon,
  NotebookIcon,
  PathIcon,
  ShoppingBagIcon,
  StorefrontIcon,
  TagIcon,
  TicketIcon,
  TreeIcon,
  WalletIcon,
} from "./icons";

/** Names stored with categories and panels, mapped to Phosphor icons. */
const ICONS: Record<string, PhosphorIcon> = {
  utensils: ForkKnifeIcon,
  compass: CompassIcon,
  bed: BedIcon,
  camera: CameraIcon,
  spots: MapPinIcon,
  sights: BinocularsIcon,
  moon: MartiniIcon,
  trees: TreeIcon,
  bag: ShoppingBagIcon,
  store: StorefrontIcon,
  bus: BusIcon,
  ticket: TicketIcon,
  leaf: LeafIcon,
  tag: TagIcon,
  wallet: WalletIcon,
  journal: NotebookIcon,
  documents: FilesIcon,
  route: PathIcon,
  map: MapTrifoldIcon,
};

/** Thin outline icon, as on the green reference's bands. Use weight "light" in small UI. */
export function CategoryIcon({ icon, size = 30, weight = "thin" }: { icon: string; size?: number; weight?: IconWeight }) {
  const I = ICONS[icon] ?? TagIcon;
  return <I size={size} weight={weight} aria-hidden />;
}
