export const story = {
  kicker: "Our story",
  title: "It started with a pile of ticket stubs.",
  // Draft copy — Mahlet, please edit freely.
  paragraphs: [
    "In December 2026, Mahlet went to Bangkok with a camera roll full of plans and a bag full of paper: boat tickets, street-food receipts, a temple map folded too many times.",
    "Back at the hotel each night she cut, glued and doodled the day into a notebook. The pages felt more like the trip than the photos did.",
    "Sojournal grew from that habit: making things with your hands, and capturing the small moments that would otherwise slip away. Not a feed to perform for. A place that's yours.",
  ],
  chips: ["Bangkok · Dec 2026", "Made by hand", "Moments, kept"],
};

export const templates = [
  { slug: "vintage-page", name: "Vintage travel page", style: "vintage", blurb: "Photo corners, a stamp box and ruled lines for a postcard-style spread." },
  { slug: "daily-log", name: "Daily log", style: "minimalist", blurb: "Morning, afternoon, evening — plus a line for the moment you want to keep." },
  { slug: "packing-list", name: "Packing checklist", style: "party", blurb: "A bold, tick-able list so nothing gets left behind." },
  { slug: "ticket-keeper", name: "Ticket & receipt keeper", style: "emo", blurb: "Dark pockets to tape in stubs, wristbands and receipts." },
  { slug: "memory-grid", name: "Memory grid", style: "anime", blurb: "Six frames with speech bubbles for the funniest moments." },
] as const;

export const styles = [
  { id: "vintage", name: "Vintage", tag: "Sepia, tape & typewriter", bg: "#efe3c8", paper: "#f8f0dc", ink: "#4a3426", accent: "#a4472f", font: "var(--font-display)", radius: 4, border: "2px dashed #a4472f55", sticker: "✉︎" },
  { id: "emo", name: "Emo", tag: "Midnight, ink & scribbles", bg: "#0e0b14", paper: "#1a1524", ink: "#e9e3f5", accent: "#c026d3", font: "var(--font-hand)", radius: 0, border: "2px solid #c026d3", sticker: "✖" },
  { id: "anime", name: "Anime", tag: "Pastel, sparkle & speech bubbles", bg: "#ffe3f1", paper: "#fff7fb", ink: "#3a2a5c", accent: "#ff6fae", font: "var(--font-sans)", radius: 24, border: "3px solid #ff6fae", sticker: "✦" },
  { id: "party", name: "Party", tag: "Confetti, neon & noise", bg: "#fff04d", paper: "#ffffff", ink: "#1b1b1b", accent: "#ff3d81", font: "var(--font-sans)", radius: 12, border: "3px solid #1b1b1b", sticker: "★" },
  { id: "minimalist", name: "Minimalist", tag: "White space & one good photo", bg: "#f4f4f2", paper: "#ffffff", ink: "#111111", accent: "#111111", font: "var(--font-sans)", radius: 0, border: "1px solid #11111122", sticker: "•" },
] as const;

export const comingSoon = [
  { id: "editor", icon: "✂️", title: "Scrapbook editor", text: "Drag, layer and stick photos, paper and stickers on a page — in any style." },
  { id: "capture", icon: "📸", title: "Trip capture", text: "Snap photos, notes and voice memos on the go. They'll be waiting on your pages." },
  { id: "planner", icon: "🗺️", title: "Trip planner", text: "Plan days and upload your documents — tickets, bookings, maps — in one place." },
  { id: "styles", icon: "🎨", title: "More styles", text: "Comic and manga are next, with more picked by you." },
] as const;
