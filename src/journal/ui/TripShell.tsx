"use client";

import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Compass,
  Ticket,
  Wallet,
  Plus,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { db } from "../db";
import { prettyDate, todayIn } from "../time";
import { isBucketList } from "../trip";
import BookingsView from "./BookingsView";
import { SavesView } from "./BucketView";
import SavedView from "./SavedView";
import RoughDayView from "./RoughDayView";
import IdeasPile from "./IdeasPile";
import BudgetView from "./BudgetView";
import CaptureSheet from "./CaptureSheet";
import DayStrip from "./DayStrip";
import { WeekStrip } from "./kit";
import DayView from "./DayView";
import InboxView from "./InboxView";
import ItemDetail from "./ItemDetail";
import JournalView from "./JournalView";
import PageEditor from "./PageEditor";
import UndatedView from "./UndatedView";
import MapView from "./MapView";
import PinnedNoteView from "./PinnedNoteView";
import { CategoryList, CategoryPanels, TripPanels } from "./Panels";
import { CategoryIcon, PageBand, SaveSheet } from "./kit";
import { placeName } from "./PlacesCarousel";
import { categoryById, tripCategories } from "../categories";
import TripInfo from "./TripInfo";
import TripSettings from "./TripSettings";
import { readLayout, saveLayout, useDayCovers, type ItinLayout } from "./itinerary/data";
import { WheelView } from "./itinerary/WheelView";
import { HighlightsView } from "./itinerary/HighlightsView";
import { SegmentedTabs } from "./kit/SegmentedTabs";
import { go, useDays, useTrip } from "./hooks";

export default function TripShell({ route }: { route: string[] }) {
  const [, tripId, section, arg] = route;
  const trip = useTrip(tripId);
  const days = useDays(tripId);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  // Itinerary layout: Sideways (one day at a time), Wheel, or Highlights for a trip that's over.
  const [layoutPick, setLayoutPick] = useState<ItinLayout | null>(null);
  const covers = useDayCovers(tripId, days);
  // Leaving the page (a link or the phone's back button) closes the save form.
  useEffect(() => {
    const shut = () => setSaving(false);
    window.addEventListener("hashchange", shut);
    return () => window.removeEventListener("hashchange", shut);
  }, []);
  const stripRef = useRef<HTMLDivElement>(null);

  const counts = useLiveQuery(async () => {
    if (!tripId) return { inbox: 0, undated: 0, filled: new Set<string>() };
    const [items, media] = await Promise.all([
      db().items.where("tripId").equals(tripId).toArray(),
      db().media.where("tripId").equals(tripId).toArray(),
    ]);
    return {
      inbox: items.filter((i) => !i.deleted && !i.dayId).length,
      undated: media.filter((m) => !m.deleted && !m.dayId && !m.deviceOnly)
        .length,
      filled: new Set(
        [
          ...items.filter((i) => !i.deleted),
          ...media.filter((m) => !m.deleted && !m.deviceOnly),
        ]
          .map((x) => x.dayId)
          .filter((x): x is string => !!x),
      ),
    };
  }, [tripId]);

  // Pick a day when the trip opens: today if the trip is on, else day one.
  useEffect(() => {
    if (!trip || section) return;
    go(`t/${trip.id}/panels`, true);
  }, [trip, days, section]);

  const currentDate = section === "d" ? arg : null;
  useEffect(() => {
    if (!currentDate || !stripRef.current) return;
    const el = stripRef.current.querySelector<HTMLElement>(
      `[data-date="${currentDate}"]`,
    );
    el?.scrollIntoView({
      block: "nearest",
      inline: "center",
      behavior: "smooth",
    });
  }, [currentDate]);

  if (trip === undefined)
    return (
      <main role="status" className="mx-auto max-w-md space-y-3 p-6">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-ink/10 motion-reduce:animate-none" />
        <div className="h-64 animate-pulse rounded-2xl bg-ink/10 motion-reduce:animate-none" />
        <span className="sr-only">Loading the trip</span>
      </main>
    );
  if (trip === null)
    return (
      <main className="mx-auto max-w-md p-8 text-center">
        <p className="font-serif text-2xl">
          This trip isn&apos;t on this device.
        </p>
        <p className="mt-2 text-sm text-muted">
          It may have been deleted, or it was made on another phone. Sign in on
          Profile to bring your backed-up trips here.
        </p>
        <button className="mt-4 min-h-12 underline" onClick={() => go("trips")}>
          Back to trips
        </button>
      </main>
    );

  const day = currentDate
    ? days.find((d) => d.date === currentDate)
    : undefined;
  const dayIndex = day ? days.indexOf(day) : -1;
  const ended = !!trip.endDate && trip.endDate < todayIn(trip.timeZone);
  const layout: ItinLayout = layoutPick ?? readLayout(ended);
  const setLayout = (v: ItinLayout) => {
    saveLayout(v);
    setLayoutPick(v);
  };
  const openDay = (date: string) => {
    setLayoutPick("sideways");
    go(`t/${trip.id}/d/${date}`, true);
  };
  const layoutOptions: { key: ItinLayout; label: string }[] = [
    ...(ended ? [{ key: "highlights" as const, label: "Highlights" }] : []),
    { key: "wheel", label: "Wheel" },
    { key: "sideways", label: "Sideways" },
  ];

  const bucket = isBucketList(trip);
  const planPath = bucket
    ? `t/${trip.id}/panels`
    : `t/${trip.id}/d/${currentDate ?? days[0]?.date ?? ""}`;
  // Five tabs for every trip. Older links (info, note, saves, undated) land on the tab they belong to.
  const TAB_OF: Record<string, string> = {
    overview: "overview",
    info: "overview",
    note: "overview",
    settings: "overview",
    d: "plan",
    days: "plan",
    ideas: "plan",
    plan: "plan",
    panels: bucket ? "plan" : "hub",
    cat: "plan",
    inbox: "plan",
    map: "plan",
    i: "plan",
    bookings: "bookings",
    budget: "budget",
    journal: "journal",
    saves: "journal",
    undated: "journal",
  };
  const tab = TAB_OF[section ?? ""] ?? "plan";
  const tabs = [
    {
      key: "overview",
      label: "Overview",
      icon: Compass,
      path: `t/${trip.id}/overview`,
      n: undefined as number | undefined,
    },
    {
      key: "plan",
      label: "Plan",
      icon: CalendarDays,
      path: planPath,
      n: bucket ? undefined : counts?.inbox,
    },
    {
      key: "bookings",
      label: "Bookings",
      icon: Ticket,
      path: `t/${trip.id}/bookings`,
      n: undefined,
    },
    {
      key: "budget",
      label: "Budget",
      icon: Wallet,
      path: `t/${trip.id}/budget`,
      n: undefined,
    },
    {
      key: "journal",
      label: "Journal",
      icon: BookOpen,
      path: `t/${trip.id}/journal`,
      n: bucket ? undefined : counts?.undated,
    },
  ];
  const subTabs =
    tab === "plan" &&
    section !== "i" &&
    section !== "cat" &&
    section !== "days" &&
    section !== "ideas"
      ? bucket
        ? [
            { key: "panels", label: "Categories", path: `t/${trip.id}/panels` },
            { key: "plan", label: "All ideas", path: `t/${trip.id}/plan` },
            { key: "map", label: "Map", path: `t/${trip.id}/map` },
          ]
        : [
            { key: "d", label: "Days", path: planPath },
            {
              key: "inbox",
              label: counts?.inbox ? `Ideas (${counts.inbox})` : "Ideas",
              path: `t/${trip.id}/inbox`,
            },
            { key: "map", label: "Map", path: `t/${trip.id}/map` },
          ]
      : null;

  // Name and icon of the page behind each panel, for its green band header.
  const catTitle =
    section === "cat" && arg
      ? (tripCategories(trip).find((c) => c.id === arg) ?? categoryById(arg))
      : null;
  const PAGES: Record<string, { title: string; icon?: string }> = {
    d: { title: "Itinerary", icon: "route" },
    days: { title: "Itinerary", icon: "route" },
    ideas: { title: "All ideas", icon: "ideas" },
    inbox: { title: "Itinerary", icon: "route" },
    plan: { title: "Saved", icon: "tag" },
    map: { title: "Map", icon: "compass" },
    budget: { title: "Budget", icon: "wallet" },
    journal: { title: "Journal", icon: "journal" },
    saves: { title: "Journal", icon: "journal" },
    undated: { title: "Photos with no day", icon: "journal" },
    bookings: { title: "Trip documents", icon: "documents" },
    settings: { title: "Trip settings" },
    overview: { title: "Overview" },
    info: { title: "Overview" },
    note: { title: "Pinned note" },
    i: { title: "Saved place" },
  };
  const page = catTitle
    ? { title: catTitle.label, icon: catTitle.icon }
    : (PAGES[section ?? ""] ?? { title: trip.title });

  // A dated trip's journal is its own dark screen (26 Dec mockup frames 2 and 3b); bucket lists have none.
  if ((section === "journal" || section === "saves") && !bucket)
    return section === "journal" && arg === "edit" ? (
      <PageEditor trip={trip} days={days} date={route[4]} />
    ) : (
      <JournalView
        trip={trip}
        days={days}
        undated={counts?.undated ?? 0}
        onOpenDay={(date) => {
          setLayoutPick("sideways");
          go(`t/${trip.id}/d/${date}`);
        }}
      />
    );

  if (section === "panels")
    return bucket ? (
      <CategoryPanels trip={trip} />
    ) : (
      <TripPanels
        trip={trip}
        firstDay={
          days.find((d) => d.date === todayIn(trip.timeZone))?.date ??
          days[0]?.date ??
          null
        }
      />
    );

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col lg:max-w-6xl lg:flex-row lg:gap-10 lg:px-6">
      {/* Desktop: the trip and its five tabs sit in a sidebar instead of the bottom bar. */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-60 lg:shrink-0 lg:flex-col lg:gap-1 lg:py-6">
        <button
          className="mb-3 flex items-center gap-1.5 self-start rounded-full px-2 py-1 text-sm text-muted hover:bg-ink/5"
          onClick={() => go("trips")}
        >
          <ArrowLeft size={16} /> All trips
        </button>
        <button
          className="mb-5 px-2 text-left"
          onClick={() => go(`t/${trip.id}/panels`)}
        >
          <p className="font-serif text-3xl leading-tight tracking-tight">
            {trip.title}
          </p>
          <p className="mt-1 text-sm text-muted">
            {bucket
              ? "Bucket list · no dates yet"
              : `${prettyDate(trip.startDate, false)} – ${prettyDate(trip.endDate, false)}`}
          </p>
        </button>
        <nav aria-label="Trip">
          <ul className="space-y-0.5">
            {tabs.map((t) => {
              const active = tab === t.key;
              const Icon = t.icon;
              return (
                <li key={t.key}>
                  <button
                    onClick={() => go(t.path)}
                    aria-current={active ? "page" : undefined}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] transition ${active ? "bg-ink text-paper" : "text-ink/80 hover:bg-ink/5"}`}
                  >
                    <Icon size={18} strokeWidth={active ? 2.2 : 1.8} />
                    <span className="flex-1">{t.label}</span>
                    {!!t.n && (
                      <span
                        className={`min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold ${active ? "bg-paper text-ink" : "bg-accent text-white"}`}
                      >
                        {t.n}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        <button
          onClick={() => setCaptureOpen(true)}
          className="mt-6 flex items-center justify-center gap-2 rounded-full bg-[var(--sj-accent)] px-4 py-3 text-sm font-medium text-[var(--sj-accent-fg)] shadow-sm transition hover:brightness-95"
        >
          <Plus size={18} /> Add photos, a link or a note
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col lg:max-w-2xl">
        {/* Phones: the page behind a panel gets a green band header with a pill back to the panels. */}
        <header className="lg:hidden">
          <PageBand
            back={placeName(trip)}
            onBack={() => go(`t/${trip.id}/panels`)}
            icon={
              page.icon ? (
                <CategoryIcon icon={page.icon} size={28} weight="light" />
              ) : undefined
            }
            title={page.title}
            right={
              section === "plan" ? (
                <button
                  onClick={() => setSaving(true)}
                  className="grid h-12 w-12 place-items-center"
                  aria-label="Save something new"
                >
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-[#FFF9F3] text-[#2B3A26] shadow-[0_2px_8px_rgba(0,0,0,0.25)]">
                    <Plus size={20} />
                  </span>
                </button>
              ) : undefined
            }
            sub={
              bucket
                ? "Bucket list"
                : `${prettyDate(trip.startDate, false)} – ${prettyDate(trip.endDate, false)}`
            }
          />
        </header>
        <div
          className="sticky top-0 z-30 backdrop-blur"
          style={{ background: "var(--sj-trips-bg)" }}
        >
          {subTabs && (
            <div
              className="flex gap-1 px-4 pb-2 pt-2 lg:px-0 lg:pt-5"
              role="tablist"
              aria-label="Plan views"
            >
              {subTabs.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={section === t.key}
                  onClick={() => go(t.path, true)}
                  className={`hit relative min-h-10 rounded-full px-4 py-1.5 text-sm font-medium ${section === t.key ? "bg-[var(--sj-olive)] text-[var(--sj-olive-fg)]" : "text-muted hover:bg-ink/5"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
          {section === "d" && layout === "sideways" && (
            <div className="lg:hidden">
              <WeekStrip
                days={days}
                current={currentDate}
                today={todayIn(trip.timeZone)}
                filled={counts?.filled}
                onPick={(d) => go(`t/${trip.id}/d/${d.date}`, true)}
              />
            </div>
          )}
          {section === "d" && layout === "sideways" && (
            <div className="hidden lg:block">
              <DayStrip
                stripRef={stripRef}
                days={days}
                current={currentDate}
                today={todayIn(trip.timeZone)}
                filled={counts?.filled}
                onPick={(d) => go(`t/${trip.id}/d/${d.date}`, true)}
              />
            </div>
          )}
        </div>

        <main
          className="flex-1 px-4 pb-44 pt-4 lg:px-0 lg:pb-16 lg:pt-6"
          style={{ background: section === "d" && layout === "highlights" ? "#1C1C1A" : "var(--sj-trips-bg)" }}
        >
          {section === "d" && (
            // The layout switch scrolls away with the page; only the week strip stays pinned, so
            // the pinned part doesn't cover the stops (Mahlet, 26 Dec: "overlaid, mixed up").
            <div className="-mt-2 mb-3">
              <SegmentedTabs
                label="Itinerary layout"
                tone="olive"
                options={layoutOptions}
                value={layout}
                onChange={setLayout}
              />
            </div>
          )}
          {section === "d" && layout !== "sideways" && covers && (
            layout === "wheel" ? (
              <WheelView trip={trip} covers={covers} onOpenDay={openDay} />
            ) : (
              <HighlightsView trip={trip} covers={covers} onOpenDay={openDay} />
            )
          )}
          {section === "d" && layout === "sideways" && day && (
            <DayView
              trip={trip}
              day={day}
              dayNumber={dayIndex + 1}
              onPrev={
                dayIndex > 0
                  ? () => go(`t/${trip.id}/d/${days[dayIndex - 1].date}`, true)
                  : undefined
              }
              onNext={
                dayIndex < days.length - 1
                  ? () => go(`t/${trip.id}/d/${days[dayIndex + 1].date}`, true)
                  : undefined
              }
            />
          )}
          {section === "cat" && arg && (
            <CategoryList
              trip={trip}
              catId={arg}
              onAdd={() => setCaptureOpen(true)}
            />
          )}
          {section === "days" && (
            <RoughDayView trip={trip} n={Math.max(1, Number(arg) || 1)} />
          )}
          {section === "ideas" && <IdeasPile trip={trip} />}
          {section === "plan" && (
            <SavedView trip={trip} onAdd={() => setSaving(true)} />
          )}
          {tab === "journal" && bucket && <SavesView trip={trip} />}
          {section === "undated" && !bucket && <UndatedView trip={trip} days={days} />}
          {section === "inbox" && <InboxView trip={trip} days={days} />}
          {section === "bookings" && <BookingsView trip={trip} />}
          {section === "budget" && <BudgetView trip={trip} />}
          {section === "map" && <MapView trip={trip} />}
          {section === "note" && <PinnedNoteView trip={trip} />}
          {section === "i" && arg && (
            <ItemDetail trip={trip} itemId={arg} days={days} />
          )}
          {section === "settings" && <TripSettings trip={trip} />}
          {(section === "info" || section === "overview") && (
            <TripInfo trip={trip} />
          )}
        </main>
      </div>

      {/* On Saved, the plus sits at the top (Mahlet, 23 Dec), so the round add button stays off. */}
      <SaveSheet
        open={saving}
        onClose={() => setSaving(false)}
        tripId={trip.id}
      />
      <div className={`pointer-events-none fixed inset-x-0 bottom-28 z-40 mx-auto max-w-md justify-end px-4 pb-[env(safe-area-inset-bottom)] lg:hidden ${section === "plan" ? "hidden" : "flex"}`}>
        <button
          onClick={() => setCaptureOpen(true)}
          aria-label="Add photos, a link or a note"
          className="pointer-events-auto grid h-14 w-14 place-items-center rounded-full bg-[var(--sj-accent)] text-[var(--sj-accent-fg)] shadow-[0_10px_24px_-8px_rgba(60,30,45,0.55)] transition active:scale-95"
        >
          <Plus size={28} />
        </button>
      </div>

      <CaptureSheet
        open={captureOpen}
        onClose={() => setCaptureOpen(false)}
        trip={trip}
        day={section === "d" ? (day ?? null) : null}
      />
    </div>
  );
}
