import type { Metadata } from "next";
import TripsApp from "@/components/journal/TripsApp";

export const metadata: Metadata = {
  title: "Trip journal · Sojournal",
  description: "Capture a trip as it happens: photos land on their day, plans and bookings in one place, and any day goes out as a Story.",
};

export default function TripsPage() {
  return (
    <main className="mx-auto min-h-dvh w-full max-w-2xl px-4 pb-16 pt-24">
      <TripsApp />
    </main>
  );
}
