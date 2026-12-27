"use client";

import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import type { ItemStatus, ItemType } from "../types";
import { useBlobUrl } from "./hooks";

export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[88vh] w-full max-w-md overflow-y-auto rounded-t-2xl bg-paper p-5 pb-8 shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-serif text-2xl">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-2 hover:bg-ink/5">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const btn =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium transition active:scale-[0.98] disabled:opacity-50";
export const btnPrimary = `${btn} bg-[var(--sj-accent)] text-[var(--sj-accent-fg)] hover:brightness-95`;
export const btnGhost = `${btn} border border-ink/15 bg-card/70 hover:bg-card`;
export const input =
  "w-full rounded-xl border border-ink/15 bg-card px-3 py-2.5 text-base outline-none focus:border-ink/40 focus:ring-2 focus:ring-ink/10";
export const label = "mb-1 block text-xs font-semibold uppercase tracking-wide text-muted";

export const STATUS_LABEL: Record<ItemStatus, string> = {
  idea: "Idea",
  planned: "Planned",
  booked: "Booked",
  needs_confirming: "Needs confirming",
  done: "Done",
  skipped: "Skipped",
};

export const TYPE_LABEL: Record<ItemType, string> = {
  place: "Place",
  food: "Food",
  stay: "Stay",
  transport: "Transport",
  activity: "Activity",
  booking: "Booking",
  note: "Note",
  link: "Link",
};

/** Friendly names for "what is it?", in the order people pick them. */
export const KIND_LABEL: [ItemType, string][] = [
  ["activity", "Thing to do"],
  ["food", "Food"],
  ["place", "Place to go"],
  ["stay", "Stay"],
  ["transport", "Getting there"],
  ["booking", "Booking"],
  ["note", "Note"],
  ["link", "Just saved"],
];

export const TYPE_EMOJI: Record<ItemType, string> = {
  place: "📍",
  food: "🍜",
  stay: "🛏️",
  transport: "🚆",
  activity: "🧭",
  booking: "🎟️",
  note: "✏️",
  link: "🔗",
};

export function StatusPill({ status }: { status: ItemStatus }) {
  const tone =
    status === "needs_confirming"
      ? "bg-accent/10 text-accent border-accent/30"
      : status === "booked"
        ? "bg-ink/5 text-ink border-ink/20"
        : status === "done"
          ? "bg-card text-muted border-ink/15"
          : status === "skipped"
            ? "bg-ink/5 text-muted border-ink/10 line-through"
            : "bg-card/80 text-muted border-ink/10";
  return <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${tone}`}>{STATUS_LABEL[status]}</span>;
}

export function Thumb({
  mediaId,
  className = "",
  size = "thumb",
  alt = "",
}: {
  mediaId: string;
  className?: string;
  size?: "thumb" | "preview";
  alt?: string;
}) {
  const url = useBlobUrl(mediaId, size);
  return url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={alt} className={`object-cover ${className}`} draggable={false} />
  ) : (
    <div className={`animate-pulse bg-ink/10 ${className}`} />
  );
}

export function money(n: number | null | undefined, currency: string) {
  if (n == null) return "";
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
  } catch {
    return `${n} ${currency}`;
  }
}
