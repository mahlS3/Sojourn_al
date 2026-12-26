"use client";

import { useState } from "react";
import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import { flagOf, listForPlace } from "../../bucket-add";
import type { PlaceHit } from "../../services";
import type { Trip } from "../../types";
import { BottomSheet } from "./BottomSheet";
import { exactPlace, usePlaceSearch } from "./usePlaceHits";

const OLIVE = "var(--sj-olive)";
const SOFT = "var(--sj-trips-fg-soft)";

/**
 * "+ New bucket list" (26 Dec mockup, frame 6): a proper drawer with the city and country search the
 * bucket list's add box uses. Pick a place, then "Make the <Place> bucket list"; the list gets the
 * country's currency and time zone (bucket-add listForPlace). If there's already a list for that
 * place, that one is handed back instead of a second.
 */
export function NewBucketSheet({
  open,
  onClose,
  onMade,
  nested = false,
}: {
  open: boolean;
  onClose: () => void;
  onMade: (trip: Trip) => void;
  /** Opened from inside another sheet, like the Save drawer. */
  nested?: boolean;
}) {
  const [q, setQ] = useState("");
  const [pick, setPick] = useState<PlaceHit | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const { hits, done } = usePlaceSearch(q.trim().length >= 2 ? q : null);

  const close = () => {
    setQ("");
    setPick(null);
    setErr("");
    setBusy(false);
    onClose();
  };

  async function make() {
    if (!pick) return;
    setBusy(true);
    setErr("");
    try {
      const { trip } = await listForPlace(await exactPlace(pick));
      setQ("");
      setPick(null);
      setBusy(false);
      onMade(trip);
    } catch {
      setBusy(false);
      setErr("That didn't work. Try again.");
    }
  }

  return (
    <BottomSheet
      open={open}
      onOpenChange={(o) => !o && close()}
      linen
      nested={nested}
      title="New bucket list"
      description="Search a city or country"
    >
      <p className="-mt-3 mb-3 text-[13px]" style={{ color: SOFT }}>
        Search a city or country
      </p>
      <div
        className="flex items-center gap-2 rounded-2xl border-2 bg-white px-3"
        style={{ borderColor: OLIVE }}
      >
        <MagnifyingGlassIcon size={18} style={{ color: SOFT }} aria-hidden />
        <input
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setPick(null);
          }}
          placeholder="Like Lisbon or Japan"
          aria-label="Search a city or country"
          autoComplete="off"
          className="min-h-12 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-[var(--sj-trips-fg-soft)]"
        />
        {q && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              setPick(null);
            }}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full"
            style={{ color: SOFT }}
            aria-label="Clear search"
          >
            <XIcon size={16} weight="bold" />
          </button>
        )}
      </div>

      {q.trim().length >= 2 && (
        <ul role="listbox" aria-label="Places" className="mt-2">
          {hits.length === 0 ? (
            <li className="px-2 py-3 text-sm" style={{ color: SOFT }}>
              {done ? `No places match “${q.trim()}”. Try another spelling.` : "Searching…"}
            </li>
          ) : (
            hits.map((h) => {
              const on = pick === h;
              return (
                <li key={`${h.name}-${h.lat}-${h.lng}`}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={on}
                    onClick={() => setPick(h)}
                    className={`flex min-h-12 w-full items-center gap-2.5 rounded-xl px-2 text-left text-[15px] ${on ? "bg-[#EEF0E6]" : ""}`}
                  >
                    <span className="w-6 text-center text-lg" aria-hidden>
                      {flagOf(h.countryCode)}
                    </span>
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {h.name}
                    </span>
                    <span className="shrink-0 text-[13px]" style={{ color: SOFT }}>
                      {h.kind === "country" ? "Country" : (h.country ?? h.area ?? "")}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}

      {err && (
        <p role="alert" className="mt-3 text-sm" style={{ color: "#8A3B3B" }}>
          {err}
        </p>
      )}

      <button
        type="button"
        onClick={make}
        disabled={!pick || busy}
        className="mt-4 flex min-h-12 w-full items-center justify-center rounded-full px-5 text-[15px] font-semibold transition active:scale-[0.98] disabled:opacity-50"
        style={{ background: OLIVE, color: "var(--sj-olive-fg)" }}
      >
        {busy
          ? "Making it…"
          : pick
            ? `Make the ${pick.name} bucket list`
            : "Pick a place"}
      </button>
    </BottomSheet>
  );
}
