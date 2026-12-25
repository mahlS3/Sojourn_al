import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { guessBooking, parseAmount } from "../booking-text";
import { bookingTitle, saveBooking } from "../bookings";
import { db } from "../db";
import { budgetSummary } from "../money";
import { createTrip, setTripDates } from "../trip";
import type { Cost } from "../types";

describe("pasted confirmations", () => {
  it("reads an e-ticket with Departure and Arrival lines (text taken from a PDF)", () => {
    const g = guessBooking(
      "Your flight booking is confirmed\nBooking reference: K7Q26Q\nFlight SL 628\nDeparture: Mon 6 Oct 2026 08:45 Bangkok (BKK)\nArrival: Mon 6 Oct 2026 10:05 Chiang Mai (CNX)\nSeat 23A\nTotal paid: THB 2,450",
      2026,
    );
    expect(g.kind).toBe("flight");
    expect(g.ref).toBe("K7Q26Q");
    expect(g.from).toBe("Bangkok (BKK)");
    expect(g.to).toBe("Chiang Mai (CNX)");
    expect(g.date).toBe("2026-10-06");
    expect(g.startTime).toBe("08:45");
  });
  it("reads a flight", () => {
    const g = guessBooking(
      `Your flight is confirmed
Booking reference: XK7QPL
Flight ET 628  ADD → BKK
Departure: 20 Dec 2026 at 00:35
Arrival: 20 Dec 2026 14:10
Total paid: USD 612.40`,
    );
    expect(g.kind).toBe("flight");
    expect(g.ref).toBe("XK7QPL");
    expect(g.from).toBe("ADD");
    expect(g.to).toBe("BKK");
    expect(g.provider).toBe("ET 628");
    expect(g.date).toBe("2026-12-20");
    expect(g.startTime).toBe("00:35");
    expect(g.price).toBe(612.4);
    expect(g.currency).toBe("USD");
  });

  it("reads a hotel stay", () => {
    const g = guessBooking(
      `Reservation confirmed
Hotel: Casa Azul Lisbon
Confirmation number: 48213977
Check-in: Saturday, March 14, 2027 from 3:00 PM
Check-out: Tuesday, March 17, 2027 until 11:00 AM
3 nights, 1 room
Total price: €423,50`,
    );
    expect(g.kind).toBe("stay");
    expect(g.ref).toBe("48213977");
    expect(g.provider).toBe("Casa Azul Lisbon");
    expect(g.date).toBe("2027-03-14");
    expect(g.startTime).toBe("15:00");
    expect(g.endDate).toBe("2027-03-17");
    expect(g.endTime).toBe("11:00");
    expect(g.price).toBe(423.5);
    expect(g.currency).toBe("EUR");
  });

  it("reads amounts written different ways", () => {
    expect(parseAmount("1,234.50")).toBe(1234.5);
    expect(parseAmount("1.234,50")).toBe(1234.5);
    expect(parseAmount("1 234")).toBe(1234);
  });
});

describe("bookings and the budget", () => {
  it("puts a booking on its day once the trip has dates, and counts its price", async () => {
    const trip = await createTrip({ title: "TEST Lisbon", startDate: "", endDate: "", timeZone: "Europe/Lisbon", currency: "EUR" });
    const stay = await saveBooking(trip, {
      kind: "stay",
      ref: "48213977",
      provider: "Casa Azul",
      from: "",
      to: "",
      date: "2027-03-14",
      startTime: "15:00",
      endDate: "2027-03-17",
      endTime: "11:00",
      price: 423.5,
      currency: "EUR",
    });
    expect(stay.dayId).toBeNull();
    expect(bookingTitle(stay.booking!)).toBe("Casa Azul");

    const dated = await setTripDates(trip, "2027-03-13", "2027-03-18");
    const moved = await db().items.get(stay.id);
    const day = await db().days.get(moved!.dayId!);
    expect(day?.date).toBe("2027-03-14");

    await saveBooking(dated!, {
      kind: "flight",
      ref: "XK7",
      provider: "TP 123",
      from: "ADD",
      to: "LIS",
      date: "2027-03-13",
      startTime: "08:00",
      endDate: null,
      endTime: null,
      price: 300,
      currency: "USD",
    });
    const costs = (await db().costs.where("tripId").equals(trip.id).toArray()) as Cost[];
    const noRate = budgetSummary({ ...dated!, budget: 1000 }, costs);
    expect(noRate.planned).toBe(423.5);
    expect(noRate.missingRates).toEqual(["USD"]);

    const withRate = budgetSummary({ ...dated!, budget: 1000, rates: { USD: 0.9 }, categoryBudgets: { food: 200 } }, costs);
    expect(withRate.planned).toBe(693.5);
    expect(withRate.left).toBe(306.5);
    expect(withRate.lines.find((l) => l.category === "transport")?.planned).toBe(270);
    expect(withRate.lines.find((l) => l.category === "food")?.budget).toBe(200);
  });
});

describe("guessBooking reads the place from a sentence", () => {
  it("finds the hotel in 'reservation at … is confirmed'", async () => {
    const { guessBooking } = await import("../booking-text");
    const g = guessBooking("Your hotel reservation at TEST Riverside Hotel is confirmed.\nCheck-in: 2 December 2026 15:00");
    expect(g.kind).toBe("stay");
    expect(g.provider).toBe("TEST Riverside Hotel");
  });
});
