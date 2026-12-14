"use client";

import { ArrowLeftIcon, CalendarDotsIcon, FilesIcon, ImagesIcon, ListChecksIcon, MapTrifoldIcon, PlusIcon, PushPinIcon, TrayIcon } from "@phosphor-icons/react";
import { useEffect, useMemo, useState } from "react";
import { longDate, todayIn } from "@/lib/journal/time";
import { cn } from "@/lib/utils";
import CaptureSheet from "./CaptureSheet";
import DayView from "./DayView";
import ItemSheet from "./ItemSheet";
import PhotoSheet from "./PhotoSheet";
import ShareSheet from "./ShareSheet";
import { DocsView, InboxView, NoteView, PlacesView, PlanView, UndatedView } from "./Views";
import { useTrip } from "./useTrip";
import { Empty } from "./ui";

export type Tab = "days" | "inbox" | "undated" | "plan" | "places" | "docs" | "note";

const TABS: { id: Tab; label: string; Icon: typeof TrayIcon }[] = [
  { id: "days", label: "Days", Icon: CalendarDotsIcon },
  { id: "plan", label: "Plan", Icon: ListChecksIcon },
  { id: "inbox", label: "Inbox", Icon: TrayIcon },
  { id: "undated", label: "Undated", Icon: ImagesIcon },
  { id: "places", label: "Places", Icon: MapTrifoldIcon },
  { id: "docs", label: "Documents", Icon: FilesIcon },
  { id: "note", label: "Pinned note", Icon: PushPinIcon },
];

export default function TripView({
  id,
  tab,
  day,
  go,
  sharedText,
  clearShared,
}: {
  id: string;
  tab: Tab;
  day: number | null;
  go: (hash: string, replace?: boolean) => void;
  sharedText?: string;
  clearShared: () => void;
}) {
  const { doc, update } = useTrip(id);
  const [itemId, setItemId] = useState<string | null>(null);
  const [photoId, setPhotoId] = useState<string | null>(null);
  const [shareDay, setShareDay] = useState<string | null>(null);
  const [capture, setCapture] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (sharedText && doc) setCapture(true);
  }, [sharedText, doc]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const defaultDay = useMemo(() => {
    if (!doc) return 0;
    const today = todayIn(doc.trip.timeZone);
    const i = doc.days.findIndex((d) => d.date === today);
    return i >= 0 ? i : 0;
  }, [doc]);

  if (doc === undefined) return <div className="h-40 animate-pulse rounded-2xl bg-cream" />;
  if (doc === null)
    return (
      <div className="space-y-4">
        <Empty>This trip isn&apos;t on this device. Trips are saved in the browser where they were made.</Empty>
        <button onClick={() => go("")} className="text-sm text-accent underline">Back to your trips</button>
      </div>
    );

  const dayIndex = Math.min(day ?? defaultDay, doc.days.length - 1);
  const undatedCount = doc.media.filter((m) => !m.date || !doc.days.some((d) => d.date === m.date)).length;
  const inboxCount = doc.items.filter((i) => !i.dayId).length;
  const flagged = doc.items.filter((i) => i.status === "needs_confirming" || (i.hardTime && !i.hardTimeChecked)).length;
  const counts: Partial<Record<Tab, number>> = { inbox: inboxCount, undated: undatedCount, plan: flagged };

  return (
    <div className="pb-28">
      <button onClick={() => go("")} className="inline-flex items-center gap-1 text-sm text-muted hover:text-ink"><ArrowLeftIcon /> All trips</button>
      <h1 className="mt-1 font-serif text-4xl italic tracking-tight">{doc.trip.title}</h1>
      <p className="text-sm text-muted">{longDate(doc.trip.startDate)} to {longDate(doc.trip.endDate)} · {doc.days.length} days · {doc.trip.timeZone.replace(/_/g, " ")}</p>

      <nav className="-mx-4 mt-4 flex gap-1 overflow-x-auto border-b border-ink/10 px-4 [scrollbar-width:none]" aria-label="Trip sections">
        {TABS.map(({ id: t, label, Icon }) => (
          <button
            key={t}
            onClick={() => go(`/trip/${id}/${t}`, true)}
            className={cn("relative inline-flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 pb-2 pt-1 text-sm", tab === t ? "border-accent font-medium text-ink" : "border-transparent text-muted hover:text-ink")}
            aria-current={tab === t ? "page" : undefined}
          >
            <Icon className="size-4" /> {label}
            {!!counts[t] && <span className={cn("rounded-full px-1.5 text-[10px] font-semibold", t === "plan" ? "bg-accent text-cream" : "bg-ink/10")}>{counts[t]}</span>}
          </button>
        ))}
      </nav>

      <div className="mt-5">
        {tab === "days" && (
          <DayView doc={doc} dayIndex={dayIndex} setDayIndex={(i) => go(`/trip/${id}/days/${i + 1}`, true)} update={update} openItem={setItemId} openPhoto={setPhotoId} onShare={setShareDay} />
        )}
        {tab === "inbox" && <InboxView doc={doc} update={update} openItem={setItemId} />}
        {tab === "undated" && <UndatedView doc={doc} update={update} openPhoto={setPhotoId} />}
        {tab === "plan" && <PlanView doc={doc} update={update} openItem={setItemId} />}
        {tab === "places" && <PlacesView doc={doc} openItem={setItemId} />}
        {tab === "docs" && <DocsView doc={doc} update={update} />}
        {tab === "note" && <NoteView doc={doc} update={update} />}
      </div>

      <button
        onClick={() => setCapture(true)}
        aria-label="Add photos, a link or a note"
        className="fixed bottom-6 right-6 z-40 grid size-16 place-items-center rounded-full bg-accent text-cream shadow-xl shadow-accent/30 transition hover:scale-105 active:scale-95"
      >
        <PlusIcon weight="bold" className="size-7" />
      </button>

      {toast && (
        <div role="status" className="fixed inset-x-4 bottom-28 z-40 mx-auto max-w-md rounded-xl bg-navy px-4 py-3 text-sm text-cream shadow-xl">{toast}</div>
      )}

      <CaptureSheet
        doc={doc}
        update={update}
        open={capture}
        onClose={() => { setCapture(false); clearShared(); }}
        dayId={tab === "days" ? doc.days[dayIndex]?.id ?? null : null}
        initialText={sharedText}
        onDone={(m) => { setCapture(false); clearShared(); setToast(m); }}
      />
      <ItemSheet doc={doc} itemId={itemId} update={update} onClose={() => setItemId(null)} onOpenPhoto={(m) => { setItemId(null); setPhotoId(m); }} />
      <PhotoSheet doc={doc} mediaId={photoId} update={update} onClose={() => setPhotoId(null)} />
      <ShareSheet doc={doc} dayId={shareDay} onClose={() => setShareDay(null)} />
    </div>
  );
}
