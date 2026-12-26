"use client";

import { NotePencilIcon } from "@phosphor-icons/react";
import { useCallback, useState } from "react";
import type { Day, Trip } from "../types";
import { go } from "./hooks";
import { HighlightsView } from "./itinerary/HighlightsView";
import { JournalWheel } from "./itinerary/JournalWheel";
import { useDayCovers } from "./itinerary/data";
import { BackPill, LoadingState, SegmentedTabs } from "./kit";
import { LetsJournalSheet } from "./LetsJournalSheet";
import { placeName } from "./PlacesCarousel";

type Tab = "days" | "highlights";

/**
 * A dated trip's journal (26 Dec mockup frame 2, after Mahlet's post N° 002): a dark page that opens
 * on the number wheel, day by day, with Highlights beside it and "Let's journal" for laying out pages.
 * Tapping a day opens its page (the day plan with its photos, notes and three words).
 */
export default function JournalView({
  trip,
  days,
  undated,
  onOpenDay,
}: {
  trip: Trip;
  days: Day[];
  /** Photos with no day yet; they get a way to the sorting page. */
  undated: number;
  onOpenDay: (date: string) => void;
}) {
  const covers = useDayCovers(trip.id, days);
  const [tab, setTab] = useState<Tab>("days");
  const [lets, setLets] = useState(false);
  const [current, setCurrent] = useState(0);
  const onCurrent = useCallback((i: number) => setCurrent(i), []);

  return (
    <div className="min-h-dvh text-white" style={{ background: "#141414" }}>
      <div className="mx-auto flex h-dvh max-w-md flex-col pb-[calc(5.25rem+env(safe-area-inset-bottom))]">
        <header className="shrink-0 space-y-1.5 px-3 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          <div className="flex items-center justify-between gap-2">
            <BackPill label={placeName(trip)} onClick={() => go(`t/${trip.id}/panels`)} />
            <button
              type="button"
              onClick={() => setLets(true)}
              className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-[var(--sj-olive)] px-4 text-[13px] font-semibold text-[var(--sj-olive-fg)]"
            >
              <NotePencilIcon size={16} weight="light" aria-hidden />
              Let&apos;s journal
            </button>
          </div>
          <SegmentedTabs
            label="Journal view"
            tone="dark"
            options={[
              { key: "days", label: "Days" },
              { key: "highlights", label: "Highlights" },
            ]}
            value={tab}
            onChange={setTab}
          />
          {undated > 0 && (
            <button type="button" onClick={() => go(`t/${trip.id}/undated`)} className="min-h-10 w-full text-left text-[13px] text-white/75">
              {undated} photo{undated > 1 ? "s" : ""} with no day yet · <span className="font-semibold text-[#D7A9BF]">Sort them</span>
            </button>
          )}
        </header>

        <main className="min-h-0 flex-1">
          {!covers ? (
            <div className="px-3">
              <LoadingState label="Loading the journal" rows={1} height="h-80" />
            </div>
          ) : covers.length === 0 ? (
            <p className="px-6 pt-10 text-center text-white/75">This trip has no days yet. Add dates in Edit and each day gets a page here.</p>
          ) : tab === "days" ? (
            <JournalWheel trip={trip} covers={covers} onOpenDay={onOpenDay} onCurrent={onCurrent} />
          ) : (
            <div className="h-full overflow-y-auto px-4 pt-4">
              <HighlightsView trip={trip} covers={covers} onOpenDay={onOpenDay} />
            </div>
          )}
        </main>
      </div>
      <LetsJournalSheet open={lets} onOpenChange={setLets} trip={trip} day={days[current] ?? null} />
    </div>
  );
}
