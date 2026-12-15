/** Data model for Phase 1 (build plan, section 4). */

export type Base = {
  id: string;
  createdAt: number;
  updatedAt: number;
  version: number;
  /** 1 = deleted (kept as a tombstone so the delete can sync). */
  deleted?: 0 | 1;
};

export type Trip = Base & {
  title: string;
  /** YYYY-MM-DD, or "" for a bucket-list trip that has no dates yet. */
  startDate: string;
  endDate: string;
  timeZone: string; // IANA zone where the trip happens
  homeTimeZone: string | null;
  currency: string; // e.g. THB
  coverMediaId: string | null;
  visibility: "private";
  /** Phase 1.1: trips linked into one multi-city Route, in order. */
  routeId?: string | null;
  routeOrder?: number | null;
};

export type Day = Base & {
  tripId: string;
  date: string;
  title: string;
  note: string;
  threeWords: string;
};

export const ITEM_TYPES = [
  "place",
  "food",
  "stay",
  "transport",
  "activity",
  "booking",
  "note",
  "link",
] as const;
export type ItemType = (typeof ITEM_TYPES)[number];

export const ITEM_STATUSES = [
  "idea",
  "planned",
  "booked",
  "needs_confirming",
  "done",
  "skipped",
] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];

export type LinkPreview = {
  url: string;
  title: string | null;
  description: string | null;
  image: string | null;
  siteName: string | null;
};

export type Item = Base & {
  tripId: string;
  /** null = the inbox */
  dayId: string | null;
  type: ItemType;
  title: string;
  startTime: string | null; // "19:15", in the trip's zone
  endTime: string | null;
  hardTime: boolean;
  hardTimeChecked: boolean;
  status: ItemStatus;
  placeId: string | null;
  note: string;
  url: string | null;
  preview: LinkPreview | null;
  createdBy: string;
  /** Bucket-list trips: a rough day number (1, 2, 3…) before there are dates. */
  roughDay?: number | null;
};

export type Place = Base & {
  tripId: string | null;
  name: string;
  lat: number | null;
  lng: number | null;
  address: string | null;
  googleMapsUrl: string | null;
  sourceUrl: string | null;
};

export type Verdict = "go_back" | "fine" | "avoid";

export type Review = Base & {
  tripId: string;
  itemId: string;
  rating: number | null; // 1–5
  whatIHad: string;
  thoughts: string;
  verdict: Verdict | null;
};

export type Cost = Base & {
  tripId: string;
  dayId: string | null;
  /** null = an unplanned extra */
  itemId: string | null;
  payerId: string;
  plannedAmount: number | null;
  actualAmount: number | null;
  currency: string;
  note: string;
};

export type MediaKind = "photo" | "screenshot" | "scan";

export type Media = Base & {
  tripId: string;
  ownerId: string;
  kind: MediaKind;
  fileName: string;
  mime: string;
  width: number | null;
  height: number | null;
  hash: string | null;
  /** Wall clock in the trip zone, or null (undated pile). */
  capturedLocal: string | null;
  capturedDate: string | null;
  hasTime: boolean;
  captureSource: "exif_original" | "exif_digitized" | "filename" | "file_date" | "manual" | "none";
  needsCheck: boolean;
  suggestion: string | null;
  tzOffset: number | null;
  lat: number | null;
  lng: number | null;
  placeId: string | null;
  dayId: string | null;
  starred: boolean;
  /** Passport copies and the like: never leaves the device. */
  deviceOnly: boolean;
  visibility: "private";
  /** Local upload progress; not synced as data. */
  upload: "local" | "waiting" | "thumb" | "preview" | "done";
};

export type MediaLink = Base & {
  tripId: string;
  mediaId: string;
  targetType: "item" | "day" | "review" | "note";
  targetId: string;
};

export type PinnedNote = Base & {
  tripId: string;
  body: string;
  attachmentIds: string[];
};

export type BlobRow = { key: string; mediaId: string; size: "original" | "preview" | "thumb"; blob: Blob };

export type OutboxRow = {
  seq?: number;
  table: SyncedTable;
  recordId: string;
  at: number;
};

export type MetaRow = { key: string; value: unknown };

export const SYNCED_TABLES = [
  "trips",
  "days",
  "items",
  "places",
  "reviews",
  "costs",
  "media",
  "mediaLinks",
  "pinnedNotes",
] as const;
export type SyncedTable = (typeof SYNCED_TABLES)[number];
