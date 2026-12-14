/**
 * The trip journal's data model (Phase 1). Everything lives on the device in IndexedDB,
 * one document per trip, with photo and file bytes stored separately (see store.ts).
 * Names follow section 4 of the build plan.
 */

export type ItemType = "place" | "food" | "stay" | "transport" | "activity" | "booking" | "note" | "link";
export type ItemStatus = "idea" | "planned" | "booked" | "needs_confirming" | "done" | "skipped";
export type Verdict = "go_back" | "fine" | "avoid";

export const ITEM_TYPES: { value: ItemType; label: string }[] = [
  { value: "place", label: "Place" },
  { value: "food", label: "Food" },
  { value: "stay", label: "Stay" },
  { value: "transport", label: "Transport" },
  { value: "activity", label: "Activity" },
  { value: "booking", label: "Booking" },
  { value: "note", label: "Note" },
  { value: "link", label: "Link" },
];

export const STATUSES: { value: ItemStatus; label: string }[] = [
  { value: "idea", label: "Idea" },
  { value: "planned", label: "Planned" },
  { value: "booked", label: "Booked" },
  { value: "needs_confirming", label: "Needs confirming" },
  { value: "done", label: "Done" },
  { value: "skipped", label: "Skipped" },
];

export const VERDICTS: { value: Verdict; label: string }[] = [
  { value: "go_back", label: "Go back" },
  { value: "fine", label: "Fine" },
  { value: "avoid", label: "Avoid" },
];

/** A file kept only on this device (a booking PDF, a passport copy). Bytes live under att:{id}. */
export interface Attachment {
  id: string;
  name: string;
  mime: string;
  size: number;
}

export interface Place {
  id: string;
  name: string;
  lat?: number;
  lng?: number;
  address?: string;
  googleMapsUrl?: string;
  sourceUrl?: string;
}

export interface Review {
  rating: number; // 0 to 5
  whatIHad: string;
  thoughts: string;
  verdict?: Verdict;
  photoId?: string;
}

export interface LinkPreview {
  url: string;
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
}

export interface Item {
  id: string;
  /** null = the inbox */
  dayId: string | null;
  type: ItemType;
  title: string;
  /** Trip-local wall clock, "HH:MM" */
  start?: string;
  end?: string;
  hardTime: boolean;
  hardTimeChecked: boolean;
  status: ItemStatus;
  placeId?: string;
  note: string;
  link?: LinkPreview;
  attachments: Attachment[];
  plannedCost?: number;
  actualCost?: number;
  review?: Review;
  createdAt: string;
  updatedAt: string;
}

export interface Day {
  id: string;
  /** "YYYY-MM-DD" in the trip's time zone */
  date: string;
  title: string;
  note: string;
  threeWords: string;
  /** Keep money off this day's page (the Koh Larn day is a story, not a receipt) */
  hideAmounts?: boolean;
}

export type DateSource = "exif_original" | "exif_digitized" | "filename" | "file_date" | "item_match" | "manual" | "none";

export interface Media {
  id: string;
  kind: "photo" | "screenshot";
  name: string;
  mime: string;
  size: number;
  width?: number;
  height?: number;
  /** Trip-local date and time. null date = the undated pile; never filled with "now". */
  date: string | null;
  time: string | null;
  dateSource: DateSource;
  /** true when the date is a guess the user should check (file dates) */
  check: boolean;
  /** Offset written in the photo, e.g. "+03:00", when there was one */
  tzOffset?: string;
  lat?: number;
  lng?: number;
  placeId?: string;
  itemId?: string;
  caption?: string;
  hasPreview: boolean;
  /** Capture time and upload time are kept separately */
  addedAt: string;
  visibility: "private";
}

export interface ChecklistEntry {
  id: string;
  text: string;
  done: boolean;
  /** For documents: an expiry or due date, "YYYY-MM-DD" */
  due?: string;
  note?: string;
  attachments?: Attachment[];
}

export type ChecklistKind = "documents" | "packing" | "gifts";

export interface Extra {
  id: string;
  dayId: string;
  label: string;
  amount: number;
}

export interface Trip {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  /** IANA zone, e.g. "Asia/Bangkok" */
  timeZone: string;
  currency: string;
  coverMediaId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TripDoc {
  version: 1;
  trip: Trip;
  days: Day[];
  items: Item[];
  places: Place[];
  media: Media[];
  note: { body: string; attachments: Attachment[] };
  checklists: Record<ChecklistKind, ChecklistEntry[]>;
  extras: Extra[];
}

export interface TripSummary {
  id: string;
  title: string;
  startDate: string;
  endDate: string;
  coverMediaId?: string;
  updatedAt: string;
}
