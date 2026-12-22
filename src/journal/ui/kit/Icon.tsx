"use client";

import type { Icon as PhosphorIcon, IconWeight } from "@phosphor-icons/react";

/** Phosphor icons (library picks, 22 Dec): thin weight on the panels, light for small UI. */
export function Icon({ icon: I, size = 24, weight = "light", className, label }: { icon: PhosphorIcon; size?: number; weight?: IconWeight; className?: string; label?: string }) {
  return <I size={size} weight={weight} className={className} aria-hidden={label ? undefined : true} aria-label={label} />;
}
