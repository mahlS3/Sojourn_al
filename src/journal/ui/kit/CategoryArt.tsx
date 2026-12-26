"use client";

import type { Icon as PhosphorIcon, IconWeight } from "@phosphor-icons/react";
import {
  BankIcon,
  BedIcon,
  CameraIcon,
  ConfettiIcon,
  ForkKnifeIcon,
  MartiniIcon,
  MaskHappyIcon,
  MountainsIcon,
  PersonSimpleHikeIcon,
  ShoppingBagIcon,
  StorefrontIcon,
  TrainIcon,
} from "@phosphor-icons/react";
import { CategoryIcon } from "./CategoryIcon";

/**
 * The drawing on each category card (Mahlet, 23 Dec: line drawings, option A, in dark olive). Phosphor's
 * duotone weight gives a thin outline with a soft fill, from the icon set the app already uses.
 * Categories of the user's own fall back to their usual icon in the same style.
 */
const ART: Record<string, PhosphorIcon> = {
  food: ForkKnifeIcon,
  activities: PersonSimpleHikeIcon,
  stays: BedIcon,
  spots: CameraIcon,
  landmarks: BankIcon,
  culture: MaskHappyIcon,
  nightlife: MartiniIcon,
  nature: MountainsIcon,
  shopping: ShoppingBagIcon,
  markets: StorefrontIcon,
  daytrips: TrainIcon,
  events: ConfettiIcon,
};

export function CategoryArt({
  id,
  icon,
  size = 40,
  color = "var(--sj-olive)",
  weight = "duotone",
}: {
  id: string;
  icon: string;
  size?: number;
  color?: string;
  weight?: IconWeight;
}) {
  const I = ART[id];
  return (
    <span style={{ color }} className="block" aria-hidden>
      {I ? (
        <I size={size} weight={weight} />
      ) : (
        <CategoryIcon icon={icon} size={size} weight={weight} />
      )}
    </span>
  );
}
