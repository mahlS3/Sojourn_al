"use client";

import { ClockIcon, GlobeIcon, PhoneIcon, WarningIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { checkVisit, parseHours, spanText, weekRows, type OH } from "../../hours";
import { placeDetails, type PlaceDetails } from "../../services";
import type { Place } from "../../types";

type State = { status: "loading" } | { status: "none" } | { status: "error" } | { status: "ok"; details: PlaceDetails; oh: OH | null };

/** Looks the place up on OpenStreetMap once (cached on the phone), and reads its hours. */
export function usePlaceDetails(place: Pick<Place, "id" | "name" | "lat" | "lng"> | undefined, country?: string | null): State {
  const key = place && place.lat != null ? `${place.id}:${place.lat}:${place.lng}` : null;
  const [state, setState] = useState<{ key: string | null; s: State }>({ key: null, s: { status: "loading" } });
  useEffect(() => {
    if (!place || !key) return;
    let live = true;
    void (async () => {
      const d = await placeDetails(place);
      const s: State = d === null ? { status: "error" } : d === "none" ? { status: "none" } : { status: "ok", details: d, oh: await parseHours(d.hours, country) };
      if (live) setState({ key, s });
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key covers the place
  }, [key, country]);
  if (!key) return { status: "none" };
  return state.key === key ? state.s : { status: "loading" };
}

const chip = "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-medium";

/** The small line under a stop on the day plan: its hours that day, or a warning if it's closed then. */
export function HoursChip({ place, date, time, country }: { place?: Place; date?: string | null; time: string | null; country?: string | null }) {
  const s = usePlaceDetails(place, country);
  if (s.status !== "ok" || !s.oh || !date) return null;
  const v = checkVisit(s.oh, date, time);
  if (v.state === "closed") {
    const text = v.reason === "closed_day" ? "Closed that day" : v.reason === "before" ? `Closed at ${time} · opens ${v.opensAt}` : `Closed at ${time} · it closes at ${v.closesAt}`;
    return (
      <span className={`${chip} bg-[#F6E3E1] text-[#9B2C2C]`}>
        <WarningIcon size={12} weight="bold" aria-hidden /> {text}
      </span>
    );
  }
  return (
    <span className={`${chip} bg-[color-mix(in_oklab,var(--sj-olive)_12%,white)] text-[var(--sj-olive)]`}>
      <ClockIcon size={12} weight="bold" aria-hidden /> {v.state === "open" && v.spans.length > 1 ? `Open until ${v.until}` : `Open ${spanText(v.spans).replace("Open ", "")}`}
    </span>
  );
}

function editLink(d: PlaceDetails | null, place: Place) {
  if (d?.osm) return `https://www.openstreetmap.org/edit?${d.osm.type}=${d.osm.id}`;
  return `https://www.openstreetmap.org/edit#map=19/${place.lat}/${place.lng}`;
}

const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function dayName(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return days[new Date(y, m - 1, d).getDay()];
}

/** On the stop's page: a warning with a better time, the week's hours, Website and Call, and the source. */
export function PlaceInfo({ place, date, time, country, onMove }: { place: Place; date?: string | null; time: string | null; country?: string | null; onMove: (t: string) => void }) {
  const s = usePlaceDetails(place, country);
  if (place.lat == null) return null;
  if (s.status === "loading") return <p className="text-sm text-muted">Looking up hours…</p>;
  if (s.status === "error") return <p className="text-sm text-muted">Couldn&apos;t reach the map for hours. Try again later.</p>;
  const d = s.status === "ok" ? s.details : null;
  const oh = s.status === "ok" ? s.oh : null;
  const today = new Date();
  const ref = date ?? `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const visit = oh && date ? checkVisit(oh, date, time) : null;
  return (
    <section className="space-y-3">
      {visit?.state === "closed" && (
        <div className="flex gap-2.5 rounded-2xl bg-[#F6E3E1] p-4 text-[#9B2C2C]">
          <WarningIcon size={20} className="mt-0.5 shrink-0" aria-hidden />
          <div className="space-y-1 text-sm">
            <p className="font-semibold">{visit.reason === "closed_day" ? `Closed on ${dayName(date!)}` : "Closed at your planned time"}</p>
            {visit.reason !== "closed_day" && (
              <p>
                You have it at {time} on {dayName(date!)}. {visit.reason === "before" ? `It opens at ${visit.opensAt}.` : `It closes at ${visit.closesAt}.`}
              </p>
            )}
            {visit.suggest && (
              <button className="font-semibold underline" onClick={() => onMove(visit.suggest!)}>
                Move it to {visit.suggest}
              </button>
            )}
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-[var(--sj-outline)] bg-white p-4 shadow-[0_6px_18px_-12px_rgba(23,43,70,0.35)]">
        <p className="mb-2 flex items-center gap-1.5 font-semibold">
          <ClockIcon size={18} aria-hidden /> Opening hours
        </p>
        {oh ? (
          <table className="w-full text-sm">
            <tbody>
              {weekRows(oh, ref).map((r) => (
                <tr key={r.day} className={r.isDay && date ? "font-semibold" : ""}>
                  <td className="py-1">{r.day}</td>
                  <td className="py-1 text-right tabular-nums">{r.text}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="space-y-1 text-sm">
            <p className="text-muted">{d?.hours ? `The map says: ${d.hours}` : "The map doesn't have hours for this place yet."}</p>
            <a className="font-semibold text-[var(--sj-olive)]" href={editLink(d, place)} target="_blank" rel="noreferrer">
              Add them yourself
            </a>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {d?.website ? (
          <a href={d.website} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-[var(--sj-olive)] text-sm font-semibold text-[var(--sj-olive)]">
            <GlobeIcon size={18} aria-hidden /> Website
          </a>
        ) : (
          <span className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-ink/10 text-sm text-muted">
            <GlobeIcon size={18} aria-hidden /> No website listed
          </span>
        )}
        {d?.phone ? (
          <a href={`tel:${d.phone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-[var(--sj-olive)] text-sm font-semibold text-[var(--sj-olive)]">
            <PhoneIcon size={18} aria-hidden /> Call
          </a>
        ) : (
          <span className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-ink/10 text-sm text-muted">
            <PhoneIcon size={18} aria-hidden /> No phone listed
          </span>
        )}
      </div>
      <p className="text-xs text-muted">
        From OpenStreetMap, which anyone can edit, so it may be out of date. ©{" "}
        <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          OpenStreetMap contributors
        </a>
      </p>
    </section>
  );
}
