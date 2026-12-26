"use client";

import { CheckIcon, PlusIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { patch } from "../db";
import { TEMPLATES, pageFor, pageKey, savePage, switchLayout, templateById, type TemplateId } from "../journal-pages";
import type { Day, Trip } from "../types";
import { go } from "./hooks";
import { BottomSheet, btnOlive } from "./kit";

/**
 * "Let's journal" (26 Dec mockup frame 3): pick a template for the trip or start blank, then lay out
 * the page. The template the trip uses is marked "This trip". Day templates open the day in view.
 */
export function LetsJournalSheet({
  open,
  onOpenChange,
  trip,
  day,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trip: Trip;
  /** The day on screen, for the one-page-a-day templates. */
  day: Day | null;
}) {
  const [picked, setPicked] = useState<TemplateId | null>(null);
  const current = trip.journalTemplate ? templateById(trip.journalTemplate).id : null;
  const choice = templateById(picked ?? current ?? "review");

  async function use() {
    await patch("trips", trip.id, { journalTemplate: choice.id });
    const dayPage = choice.scope === "day" && day;
    const key = pageKey(dayPage ? day.id : null);
    const saved = trip.journalPages?.[key];
    if (saved && saved.layout !== choice.layout) await savePage(trip.id, key, switchLayout(saved, choice.layout));
    else if (!saved) await savePage(trip.id, key, { ...pageFor({}, key), layout: choice.layout });
    onOpenChange(false);
    setPicked(null);
    go(`t/${trip.id}/journal/edit${dayPage ? `/${day.date}` : ""}`);
  }

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="Let’s journal" kicker="Start from a template, or make your own" linen>
      <ul className="grid grid-cols-2 gap-3">
        {TEMPLATES.map((t) => {
          const on = choice.id === t.id;
          return (
            <li key={t.id}>
              <button type="button" onClick={() => setPicked(t.id)} aria-pressed={on} className="block w-full text-left">
                {t.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={t.image}
                    alt=""
                    className={`h-[170px] w-full rounded-xl object-cover object-top shadow-[0_6px_16px_-10px_rgba(0,0,0,0.5)] ${on ? "ring-[3px] ring-[var(--sj-olive)] ring-offset-2 ring-offset-[var(--sj-trips-bg)]" : ""}`}
                  />
                ) : (
                  <span
                    className={`grid h-[170px] w-full place-items-center content-center gap-1.5 rounded-xl border-2 border-dashed border-[#C9C3B6] bg-[#F3F0E8] ${on ? "ring-[3px] ring-[var(--sj-olive)] ring-offset-2 ring-offset-[var(--sj-trips-bg)]" : ""}`}
                  >
                    <PlusIcon size={28} weight="light" className="text-[var(--sj-olive)]" aria-hidden />
                    <span className="font-semibold text-[var(--sj-olive)]">Custom</span>
                  </span>
                )}
                <span className="mt-1.5 block text-[13px] font-semibold">{t.label}</span>
                {current === t.id ? (
                  <span className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-[var(--sj-olive)] px-2 py-0.5 text-[11px] text-[var(--sj-olive-fg)]">
                    <CheckIcon size={11} weight="bold" aria-hidden /> This trip
                  </span>
                ) : (
                  <span className="text-[11px] font-semibold text-[var(--sj-olive)]">
                    {t.id === "custom" ? "Your own layout" : t.scope === "day" ? "A page a day" : "Use for this trip"}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={use} className={`${btnOlive} mt-4 w-full`}>
        {choice.id === "custom" ? "Start blank" : `Use ${choice.label}`}
      </button>
    </BottomSheet>
  );
}
