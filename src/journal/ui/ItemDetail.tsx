"use client";

import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  CameraIcon,
  InstagramLogoIcon,
  LinkSimpleIcon,
  LockIcon,
  LockOpenIcon,
  MagnifyingGlassIcon,
  MapPinIcon,
  PencilSimpleIcon,
  StarIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { useRef, useState } from "react";
import { isInstagramUrl, savedName, siteLabel } from "../caption-place";
import { itemCategory, moveToCategory, tripCategories } from "../categories";
import { db, patch, remove, save, uuid } from "../db";
import { googleMapsLinkFor, parseGoogleMapsUrl } from "../links";
import { importPhotos } from "../media";
import { prettyDate } from "../time";
import { searchPlaces, type PlaceHit } from "../services";
import { addPlace, isBucketList, OWNER } from "../trip";
import { ITEM_STATUSES, type Day, type Item, type ItemType, type Trip, type Verdict } from "../types";
import { KIND_LABEL, STATUS_LABEL, Thumb, btnGhost, label } from "./bits";
import { go } from "./hooks";
import { CategoryArt, PickerField, Toggle } from "./kit";
import { PlaceInfo } from "./kit/PlaceHours";
import { placeName } from "./PlacesCarousel";

const OLIVE = "var(--sj-olive)";
const SOFT = { color: "var(--sj-trips-fg-soft)" } as const;
/** White field in the app's look (26 Dec mockup, frame 9), for the inputs that stay inputs. */
const field =
  "w-full rounded-[14px] border border-[#E3DED4] bg-white px-3 py-2.5 text-base shadow-[0_4px_12px_-10px_rgba(0,0,0,0.4)] outline-none focus:border-[var(--sj-olive)] focus:ring-2 focus:ring-[var(--sj-olive)]/15";
const box = "rounded-[14px] border border-[#E3DED4] bg-white";

/**
 * The Saved place page (route t/<id>/i/<itemId>), after the 26 Dec mockup, frame 9: pictures on
 * top, named for the place (not the post's title), a mauve "Open the post" button, the place read
 * from the caption (never the whole caption), styled pickers instead of the browser's selects,
 * stars and notes. Bucket lists get a lighter page: no day, times, costs, hard time or booking.
 */
export default function ItemDetail({ trip, itemId, days }: { trip: Trip; itemId: string; days: Day[] }) {
  const data = useLiveQuery(async () => {
    const d = db();
    const item = await d.items.get(itemId);
    if (!item || item.deleted) return null;
    const place = item.placeId ? await d.places.get(item.placeId) : undefined;
    const review = (await d.reviews.where("itemId").equals(itemId).toArray()).find((r) => !r.deleted);
    const cost = (await d.costs.where("itemId").equals(itemId).toArray()).find((c) => !c.deleted);
    const links = (await d.mediaLinks.where("targetId").equals(itemId).toArray()).filter((l) => !l.deleted);
    const media = (await d.media.bulkGet(links.map((l) => l.mediaId))).filter((m) => m && !m.deleted);
    return { item, place, review, cost, media: media as NonNullable<(typeof media)[number]>[] };
  }, [itemId]);
  const fileRef = useRef<HTMLInputElement>(null);
  const [adding, setAdding] = useState(false);
  const [placeInput, setPlaceInput] = useState("");
  const [hits, setHits] = useState<PlaceHit[] | null>(null);
  const [searching, setSearching] = useState(false);

  if (data === undefined) return null;
  if (data === null) return <p className="text-muted">This item was deleted.</p>;
  const { item, place, review, cost, media } = data;
  const day = days.find((d) => d.id === item.dayId);
  const set = (c: Partial<Item>) => patch("items", item.id, c);

  async function setCost(field: "plannedAmount" | "actualAmount", raw: string) {
    const n = raw.trim() === "" ? null : Number(raw.replace(",", "."));
    if (n !== null && !Number.isFinite(n)) return;
    if (cost) await patch("costs", cost.id, { [field]: n, dayId: item.dayId });
    else
      await save("costs", {
        id: uuid(),
        tripId: trip.id,
        dayId: item.dayId,
        itemId: item.id,
        payerId: OWNER,
        plannedAmount: field === "plannedAmount" ? n : null,
        actualAmount: field === "actualAmount" ? n : null,
        currency: trip.currency,
        note: "",
      });
  }

  async function setReview(c: { rating?: number | null; whatIHad?: string; thoughts?: string; verdict?: Verdict | null }) {
    if (review) await patch("reviews", review.id, c);
    else
      await save("reviews", {
        id: uuid(),
        tripId: trip.id,
        itemId: item.id,
        rating: null,
        whatIHad: "",
        thoughts: "",
        verdict: null,
        ...c,
      });
  }

  async function findPlace() {
    const v = placeInput.trim();
    if (!v) return;
    if (/^https?:\/\//.test(v)) return savePlace();
    setSearching(true);
    try {
      const dest = trip.destination;
      const country = dest?.countryCode;
      let found = (await searchPlaces(dest?.country && !v.toLowerCase().includes(dest.country.toLowerCase()) ? `${v}, ${dest.country}` : v)) ?? [];
      if (!found.length) found = (await searchPlaces(v)) ?? [];
      if (country) found = [...found.filter((h) => h.countryCode === country), ...found.filter((h) => h.countryCode !== country)];
      setHits(found.slice(0, 5));
    } finally {
      setSearching(false);
    }
  }

  async function pickHit(h: PlaceHit | null) {
    const name = h ? h.name : placeInput.trim();
    if (!name) return;
    const p = await addPlace(trip.id, { name, lat: h?.lat ?? null, lng: h?.lng ?? null });
    await set({ placeId: p.id });
    setPlaceInput("");
    setHits(null);
  }

  async function savePlace() {
    const v = placeInput.trim();
    if (!v) return;
    const parsed = /^https?:\/\//.test(v) ? parseGoogleMapsUrl(v) : null;
    const p = await addPlace(trip.id, {
      name: parsed?.name ?? (/^https?:\/\//.test(v) ? item.title : v),
      lat: parsed?.lat ?? null,
      lng: parsed?.lng ?? null,
      googleMapsUrl: /^https?:\/\//.test(v) ? v : null,
    });
    await set({ placeId: p.id });
    setPlaceInput("");
  }

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    setAdding(true);
    try {
      await importPhotos(trip, Array.from(files), { itemId: item.id, fallbackDayId: item.dayId });
    } finally {
      setAdding(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const bucket = isBucketList(trip);
  const cats = tripCategories(trip);
  const cat = itemCategory(item, cats);
  const named = savedName(item, place?.name);
  const hasCaption = !!(item.url && (item.preview?.description || item.preview?.title));
  const area = place?.address?.split(",").slice(0, 2).map((x) => x.trim()).filter(Boolean).join(", ");
  const sub = [area || placeName(trip), cat?.label].filter(Boolean).join(" · ");
  const been = item.status === "done" || !!item.doneAt;
  const reviewable = bucket || item.status === "done" || ["food", "place", "stay", "activity"].includes(item.type);
  const mapsLink = place ? googleMapsLinkFor(place) : null;
  const insta = isInstagramUrl(item.url);
  // Own photos first (starred ones lead), then the post's own picture.
  const pictures = [...media].sort((a, b) => Number(!!b.starred) - Number(!!a.starred));

  return (
    <div className="space-y-5" style={{ color: "var(--sj-trips-fg)" }}>
      {/* Pictures on top, as in the mockup; the next one peeks in when there are more. */}
      <div className="relative -mx-4">
        <ul
          className="flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          aria-label="Pictures"
        >
          {pictures.map((m) => (
            <li
              key={m.id}
              className={`relative h-60 shrink-0 snap-center overflow-hidden rounded-3xl ${pictures.length + (item.preview?.image ? 1 : 0) > 1 ? "w-[86%]" : "w-full"}`}
            >
              <Thumb mediaId={m.id} size="preview" className="h-full w-full" />
              <div className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 p-2.5">
                <button
                  aria-label={m.starred ? "Unstar" : "Star"}
                  aria-pressed={!!m.starred}
                  className="grid h-11 w-11 place-items-center"
                  onClick={() => patch("media", m.id, { starred: !m.starred })}
                >
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-[#1C1C1A] text-white ring-1 ring-white/50">
                    <StarIcon size={15} weight={m.starred ? "fill" : "regular"} aria-hidden />
                  </span>
                </button>
                <button
                  aria-label={m.private ? "Only me. Tap to share this picture" : "Shared. Tap to keep this picture to me"}
                  aria-pressed={!!m.private}
                  className="grid h-11 w-11 place-items-center"
                  onClick={() => patch("media", m.id, { private: !m.private })}
                >
                  <span className={`grid h-8 w-8 place-items-center rounded-full text-white ring-1 ring-white/50 ${m.private ? "bg-[#8C5A72]" : "bg-[#1C1C1A]"}`}>
                    {m.private ? <LockIcon size={15} aria-hidden /> : <LockOpenIcon size={15} aria-hidden />}
                  </span>
                </button>
                <button
                  className="ml-auto flex min-h-11 items-center"
                  onClick={() => patch("trips", trip.id, { coverMediaId: m.id })}
                >
                  <span className="rounded-full bg-[#1C1C1A] px-3 py-1.5 text-xs font-medium text-white ring-1 ring-white/50">
                    {trip.coverMediaId === m.id ? "Trip cover" : "Make trip cover"}
                  </span>
                </button>
              </div>
            </li>
          ))}
          {item.preview?.image && (
            <li className={`relative h-60 shrink-0 snap-center overflow-hidden rounded-3xl bg-ink/5 ${pictures.length ? "w-[86%]" : "w-full"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.preview.image} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" draggable={false} />
            </li>
          )}
          {!pictures.length && !item.preview?.image && (
            <li className="grid h-44 w-full shrink-0 place-items-center rounded-3xl border border-dashed border-[#E3DED4] bg-white/60">
              <span className="flex flex-col items-center gap-1 text-sm" style={SOFT}>
                <CameraIcon size={28} weight="light" color={OLIVE} aria-hidden />
                No pictures yet
              </span>
            </li>
          )}
        </ul>
        <div className="pointer-events-none absolute inset-x-4 top-0 flex items-start justify-between p-2">
          <button className="pointer-events-auto flex min-h-11 items-center" onClick={() => history.back()}>
            <span className="flex items-center gap-1 rounded-full bg-[#FFF9F3] px-3 py-1.5 text-xs font-semibold text-[#2B3A26] shadow-[0_2px_8px_rgba(0,0,0,0.15)]">
              <ArrowLeftIcon size={12} weight="bold" aria-hidden /> Back
            </span>
          </button>
          <button
            className="pointer-events-auto flex min-h-11 items-center"
            onClick={() => fileRef.current?.click()}
            disabled={adding}
          >
            <span className="flex items-center gap-1.5 rounded-full bg-[#1C1C1A] px-3 py-1.5 text-xs font-medium text-white ring-1 ring-white/50">
              <CameraIcon size={14} aria-hidden /> {adding ? "Adding…" : "Add photo"}
            </span>
          </button>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => addPhotos(e.target.files)} />
        </div>
      </div>

      <div>
        {named.from === "title" ? (
          <label className="flex items-start gap-2">
            <textarea
              className="min-w-0 flex-1 resize-none bg-transparent font-serif text-[1.75rem] leading-tight outline-none [field-sizing:content] focus:underline focus:decoration-ink/20"
              rows={1}
              value={item.title}
              onChange={(e) => set({ title: e.target.value.replace(/\n/g, " ") })}
              aria-label="Name"
              placeholder="Give it a name"
            />
            <PencilSimpleIcon size={18} className="mt-2.5 shrink-0" style={SOFT} aria-hidden />
          </label>
        ) : (
          <h2 className="font-serif text-[1.75rem] leading-tight">{named.name}</h2>
        )}
        {sub && <p className="mt-0.5 text-[13px]" style={SOFT}>{sub}</p>}
        {named.from !== "title" && item.title && item.title !== named.name && (
          <p className="mt-0.5 truncate text-xs" style={SOFT}>
            Saved as “{item.title}”
          </p>
        )}
      </div>

      {item.url && (
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex min-h-12 items-center justify-center gap-2 rounded-full px-5 py-3 text-[14px] font-semibold text-white shadow-[0_8px_18px_-12px_rgba(140,90,114,0.9)] transition active:scale-[0.98]"
          style={{ background: "linear-gradient(90deg,#8C5A72,#B0738F)" }}
        >
          {insta ? <InstagramLogoIcon size={18} aria-hidden /> : <LinkSimpleIcon size={18} aria-hidden />}
          {insta ? "Open the post on Instagram" : `Open the link · ${siteLabel(item.url, item.preview?.siteName)}`}
          <ArrowUpRightIcon size={14} weight="bold" aria-hidden />
        </a>
      )}

      {hasCaption && named.captionPlace && (
        <div className={`${box} px-3 py-2 text-[13px]`}>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em]" style={SOFT}>
            From the caption
          </p>
          <p className="mt-0.5">
            Place found: <b className="font-semibold">{named.captionPlace}</b>
          </p>
        </div>
      )}

      {!bucket && item.booking && (
        <button className={`${box} w-full p-3 text-left text-sm`} onClick={() => go(`t/${trip.id}/bookings`)}>
          This is a booking{item.booking.ref ? ` (${item.booking.ref})` : ""}. Its times, number and documents are in Trip documents.
        </button>
      )}

      <div className="grid grid-cols-2 gap-2">
        {bucket ? (
          <PickerField
            label="Status"
            value={been ? "been" : "want"}
            options={[
              { value: "want", label: "Want to go" },
              { value: "been", label: "Been" },
            ]}
            onChange={(v) => {
              if ((v === "been") === been) return;
              void set(v === "been" ? { status: "done", doneAt: item.doneAt ?? Date.now() } : { status: "idea", doneAt: null });
            }}
          />
        ) : (
          <PickerField
            label="Status"
            value={item.status}
            options={ITEM_STATUSES.map((st) => ({ value: st, label: STATUS_LABEL[st] }))}
            onChange={(st) => set({ status: st })}
          />
        )}
        {!bucket && (
          <PickerField
            label="Day"
            value={item.dayId ?? "none"}
            options={[
              { value: "none", label: "No day yet", hint: "Stays in Saved" },
              ...days.map((d, i) => ({ value: d.id, label: prettyDate(d.date), hint: `Day ${i + 1}` })),
            ]}
            onChange={async (v) => {
              const dayId = v === "none" ? null : v;
              await set({ dayId, status: dayId && item.status === "idea" ? "planned" : item.status });
              if (cost) await patch("costs", cost.id, { dayId });
            }}
          />
        )}
        <PickerField
          label="Category"
          value={cat?.id ?? null}
          placeholder="Pick a category"
          options={cats.map((c) => ({
            value: c.id,
            label: c.label,
            hint: c.description,
            icon: <CategoryArt id={c.id} icon={c.icon} size={26} color={OLIVE} />,
          }))}
          onChange={(id) => {
            const c = cats.find((x) => x.id === id);
            if (c) void set(moveToCategory(item, c, cats));
          }}
        />
        {!bucket && (
          <PickerField
            label="What is it?"
            value={item.type}
            options={KIND_LABEL.map(([t, l]) => ({ value: t as ItemType, label: l }))}
            onChange={(t) => set({ type: t })}
          />
        )}
      </div>

      {reviewable && (
        <div className="flex gap-0.5" role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              role="radio"
              aria-checked={review?.rating === n}
              aria-label={`${n} star${n > 1 ? "s" : ""}`}
              onClick={() => setReview({ rating: review?.rating === n ? null : n })}
              className="grid h-11 w-11 place-items-center"
            >
              <StarIcon size={26} color={OLIVE} weight={(review?.rating ?? 0) >= n ? "fill" : "light"} aria-hidden />
            </button>
          ))}
        </div>
      )}

      {!bucket && (
        <>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className={label} htmlFor="its">Starts</label>
              <input id="its" type="time" className={field} value={item.startTime ?? ""} onChange={(e) => set({ startTime: e.target.value || null })} />
            </div>
            <div>
              <label className={label} htmlFor="ite">Ends</label>
              <input id="ite" type="time" className={field} value={item.endTime ?? ""} onChange={(e) => set({ endTime: e.target.value || null })} />
            </div>
          </div>

          <div className="space-y-2">
            <Toggle
              checked={item.hardTime}
              onChange={(v) => set({ hardTime: v })}
              label="Hard time"
              hint="A last boat, a check-in cut-off, a train you can't miss"
            />
            {item.hardTime && (
              <Toggle
                checked={item.hardTimeChecked}
                onChange={(v) => set({ hardTimeChecked: v })}
                label="I've checked this time is right"
              />
            )}
          </div>
        </>
      )}

      <div>
        <p className={label}>Place</p>
        {place ? (
          <div className={`${box} flex items-center gap-2 p-3`}>
            <MapPinIcon size={18} color={OLIVE} className="shrink-0" aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block truncate">{place.name}</span>
              {item.url && place.sourceUrl === item.url && (
                <span className="block text-xs" style={SOFT}>Read from the caption. Wrong? Tap Change.</span>
              )}
            </span>
            {mapsLink && (
              <a href={mapsLink} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center px-1 text-sm font-medium" style={{ color: OLIVE }}>
                Directions
              </a>
            )}
            <button className="flex min-h-11 items-center px-1 text-sm" style={SOFT} onClick={() => set({ placeId: null })}>
              Change
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void findPlace();
              }}
            >
              <input
                className={field}
                placeholder="Search a place, or paste a Google Maps link"
                value={placeInput}
                onChange={(e) => {
                  setPlaceInput(e.target.value);
                  setHits(null);
                }}
              />
              <button className={btnGhost} type="submit" disabled={searching} aria-label="Search">
                <MagnifyingGlassIcon size={16} aria-hidden />
              </button>
            </form>
            {hits && (
              <ul className={`${box} overflow-hidden`}>
                {hits.map((h, i) => (
                  <li key={i} className="border-b border-ink/5 last:border-0">
                    <button className="min-h-12 w-full px-3 py-2 text-left" onClick={() => pickHit(h)}>
                      <span className="block text-sm">{h.name}</span>
                      <span className="block text-xs" style={SOFT}>{[...new Set([h.area, h.country].filter(Boolean).join(", ").split(/\s*,\s*/))].join(", ")}</span>
                    </button>
                  </li>
                ))}
                <li>
                  <button className="min-h-12 w-full px-3 py-2 text-left text-sm" style={SOFT} onClick={() => pickHit(null)}>
                    {hits.length ? "None of these, just use the name" : "Nothing found, just use the name"}
                  </button>
                </li>
              </ul>
            )}
          </div>
        )}
        {place && place.lat != null && (
          <div className="mt-3">
            <PlaceInfo
              place={place}
              date={bucket ? null : (days.find((d) => d.id === item.dayId)?.date ?? null)}
              time={bucket ? null : item.startTime}
              country={trip.destination?.countryCode}
              onMove={(t) => set({ startTime: t })}
            />
          </div>
        )}
      </div>

      <div>
        <label className={label} htmlFor="inote">Notes</label>
        <textarea id="inote" className={`${field} min-h-24`} value={item.note} onChange={(e) => set({ note: e.target.value })} placeholder="Opening hours, which floor, who's coming" />
      </div>

      {!bucket && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={label} htmlFor="icp">Planned ({trip.currency})</label>
            <input id="icp" inputMode="decimal" className={field} defaultValue={cost?.plannedAmount ?? ""} onBlur={(e) => setCost("plannedAmount", e.target.value)} />
          </div>
          <div>
            <label className={label} htmlFor="ica">Actual ({trip.currency})</label>
            <input id="ica" inputMode="decimal" className={field} defaultValue={cost?.actualAmount ?? ""} onBlur={(e) => setCost("actualAmount", e.target.value)} />
          </div>
        </div>
      )}

      {reviewable && (!bucket || been) && (
        <section className={`${box} space-y-3 p-4`}>
          <p className="font-serif text-lg">How was it?</p>
          <input className={field} placeholder="What I had" defaultValue={review?.whatIHad ?? ""} onBlur={(e) => setReview({ whatIHad: e.target.value })} />
          <textarea className={`${field} min-h-20`} placeholder="My thoughts" defaultValue={review?.thoughts ?? ""} onBlur={(e) => setReview({ thoughts: e.target.value })} />
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Verdict">
            {(
              [
                ["go_back", "Go back"],
                ["fine", "Fine"],
                ["avoid", "Avoid"],
              ] as [Verdict, string][]
            ).map(([v, l]) => {
              const on = review?.verdict === v;
              return (
                <button
                  key={v}
                  role="radio"
                  aria-checked={on}
                  onClick={() => setReview({ verdict: on ? null : v })}
                  className="min-h-11 rounded-full border px-3 text-sm font-medium"
                  style={on ? { background: OLIVE, borderColor: OLIVE, color: "var(--sj-olive-fg)" } : { background: "white", borderColor: "#E3DED4" }}
                >
                  {l}
                </button>
              );
            })}
          </div>
        </section>
      )}

      <Toggle
        checked={!!item.private}
        onChange={(v) => set({ private: v })}
        label="Only me"
        hint="Hidden from shared links and fellow planners."
      />

      <button
        className="inline-flex min-h-11 items-center gap-2 text-sm"
        style={SOFT}
        onClick={async () => {
          if (!confirm("Delete this save? Its photos stay in the trip.")) return;
          await remove("items", item.id);
          go(day ? `t/${trip.id}/d/${day.date}` : `t/${trip.id}/plan`, true);
        }}
      >
        <TrashIcon size={16} aria-hidden /> Delete
      </button>
    </div>
  );
}
