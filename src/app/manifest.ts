import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sojournal",
    short_name: "Sojournal",
    description: "A travel journal that keeps your days, photos and plans together, even offline.",
    id: "/app",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    background_color: "#fdfcfa",
    theme_color: "#fdfcfa",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    // Press and hold the app icon (mockup 26 Dec, frame 11). A query, not a #hash: shortcut urls
    // with a hash don't open reliably; the app moves these onto its #/capture route.
    shortcuts: [
      { name: "Quick note", short_name: "Note", description: "Saves under today of your trip", url: "/app/capture?mode=note" },
      { name: "Photo with a note", short_name: "Photo", description: "Take it with your camera, add a line", url: "/app/capture?mode=photo" },
      { name: "Open today", short_name: "Today", description: "Straight to today's day", url: "/app/capture?mode=today" },
    ],
    // Android: "Share to Sojournal" from Instagram, TikTok, Maps or Photos, and booking PDFs from mail or files.
    share_target: {
      action: "/app/share",
      method: "POST",
      enctype: "multipart/form-data",
      params: {
        title: "title",
        text: "text",
        url: "url",
        files: [{ name: "media", accept: ["image/*", "application/pdf", ".pdf"] }],
      },
    },
  } as MetadataRoute.Manifest;
}
