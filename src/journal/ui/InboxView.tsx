"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { ExternalLink } from "lucide-react";
import { db, patch, remove } from "../db";
import { prettyDate } from "../time";
import type { Day, Trip } from "../types";
import { StatusPill, TYPE_EMOJI } from "./bits";
import { go } from "./hooks";

/** Ideas and saved links that don't have a day yet. */
export default function InboxView({ trip, days }: { trip: Trip; days: Day[] }) {
  const items = useLiveQuery(
    async () =>
      (await db().items.where("tripId").equals(trip.id).toArray())
        .filter((i) => !i.deleted && !i.dayId)
        .sort((a, b) => b.createdAt - a.createdAt),
    [trip.id],
  );
  if (!items) return null;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="hidden font-serif text-3xl lg:block">Inbox</h1>
        <p className="text-sm text-muted">Ideas and saved links. Give each one a day when you know where it fits.</p>
      </div>
      {items.length === 0 && (
        <p className="rounded-2xl border border-dashed border-ink/20 p-6 text-center text-muted">
          Nothing waiting. Paste an Instagram, TikTok or Google Maps link with the + button.
        </p>
      )}
      <ul className="space-y-3">
        {items.map((it) => (
          <li key={it.id} className="rounded-2xl border border-ink/10 bg-card/80 p-3">
            <button className="flex w-full items-start gap-3 text-left" onClick={() => go(`t/${trip.id}/i/${it.id}`)}>
              {it.preview?.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={it.preview.image} alt="" referrerPolicy="no-referrer" className="h-14 w-14 shrink-0 rounded-lg object-cover" />
              ) : (
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-ink/5 text-2xl">{TYPE_EMOJI[it.type]}</span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block font-medium leading-snug">{it.title}</span>
                {it.preview?.title && it.preview.title !== it.title && (
                  <span className="line-clamp-2 block text-sm text-muted">{it.preview.title}</span>
                )}
                <span className="mt-1 inline-block">
                  <StatusPill status={it.status} />
                </span>
              </span>
              {it.url && <ExternalLink size={14} className="mt-1 shrink-0 text-muted" />}
            </button>
            <div className="mt-3 flex items-center gap-2">
              <select
                aria-label={`Day for ${it.title}`}
                className="min-w-0 flex-1 rounded-full border border-ink/15 bg-card px-3 py-1.5 text-sm"
                value=""
                onChange={(e) => e.target.value && patch("items", it.id, { dayId: e.target.value, status: it.status === "idea" ? "planned" : it.status })}
              >
                <option value="">Move to a day…</option>
                {days.map((d, i) => (
                  <option key={d.id} value={d.id}>
                    Day {i + 1} · {prettyDate(d.date)}
                  </option>
                ))}
              </select>
              <button className="rounded-full px-3 py-1.5 text-sm text-muted hover:bg-ink/5" onClick={() => remove("items", it.id)}>
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
