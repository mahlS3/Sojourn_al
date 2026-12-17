/**
 * Bookings: flights, stays, trains, tours… Each one is an Item with a `booking`
 * part, so it shows on the right day of the plan, and its price is a planned
 * Cost, so the budget counts it. A booking with a date but no matching day
 * (a bucket list, or a date outside the trip) waits in the inbox and moves
 * onto its day once the trip has dates.
 */
import { db, patch, remove, save, uuid } from "./db";
import { addItem } from "./trip";
import type { Booking, BookingKind, CostCategory, Item, ItemType, Trip } from "./types";

export const BOOKING_LABEL: Record<BookingKind, string> = {
  flight: "Flight",
  stay: "Stay",
  train: "Train",
  bus: "Bus",
  ferry: "Ferry",
  car: "Car hire",
  tour: "Tour",
  event: "Ticket or event",
  other: "Other",
};

export const BOOKING_EMOJI: Record<BookingKind, string> = {
  flight: "✈️",
  stay: "🛏️",
  train: "🚆",
  bus: "🚌",
  ferry: "⛴️",
  car: "🚗",
  tour: "🧭",
  event: "🎟️",
  other: "📎",
};

export function bookingCategory(kind: BookingKind): CostCategory {
  if (kind === "stay") return "stay";
  if (kind === "tour" || kind === "event") return "activities";
  if (kind === "other") return "other";
  return "transport";
}

export function bookingItemType(kind: BookingKind): ItemType {
  if (kind === "stay") return "stay";
  if (kind === "tour" || kind === "event") return "activity";
  if (kind === "other") return "booking";
  return "transport";
}

/** A short default name, like "Flight to Lisbon" or "Stay at Casa Azul". */
export function bookingTitle(b: Pick<Booking, "kind" | "provider" | "from" | "to">): string {
  const label = BOOKING_LABEL[b.kind];
  if (b.kind === "stay") return b.provider ? b.provider : "Stay";
  if (b.to) return `${label} to ${b.to}`;
  if (b.provider) return `${label}, ${b.provider}`;
  return label;
}

export type BookingInput = Booking & {
  title?: string;
  startTime: string | null;
  note?: string;
  price: number | null;
  currency: string;
};

async function dayIdFor(tripId: string, date: string | null): Promise<string | null> {
  if (!date) return null;
  const day = (await db().days.where("[tripId+date]").equals([tripId, date]).toArray()).find((d) => !d.deleted);
  return day?.id ?? null;
}

/** Creates a booking, or updates one when `itemId` is given. */
export async function saveBooking(trip: Trip, input: BookingInput, itemId?: string): Promise<Item> {
  const booking: Booking = {
    kind: input.kind,
    ref: input.ref.trim(),
    provider: input.provider.trim(),
    from: input.from.trim(),
    to: input.to.trim(),
    date: input.date || null,
    endDate: input.endDate || null,
    endTime: input.endTime || null,
  };
  const title = input.title?.trim() || bookingTitle(booking);
  const dayId = await dayIdFor(trip.id, booking.date);
  const fields = {
    type: bookingItemType(booking.kind),
    title,
    startTime: input.startTime || null,
    endTime: booking.date === booking.endDate ? booking.endTime : null,
    hardTime: booking.kind !== "stay" && !!input.startTime,
    status: "booked" as const,
    note: input.note ?? "",
    booking,
  };
  let item: Item | null;
  if (itemId) item = await patch("items", itemId, { ...fields, dayId });
  else item = await addItem(trip.id, dayId, fields);
  if (!item) throw new Error("booking not found");
  await setBookingPrice(trip, item, input.price, input.currency);
  return item;
}

async function setBookingPrice(trip: Trip, item: Item, price: number | null, currency: string) {
  const cost = (await db().costs.where("itemId").equals(item.id).toArray()).find((c) => !c.deleted);
  const category = bookingCategory(item.booking!.kind);
  const rate = currency === trip.currency ? 1 : (trip.rates?.[currency] ?? null);
  if (cost) {
    await patch("costs", cost.id, { plannedAmount: price, currency, category, dayId: item.dayId, rateToTrip: rate ?? cost.rateToTrip ?? null });
  } else if (price != null) {
    await save("costs", {
      id: uuid(),
      tripId: trip.id,
      dayId: item.dayId,
      itemId: item.id,
      payerId: "me",
      plannedAmount: price,
      actualAmount: null,
      currency,
      note: "",
      category,
      rateToTrip: rate,
    });
  }
}

export async function deleteBooking(itemId: string) {
  await remove("items", itemId);
  const costs = await db().costs.where("itemId").equals(itemId).toArray();
  for (const c of costs) if (!c.deleted) await remove("costs", c.id);
}

/** Bookings in date order; ones with no date come last. */
export function sortBookings<T extends Pick<Item, "booking" | "startTime" | "createdAt">>(list: T[]): T[] {
  const key = (i: T) => `${i.booking?.date ?? "9999"} ${i.startTime ?? "99:99"}`;
  return [...list].sort((a, b) => key(a).localeCompare(key(b)) || a.createdAt - b.createdAt);
}

/** After a trip gets (new) dates, moves each booking onto the day of its date. */
export async function placeBookingsOnDays(tripId: string) {
  const items = (await db().items.where("tripId").equals(tripId).toArray()).filter((i) => !i.deleted && i.booking?.date);
  for (const it of items) {
    const dayId = await dayIdFor(tripId, it.booking!.date);
    if (dayId && dayId !== it.dayId) await patch("items", it.id, { dayId });
  }
}
