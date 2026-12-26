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
  /** Phase 1.1 bucket-list extras. */
  priority?: "someday" | "realistic" | null;
  bestTime?: string;
  /** Rough budget for the whole trip, in `currency`. */
  budget?: number | null;
  /** Off by default: log what you actually spend, converted to `currency`. */
  trackSpending?: boolean;
  /** Category panels this trip is set up with (ids from categories.ts, or "tag:<name>"). */
  categories?: string[] | null;
  /** Shown first in the places carousel. */
  favourite?: boolean;
  /** The main place the trip is about, for weather and the map. */
  destination?: TripDestination | null;
  /** The traveller's own visa note, with the date they checked it. */
  visaNote?: string;
  visaCheckedOn?: string | null;
  packing?: PackItem[];
  /** Budget split by kind of spending, in `currency`. */
  categoryBudgets?: Partial<Record<CostCategory, number>>;
  /** Rates typed by hand: one unit of the key currency is worth this much in `currency`. */
  rates?: Record<string, number>;
  /** What a shared link shows. Bookings, documents, money and the pinned note never go in. */
  shareOptions?: ShareOptions;
  /** The journal template this trip uses (journal-pages.ts TEMPLATES id). */
  journalTemplate?: string;
  /** Laid-out journal pages: "trip" for the trip-wide page, or a day id. */
  journalPages?: Record<string, JournalPage>;
};

/** One journal page: a layout, the photo in each box (box id -> media id), one caption line. */
export type JournalPage = { layout: string; photos: Record<string, string>; caption: string; colour?: string };

export type ShareOptions = { photos: boolean; dayWords: boolean; stopNotes: boolean };
export const DEFAULT_SHARE: ShareOptions = { photos: true, dayWords: true, stopNotes: false };

export type TripDestination = { name: string; lat: number; lng: number; country: string | null; countryCode: string | null };

export type PackItem = { id: string; label: string; done: boolean; why?: string };

/** Trips linked into one multi-city journey, ordered by trip.routeOrder. */
export type Route = Base & {
  title: string;
  note: string;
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
  /** Phase 1.1: free tags such as "hidden gem" or "sights". */
  tags?: string[];
  /** Ticked off on or after the trip; the bucket list turns into the scrapbook. */
  doneAt?: number | null;
  /** Set when the item is a booking: a flight, a stay, a train, a tour… */
  booking?: Booking | null;
  /** Only me: left out of shared links and hidden from people planning with me. */
  private?: boolean;
};

export const BOOKING_KINDS = ["flight", "stay", "train", "bus", "ferry", "car", "tour", "event", "other"] as const;
export type BookingKind = (typeof BOOKING_KINDS)[number];

export type Booking = {
  kind: BookingKind;
  /** Confirmation or booking number. */
  ref: string;
  /** Airline, hotel, operator… */
  provider: string;
  from: string;
  to: string;
  /** YYYY-MM-DD in the trip's zone; null when not known yet. */
  date: string | null;
  endDate: string | null;
  endTime: string | null;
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
  /** Spending tracking: what one unit of `currency` was worth in the trip's currency when logged. */
  rateToTrip?: number | null;
  spentOn?: string | null; // YYYY-MM-DD
  category?: CostCategory | null;
};

export const COST_CATEGORIES = ["stay", "food", "transport", "activities", "shopping", "other"] as const;
export type CostCategory = (typeof COST_CATEGORIES)[number];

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
  /** Only me: left out of shared links and hidden from people planning with me. */
  private?: boolean;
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

export const DOC_KINDS = ["ticket", "booking", "visa", "passport", "insurance", "other"] as const;
export type DocKind = (typeof DOC_KINDS)[number];

/** A document (ticket, visa, insurance…). tripId is a trip, or MY_DOCS for the person's own documents. Kept on this phone only. */
export type DocRow = {
  id: string;
  tripId: string;
  itemId: string | null;
  name: string;
  kind: DocKind;
  mime: string;
  size: number;
  blob: Blob;
  createdAt: number;
  /** When it runs out, as YYYY-MM (passports, insurance). Optional. */
  expires?: string | null;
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
  "routes",
] as const;
export type SyncedTable = (typeof SYNCED_TABLES)[number];
