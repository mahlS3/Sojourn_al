/**
 * Journal templates and page layouts (Mahlet, 26 Dec mockup frames 3 and 3b).
 * A page is a layout of photo boxes and one caption line; the photos in each box and the caption
 * are kept on the trip (trip.journalPages), so they sync with the rest of the trip.
 */
import { db, patch } from "./db";
import type { JournalPage, Trip } from "./types";

export type LayoutId = "review" | "squares" | "daily" | "spread";

export type PageLayout = {
  id: LayoutId;
  label: string;
  /** CSS grid-template-areas; photo boxes are named by their ids, "t" is the caption line. */
  areas: string;
  columns: string;
  rows: string;
  boxes: string[];
};

export const LAYOUTS: PageLayout[] = [
  {
    id: "review",
    label: "Big and small",
    areas: `"a a a a b b" "a a a a c c" "t t t t t t" "d d e e f f"`,
    columns: "repeat(6, 1fr)",
    rows: "104px 104px auto 84px",
    boxes: ["a", "b", "c", "d", "e", "f"],
  },
  {
    id: "squares",
    label: "Squares",
    areas: `"a b c" "d e f" "g h i" "t t t"`,
    columns: "repeat(3, 1fr)",
    rows: "92px 92px 92px auto",
    boxes: ["a", "b", "c", "d", "e", "f", "g", "h", "i"],
  },
  {
    id: "daily",
    label: "One big",
    areas: `"a a" "t t" "b c"`,
    columns: "1fr 1fr",
    rows: "190px auto 110px",
    boxes: ["a", "b", "c"],
  },
  {
    id: "spread",
    label: "Spread",
    areas: `"a b" "a c" "t t" "d d"`,
    columns: "1fr 1fr",
    rows: "110px 110px auto 96px",
    boxes: ["a", "b", "c", "d"],
  },
];

export type TemplateId = "review" | "squares" | "daily" | "spread" | "custom";

export type JournalTemplate = {
  id: TemplateId;
  label: string;
  /** Preview picture in public/templates/canva, or null for the blank tile. */
  image: string | null;
  layout: LayoutId;
  /** A trip-wide page, or one page per day. */
  scope: "trip" | "day";
};

export const TEMPLATES: JournalTemplate[] = [
  { id: "review", label: "Trip in review", image: "/templates/canva/trip-in-review-cover.jpg", layout: "review", scope: "trip" },
  { id: "squares", label: "Trip in squares", image: "/templates/canva/trip-in-squares-grid.jpg", layout: "squares", scope: "trip" },
  { id: "daily", label: "Daily pages", image: "/templates/canva/daily-pages-blank.jpg", layout: "daily", scope: "day" },
  { id: "spread", label: "Day spread", image: "/templates/canva/wat-arun-day-04.jpg", layout: "spread", scope: "day" },
  { id: "custom", label: "Start blank", image: null, layout: "daily", scope: "trip" },
];

export const PAGE_COLOURS = ["#FBF7EF", "#FFFFFF", "#EEF1E6", "#F4E9EE"] as const;

export function templateById(id: string | null | undefined): JournalTemplate {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0];
}

export function layoutById(id: string | null | undefined): PageLayout {
  return LAYOUTS.find((l) => l.id === id) ?? LAYOUTS[0];
}

/** The key a page is stored under: "trip" for a trip-wide page, else the day's id. */
export function pageKey(dayId: string | null | undefined): string {
  return dayId ?? "trip";
}

/** The saved page, or an empty one in the trip's template layout. */
export function pageFor(trip: Pick<Trip, "journalTemplate" | "journalPages">, key: string): JournalPage {
  return trip.journalPages?.[key] ?? { layout: templateById(trip.journalTemplate).layout, photos: {}, caption: "" };
}

/** Puts a photo in a box. A photo sits in one box per page, so it leaves any box it was in. */
export function putPhoto(page: JournalPage, box: string, mediaId: string): JournalPage {
  const photos: Record<string, string> = {};
  for (const [b, m] of Object.entries(page.photos)) if (m !== mediaId) photos[b] = m;
  photos[box] = mediaId;
  return { ...page, photos };
}

export function clearBox(page: JournalPage, box: string): JournalPage {
  const photos = { ...page.photos };
  delete photos[box];
  return { ...page, photos };
}

/** Switches layout, carrying the photos over box by box in order; any that don't fit are left out. */
export function switchLayout(page: JournalPage, to: LayoutId): JournalPage {
  const from = layoutById(page.layout).boxes.map((b) => page.photos[b]).filter((m): m is string => !!m);
  const photos: Record<string, string> = {};
  layoutById(to).boxes.forEach((b, i) => {
    if (from[i]) photos[b] = from[i];
  });
  return { ...page, layout: to, photos };
}

/** Saves one page on the trip, reading the latest trip first so two quick edits don't undo each other. */
export async function savePage(tripId: string, key: string, page: JournalPage): Promise<void> {
  const d = db();
  await d.transaction("rw", [d.trips, d.outbox], async () => {
    const trip = await d.trips.get(tripId);
    if (!trip) return;
    await patch("trips", tripId, { journalPages: { ...trip.journalPages, [key]: page } });
  });
}
