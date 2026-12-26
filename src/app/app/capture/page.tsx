import type { Metadata, Viewport } from "next";
import JournalApp from "@/journal/ui/JournalApp";

// Home-screen shortcuts land here (/app/capture?mode=note). Same app as /app; it moves the address
// onto its own #/capture route. Offline, the service worker serves the cached app at this address.
export const metadata: Metadata = { title: "Sojournal", robots: { index: false } };
export const viewport: Viewport = { themeColor: "#fdfcfa", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function CapturePage() {
  return <JournalApp />;
}
