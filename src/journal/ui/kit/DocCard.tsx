"use client";

import type { Icon as PhosphorIcon } from "@phosphor-icons/react";
import {
  AirplaneTiltIcon,
  BedIcon,
  BoatIcon,
  BusIcon,
  CarIcon,
  FileTextIcon,
  FirstAidKitIcon,
  IdentificationCardIcon,
  MapTrifoldIcon,
  ShieldCheckIcon,
  TicketIcon,
  TrainIcon,
  UserCircleIcon,
} from "@phosphor-icons/react";
import type { ReactNode } from "react";
import type { BookingKind, DocKind } from "../../types";

const DOC_ART: Record<DocKind, PhosphorIcon> = {
  ticket: TicketIcon,
  booking: FileTextIcon,
  visa: ShieldCheckIcon,
  passport: IdentificationCardIcon,
  insurance: FirstAidKitIcon,
  other: FileTextIcon,
};

const BOOKING_ART: Record<BookingKind, PhosphorIcon> = {
  flight: AirplaneTiltIcon,
  stay: BedIcon,
  train: TrainIcon,
  bus: BusIcon,
  ferry: BoatIcon,
  car: CarIcon,
  tour: MapTrifoldIcon,
  event: TicketIcon,
  other: FileTextIcon,
};

/** The olive line drawing in a soft square, as in the documents mockup (24 Dec). */
export function DocIcon({ doc, booking }: { doc?: DocKind; booking?: BookingKind }) {
  const I = booking ? BOOKING_ART[booking] : DOC_ART[doc ?? "other"];
  return (
    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[color-mix(in_oklab,var(--sj-olive)_10%,white)]">
      <I size={24} weight="duotone" color="var(--sj-olive)" aria-hidden />
    </span>
  );
}

/** "Mine" tag on a personal document shown inside a trip. */
export function MineTag() {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[color-mix(in_oklab,var(--sj-olive)_10%,white)] px-2.5 py-1 text-xs font-medium text-[var(--sj-olive)]">
      <UserCircleIcon size={14} weight="duotone" aria-hidden /> Mine
    </span>
  );
}

/** One document row: icon, serif name, one quiet line, and an optional tag or button on the right. */
export function DocCard({
  icon,
  title,
  sub,
  right,
  onOpen,
  children,
}: {
  icon: ReactNode;
  title: string;
  sub?: string | null;
  right?: ReactNode;
  onOpen?: () => void;
  children?: ReactNode;
}) {
  return (
    <li className="rounded-2xl border border-[var(--sj-outline)] bg-white p-3 shadow-[0_6px_18px_-12px_rgba(23,43,70,0.35)]">
      <div className="flex items-center gap-3">
        {icon}
        <button type="button" className="min-w-0 flex-1 text-left" onClick={onOpen} disabled={!onOpen}>
          <span className="block truncate font-serif text-lg leading-snug text-[var(--sj-trips-fg)]">{title}</span>
          {sub && <span className="block truncate text-sm text-[var(--sj-trips-fg-soft)]">{sub}</span>}
        </button>
        {right}
      </div>
      {children}
    </li>
  );
}
