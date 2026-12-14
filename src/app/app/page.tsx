import type { Metadata, Viewport } from "next";
import JournalApp from "@/journal/ui/JournalApp";

export const metadata: Metadata = {
  title: "Sojournal",
  description: "Your trips, days and photos, on your phone.",
  appleWebApp: { capable: true, title: "Sojournal", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
  robots: { index: false },
};

export const viewport: Viewport = {
  themeColor: "#f6f1e7",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function AppPage() {
  return <JournalApp />;
}
