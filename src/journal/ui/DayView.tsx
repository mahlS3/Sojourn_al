"use client";

import { BookmarkSimpleIcon } from "@phosphor-icons/react";
import { ItemPicture } from "./kit/ItemPicture";
import { AddFromSaved } from "./kit/AddFromSaved";
import { PlanSheet } from "./kit/PlanSheet";
import { BookmarksSimpleIcon } from "@phosphor-icons/react";

import { useLiveQuery } from "dexie-react-hooks";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Lock,
  LockOpen,
  Map as MapIcon,
  Share2,
  Star,
} from "lucide-react";
import { Fragment, useRef, useState } from "react";
import { db, patch, save, uuid } from "../db";
import { drawShareCard, shareCard } from "../share-card";
import { prettyDate, timeOf } from "../time";
import { addItem, OWNER } from "../trip";
import type { Cost, Day, Item, Media, Place, Review, Trip } from "../types";
import { googleMapsRoute, groupNearby, legBetween } from "../geo";
import {
  Sheet,
  StatusPill,
  Thumb,
  btnGhost,
  btnPrimary,
  input,
  money,
} from "./bits";
import { go, usePlaces } from "./hooks";
import { HoursChip } from "./kit/PlaceHours";
import { Stars } from "./kit/Stars";

type DayData = {
  items: Item[];
  media: Media[];
  photosByItem: Map<string, Media[]>;
  loose: Media[];
  reviews: Map<string, Review>;
  costs: Cost[];
};

export function useDayData(day: Day): DayData | undefined {
  return useLiveQuery(async () => {
    const d = db();
    const items = (
      await d.items.where("dayId").equals(day.id).toArray()
    ).filter((i) => !i.deleted);
    const media = (
      await d.media.where("dayId").equals(day.id).toArray()
    ).filter((m) => !m.deleted && !m.deviceOnly);
    const links = (
      await d.mediaLinks.where("tripId").equals(day.tripId).toArray()
    ).filter((l) => !l.deleted);
    const itemIds = new Set(items.map((i) => i.id));
    const mediaById = new Map(media.map((m) => [m.id, m]));
    const photosByItem = new Map<string, Media[]>();
    const onItem = new Set<string>();
    for (const l of links) {
      if (l.targetType !== "item" || !itemIds.has(l.targetId)) continue;
      const m = mediaById.get(l.mediaId) ?? (await d.media.get(l.mediaId));
      if (!m || m.deleted || m.deviceOnly) continue;
      onItem.add(m.id);
      photosByItem.set(l.targetId, [
        ...(photosByItem.get(l.targetId) ?? []),
        m,
      ]);
    }
    const loose = media.filter((m) => !onItem.has(m.id));
    const reviews = new Map(
      (await d.reviews.where("tripId").equals(day.tripId).toArray())
        .filter((r) => !r.deleted && itemIds.has(r.itemId))
        .map((r) => [r.itemId, r]),
    );
    const costs = (
      await d.costs.where("tripId").equals(day.tripId).toArray()
    ).filter(
      (c) =>
        !c.deleted &&
        ((c.itemId && itemIds.has(c.itemId)) ||
          (!c.itemId && c.dayId === day.id)),
    );
    return { items, media, photosByItem, loose, reviews, costs };
  }, [day.id, day.tripId]);
}

const byTime = (a: { t: string | null }, b: { t: string | null }) =>
  (a.t ?? "99:99").localeCompare(b.t ?? "99:99");

export default function DayView({
  trip,
  day,
  dayNumber,
  onPrev,
  onNext,
}: {
  trip: Trip;
  day: Day;
  dayNumber: number;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  const data = useDayData(day);
  const places = usePlaces(trip.id);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const [quick, setQuick] = useState("");
  const [extraOpen, setExtraOpen] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [planning, setPlanning] = useState<Item | null>(null);

  if (!data) return null;
  const { items, photosByItem, loose, reviews, costs } = data;

  const alerts = items.filter(
    (i) =>
      i.status === "needs_confirming" ||
      (i.hardTime && !i.hardTimeChecked && i.status !== "skipped"),
  );

  type Entry =
    | { t: string | null; kind: "item"; item: Item }
    | { t: string | null; kind: "photos"; media: Media[] };
  const entries: Entry[] = items.map((item) => ({
    t: item.startTime,
    kind: "item" as const,
    item,
  }));
  // Loose photos grouped by the hour they were taken
  const groups = new Map<string, Media[]>();
  for (const m of loose) {
    const k =
      m.hasTime && m.capturedLocal
        ? timeOf(m.capturedLocal).slice(0, 2) + ":00"
        : "";
    groups.set(k, [...(groups.get(k) ?? []), m]);
  }
  for (const [k, media] of groups)
    entries.push({
      t: k || null,
      kind: "photos",
      media: media.sort((a, b) =>
        (a.capturedLocal ?? "").localeCompare(b.capturedLocal ?? ""),
      ),
    });
  entries.sort(byTime);

  // Stops near each other, so the day can go area by area.
  const located = items
    .filter((i) => i.status !== "skipped" && i.placeId)
    .map((i) => ({ item: i, place: places.get(i.placeId!) }))
    .filter((x) => x.place && x.place.lat != null && x.place.lng != null)
    .map((x) => ({
      item: x.item,
      name: x.place!.name,
      lat: x.place!.lat!,
      lng: x.place!.lng!,
    }));
  const nearby = groupNearby(located);

  // The day's route in timeline order, for the leg lines and Google Maps.
  const spotOf = (item: Item) => {
    if (item.status === "skipped" || !item.placeId) return null;
    const p = places.get(item.placeId);
    return p && p.lat != null && p.lng != null
      ? { lat: p.lat, lng: p.lng }
      : null;
  };
  const routeStops = entries.flatMap((e) =>
    e.kind === "item" ? [spotOf(e.item)].filter((x) => x !== null) : [],
  );
  const allShort = routeStops.every(
    (s, i) => i === 0 || legBetween(routeStops[i - 1], s).walk,
  );
  const mapsUrl = googleMapsRoute(routeStops, allShort);
  const legs = new Map<string, string>();
  let prevSpot: { lat: number; lng: number } | null = null;
  for (const e of entries) {
    if (e.kind !== "item") continue;
    const here = spotOf(e.item);
    if (here && prevSpot) legs.set(e.item.id, legBetween(prevSpot, here).label);
    if (here) prevSpot = here;
  }

  const planned = costs.reduce((s, c) => s + (c.plannedAmount ?? 0), 0);
  const spent = costs.reduce((s, c) => s + (c.actualAmount ?? 0), 0);

  async function quickAdd(e: React.FormEvent) {
    e.preventDefault();
    const text = quick.trim();
    if (!text) return;
    // "17:00 Last boat" sets the time
    const m = /^(\d{1,2})[:.](\d{2})\s+(.+)$/.exec(text);
    await addItem(trip.id, day.id, {
      title: m ? m[3] : text,
      startTime: m ? `${m[1].padStart(2, "0")}:${m[2]}` : null,
      status: "planned",
    });
    setQuick("");
  }

  async function share() {
    setSharing(true);
    try {
      const all = [
        ...items.flatMap((i) => photosByItem.get(i.id) ?? []),
        ...loose,
      ];
      const starred = all.filter((m) => m.starred);
      const pick = [...starred, ...all.filter((m) => !m.starred)]
        .slice(0, 4)
        .map((m) => m.id);
      const placeNames = [
        ...new Set(
          items
            .filter((i) => i.status !== "skipped")
            .map((i) => (i.placeId ? places.get(i.placeId)?.name : null))
            .filter(Boolean),
        ),
      ] as string[];
      const blob = await drawShareCard({
        tripTitle: trip.title,
        dayNumber,
        date: day.date,
        title: day.title,
        threeWords: day.threeWords,
        places: placeNames,
        mediaIds: pick,
      });
      await shareCard(
        blob,
        `sojournal-${trip.title.toLowerCase().replace(/\W+/g, "-")}-day-${dayNumber}.png`,
        `${trip.title}, day ${dayNumber}`,
      );
    } finally {
      setSharing(false);
    }
  }

  return (
    <div
      onTouchStart={(e) =>
        (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })
      }
      onTouchEnd={(e) => {
        const s = touch.current;
        touch.current = null;
        if (!s) return;
        const dx = e.changedTouches[0].clientX - s.x;
        const dy = e.changedTouches[0].clientY - s.y;
        if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5)
          (dx < 0 ? onNext : onPrev)?.();
      }}
    >
      <div className="mb-4 flex items-end justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Day {String(dayNumber).padStart(2, "0")} · {prettyDate(day.date)}
          </p>
          <input
            className="w-full bg-transparent font-serif text-[1.55rem] tracking-tight outline-none placeholder:text-ink/30"
            value={day.title}
            placeholder="Name this day"
            onChange={(e) => patch("days", day.id, { title: e.target.value })}
          />
        </div>
        <div className="hidden shrink-0 gap-1 lg:flex">
          <button
            className="rounded-full p-2 hover:bg-ink/5 disabled:opacity-30"
            onClick={onPrev}
            disabled={!onPrev}
            aria-label="Previous day"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            className="rounded-full p-2 hover:bg-ink/5 disabled:opacity-30"
            onClick={onNext}
            disabled={!onNext}
            aria-label="Next day"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      {alerts.length > 0 && (
        <section className="mb-4 space-y-2" aria-label="Needs attention">
          {alerts.map((i) => (
            <div
              key={i.id}
              className="flex items-center gap-3 rounded-xl border border-accent/30 bg-accent/5 p-3 text-ink"
            >
              <AlertTriangle size={18} className="shrink-0" />
              <button
                className="min-w-0 flex-1 text-left text-sm"
                onClick={() => go(`t/${trip.id}/i/${i.id}`)}
              >
                <span className="font-semibold">{i.title}</span>
                {i.startTime ? ` ${i.startTime}` : ""}
                {i.status === "needs_confirming"
                  ? ", needs confirming"
                  : ", time unchecked"}
              </button>
              <button
                className="shrink-0 rounded-full border border-accent/40 bg-card px-3 py-1 text-xs font-medium"
                onClick={() =>
                  patch("items", i.id, {
                    ...(i.hardTime ? { hardTimeChecked: true } : {}),
                    ...(i.status === "needs_confirming"
                      ? { status: "booked" as const }
                      : {}),
                  })
                }
              >
                <Check size={12} className="mr-1 inline" />
                {i.status === "needs_confirming" ? "Confirmed" : "Checked"}
              </button>
            </div>
          ))}
        </section>
      )}

      {entries.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-ink/20 p-6 text-center text-muted">
          Nothing here yet. Tap + to add photos, a link or a note, or plan
          something below.
        </p>
      ) : (
        <ol className="relative">
          {entries.map((e, idx) =>
            e.kind === "item" ? (
              <Fragment key={e.item.id}>
                {legs.has(e.item.id) && (
                  <li className="relative -my-1 flex gap-3 text-[11px] text-muted">
                    <span className="w-11 shrink-0" />
                    <span className="w-14 shrink-0" />
                    <span>↓ {legs.get(e.item.id)}</span>
                  </li>
                )}
                <ItemRow
                  trip={trip}
                  item={e.item}
                  place={
                    e.item.placeId ? places.get(e.item.placeId) : undefined
                  }
                  photos={photosByItem.get(e.item.id) ?? []}
                  review={reviews.get(e.item.id)}
                  cost={costs.find((c) => c.itemId === e.item.id)}
                  date={day.date}
                />
              </Fragment>
            ) : (
              <li key={`p${idx}`} className="relative flex gap-3 py-3">
                <span className="w-11 shrink-0 pt-0.5 text-right text-[11px] font-medium tabular-nums text-muted">
                  {e.t ?? ""}
                </span>
                <span className="relative flex w-14 shrink-0 justify-center" aria-hidden>
                  <span className="absolute inset-y-[-12px] left-1/2 w-px -translate-x-1/2 bg-[var(--sj-accent)]/50" />
                  <span className="relative mt-1 h-2.5 w-2.5 rounded-full border border-[var(--sj-accent)] bg-[var(--sj-trips-bg)]" />
                </span>
                <div className="grid min-w-0 flex-1 grid-cols-3 gap-1.5">
                  {e.media.map((m) => (
                    <PhotoTile key={m.id} media={m} />
                  ))}
                </div>
              </li>
            ),
          )}
        </ol>
      )}

      {/* Saves move both ways (Mahlet, 23 Dec): fetch one into this day from here. */}
      <AddFromSavedButton onClick={() => setFetching(true)} />
      <AddFromSaved
        trip={trip}
        open={fetching}
        dayLabel={`Day ${dayNumber}`}
        onClose={() => setFetching(false)}
        onPick={(i) => {
          setFetching(false);
          setPlanning(i);
        }}
      />
      <PlanSheet
        trip={trip}
        item={planning}
        preset={{ dayId: day.id }}
        onClose={() => setPlanning(null)}
      />

      {mapsUrl && (
        <a
          href={mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={`${btnGhost} mt-4 w-full`}
        >
          <MapIcon size={16} /> Open today&apos;s route in Google Maps
        </a>
      )}

      <form onSubmit={quickAdd} className="mt-6 flex gap-2">
        <input
          className={input}
          value={quick}
          onChange={(e) => setQuick(e.target.value)}
          placeholder="Quick add: 17:00 Last boat"
          aria-label="Quick add an item to this day"
        />
        <button className={btnPrimary} type="submit">
          Add
        </button>
      </form>

      <section className="mt-6 rounded-2xl border border-ink/10 bg-card/70 p-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted">
            Planned {money(planned, trip.currency) || "–"}
          </span>
          <span className="font-medium">
            Spent {money(spent, trip.currency) || "–"}
          </span>
        </div>
        {costs.filter((c) => !c.itemId).length > 0 && (
          <ul className="mt-2 space-y-1 text-sm">
            {costs
              .filter((c) => !c.itemId)
              .map((c) => (
                <li key={c.id} className="flex justify-between text-muted">
                  <span>{c.note || "Extra"}</span>
                  <span>{money(c.actualAmount, c.currency)}</span>
                </li>
              ))}
          </ul>
        )}
        <button
          className="mt-2 text-sm text-accent underline-offset-2 hover:underline"
          onClick={() => setExtraOpen(true)}
        >
          + Add an extra
        </button>
      </section>

      <section className="mt-6">
        <label
          className="mb-1 block font-hand text-xl text-muted"
          htmlFor="three"
        >
          today in three words
        </label>
        <input
          id="three"
          className="w-full border-b border-ink/20 bg-transparent py-2 font-serif text-xl italic outline-none focus:border-ink/50"
          value={day.threeWords}
          onChange={(e) =>
            patch("days", day.id, { threeWords: e.target.value })
          }
          placeholder="stranded, salty, laughing"
        />
      </section>

      {nearby.length > 0 && located.length > 2 && (
        <section
          className="mt-6 space-y-2 rounded-2xl border border-ink/10 bg-card/70 p-4"
          aria-label="Close together"
        >
          <p className="font-medium">Close together</p>
          <p className="text-sm text-muted">
            These stops are near each other, so you can do them in one go, in
            this order.
          </p>
          {nearby.map((g, n) => (
            <p key={n} className="text-sm">
              {g.stops.map((s) => s.item.title).join(" → ")}
              <span className="text-muted">
                {" "}
                · about{" "}
                {g.walkM < 1000
                  ? `${Math.round(g.walkM / 50) * 50} m`
                  : `${(g.walkM / 1000).toFixed(1)} km`}{" "}
                on foot
              </span>
            </p>
          ))}
        </section>
      )}

      <button
        className={`${btnGhost} mt-6 w-full`}
        onClick={share}
        disabled={sharing}
      >
        <Share2 size={16} /> {sharing ? "Making the card…" : "Share this day"}
      </button>

      <ExtraSheet
        open={extraOpen}
        onClose={() => setExtraOpen(false)}
        trip={trip}
        day={day}
      />
    </div>
  );
}

function PhotoTile({ media }: { media: Media }) {
  return (
    <div className="relative">
      <Thumb mediaId={media.id} className="aspect-square w-full rounded-md" />
      <button
        aria-label={media.starred ? "Unstar photo" : "Star photo"}
        className="absolute right-0.5 top-0.5 rounded-full bg-black/30 p-1 text-white"
        onClick={() => patch("media", media.id, { starred: !media.starred })}
      >
        <Star size={12} fill={media.starred ? "currentColor" : "none"} />
      </button>
      <button
        aria-label={
          media.private
            ? "Only me. Tap to share this photo"
            : "Shared. Tap to keep this photo to me"
        }
        aria-pressed={!!media.private}
        className={`absolute bottom-0.5 right-0.5 rounded-full p-1 text-white ${media.private ? "bg-accent" : "bg-black/30"}`}
        onClick={() => patch("media", media.id, { private: !media.private })}
      >
        {media.private ? <Lock size={12} /> : <LockOpen size={12} />}
      </button>
    </div>
  );
}

export function ItemRow({
  trip,
  item,
  place,
  photos,
  review,
  cost,
  date,
}: {
  trip: Trip;
  item: Item;
  place?: Place;
  photos: Media[];
  review?: Review;
  cost?: Cost;
  /** The day's date, so the row can say if the place is closed then. */
  date?: string | null;
}) {
  const flagged =
    item.status === "needs_confirming" ||
    (item.hardTime && !item.hardTimeChecked);
  // Mahlet's calendar picture (23 Dec): time on the left, a rounded photo, a thin line joining the
  // photos down the day, the name in serif with the place under it, a bookmark on the right.
  return (
    <li
      className={`relative flex items-stretch gap-3 ${item.status === "skipped" ? "opacity-50" : ""}`}
    >
      <span className="w-11 shrink-0 pt-5 text-right text-[11px] font-medium tabular-nums text-muted">
        {item.startTime ?? ""}
        {item.endTime && (
          <span className="block text-[11px] font-normal">{item.endTime}</span>
        )}
      </span>
      <span className="relative flex w-14 shrink-0 flex-col items-center">
        <span
          className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-[var(--sj-accent)]/50"
          aria-hidden
        />
        <span className="relative my-3">
          {photos[0] ? (
            <Thumb
              mediaId={photos[0].id}
              className="h-14 w-14 rounded-2xl shadow-sm"
            />
          ) : (
            <ItemPicture
              item={item}
              className="h-14 w-14 rounded-2xl bg-white shadow-sm"
            />
          )}
          {flagged && (
            <span
              className="absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-paper bg-accent"
              aria-label="Needs checking"
            />
          )}
        </span>
      </span>
      <button
        onClick={() => go(`t/${trip.id}/i/${item.id}`)}
        className="min-w-0 flex-1 border-b border-ink/10 py-3.5 text-left"
      >
        <p className="font-serif text-[15px] leading-snug">{item.title}</p>
        {place &&
          place.name.trim().toLowerCase() !==
            item.title.trim().toLowerCase() && (
            <p className="mt-0.5 truncate text-[13px] text-muted">{place.name}</p>
          )}
        {date && place && (
          <div className="mt-1.5">
            <HoursChip place={place} date={date} time={item.startTime} country={trip.destination?.countryCode} />
          </div>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
          {item.status !== "planned" && item.status !== "done" && (
            <StatusPill status={item.status} />
          )}
          {item.hardTime && (
            <span
              className={`inline-flex items-center gap-1 ${item.hardTimeChecked ? "" : "text-accent"}`}
            >
              <Clock size={12} />{" "}
              {item.hardTimeChecked ? "time checked" : "hard time"}
            </span>
          )}
          {!!review?.rating && <Stars value={review.rating} size={11} />}
          {review?.verdict && (
            <span>
              {review.verdict === "go_back"
                ? "★ go back"
                : review.verdict === "avoid"
                  ? "avoid"
                  : "fine"}
            </span>
          )}
          {cost && (cost.actualAmount ?? cost.plannedAmount) != null && (
            <span>
              {money(cost.actualAmount ?? cost.plannedAmount, cost.currency)}
            </span>
          )}
          {photos.length > 1 && <span>{photos.length} photos</span>}
        </div>
      </button>
      <span
        className="flex items-start pt-4 text-[var(--sj-accent)]"
        aria-hidden
      >
        <BookmarkSimpleIcon
          size={20}
          weight={item.status === "done" ? "fill" : "regular"}
        />
      </span>
    </li>
  );
}

function ExtraSheet({
  open,
  onClose,
  trip,
  day,
}: {
  open: boolean;
  onClose: () => void;
  trip: Trip;
  day: Day;
}) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(amount.replace(",", "."));
    if (!Number.isFinite(n) || n <= 0) return;
    await save("costs", {
      id: uuid(),
      tripId: trip.id,
      dayId: day.id,
      itemId: null,
      payerId: OWNER,
      plannedAmount: null,
      actualAmount: n,
      currency: trip.currency,
      note: note.trim(),
    });
    setAmount("");
    setNote("");
    onClose();
  }
  return (
    <Sheet open={open} onClose={onClose} title="An unplanned extra">
      <form onSubmit={submit} className="space-y-3">
        <input
          className={input}
          inputMode="decimal"
          placeholder={`Amount in ${trip.currency}`}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          autoFocus
        />
        <input
          className={input}
          placeholder="What for? (mango sticky rice)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <button className={`${btnPrimary} w-full`} type="submit">
          Add extra
        </button>
      </form>
    </Sheet>
  );
}

/** Fetch a save into a day: the olive button under a day's timeline (dated trips and bucket lists). */
export function AddFromSavedButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-full border-2 text-[15px] font-semibold"
      style={{ borderColor: "var(--sj-olive)", color: "var(--sj-olive)" }}
    >
      <BookmarksSimpleIcon size={18} weight="duotone" /> Add from saved
    </button>
  );
}
