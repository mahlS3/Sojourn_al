/**
 * Printable pages shown on /templates and in the home page teaser.
 * Each one is a preview image plus the file people download.
 * To swap in new designs (for example Canva exports), put the files in
 * public/templates/ and list them here; nothing else needs to change.
 */
export type TemplatePage = {
  slug: string;
  name: string;
  blurb?: string;
  group: string; // shown as a filter chip
  swatch?: string; // chip colour
  preview: string; // image path under public/
  file: string; // download path under public/
  format: string; // shown on the download button, e.g. "PDF"
};

const themes = [
  { id: "plum", name: "Plum", swatch: "#7b3f6e" },
  { id: "vintage", name: "Vintage", swatch: "#a4472f" },
  { id: "cream", name: "Cream", swatch: "#d9c7a0" },
  { id: "mocha", name: "Mocha", swatch: "#7a5340" },
];

const layouts = [
  { id: "trip", name: "Trip at a glance", blurb: "Where, when, who, and one moment to keep." },
  { id: "today", name: "Today", blurb: "One page a day, two photo boxes and room to ramble." },
  { id: "expenses", name: "Expense log", blurb: "Every baht, yen or euro in one place." },
  { id: "packing", name: "Packing list", blurb: "Six groups, tick and forget." },
];

export const pages: TemplatePage[] = themes.flatMap((t) =>
  layouts.map((l) => ({
    slug: `${t.id}-${l.id}`,
    name: l.name,
    blurb: l.blurb,
    group: t.name,
    swatch: t.swatch,
    preview: `/templates/${t.id}-${l.id}.png`,
    file: `/templates/${t.id}-${l.id}.pdf`,
    format: "PDF",
  })),
);

/** Filter chips: one per group, in the order the pages list them. */
export const groups = [...new Map(pages.map((p) => [p.group, p.swatch])).entries()].map(([name, swatch]) => ({ name, swatch }));

/** The four pages fanned out in the home page teaser. */
export const featured = pages.filter((_, i) => i % Math.max(1, Math.floor(pages.length / 4)) === 0).slice(0, 4);

import { pngAssets } from "./assets.generated";

export type Asset = { slug: string; name: string; kind: string; src: string; format: string };

const svgAssets: Asset[] = [
  { slug: "star", name: "Starburst", kind: "Sticker" },
  { slug: "heart", name: "Heart", kind: "Sticker" },
  { slug: "sun", name: "Sun", kind: "Sticker" },
  { slug: "plane", name: "Paper plane", kind: "Sticker" },
  { slug: "camera", name: "Camera", kind: "Sticker" },
  { slug: "ticket", name: "Ticket", kind: "Sticker" },
  { slug: "stamp", name: "Postage stamp", kind: "Sticker" },
  { slug: "polaroid", name: "Polaroid frame", kind: "Frame" },
  { slug: "tag", name: "Label tag", kind: "Frame" },
  { slug: "tape-plum", name: "Washi tape · plum", kind: "Tape" },
  { slug: "tape-mustard", name: "Washi tape · mustard", kind: "Tape" },
  { slug: "tape-sage", name: "Washi tape · sage", kind: "Tape" },
  { slug: "tape-mocha", name: "Washi tape · mocha", kind: "Tape" },
].map((a) => ({ ...a, src: `/assets/${a.slug}.svg`, format: "SVG" }));

/** Every single sticker people can download, newest packs first. */
export const assets: Asset[] = [...pngAssets, ...svgAssets];

/** Filter chips for the assets tab. */
export const assetKinds = [...new Set(assets.map((a) => a.kind))];

/** Whole packs as one zip each. */
export const packs = [
  { slug: "ephemera-stickers", name: "Ephemera sticker pack", note: "24 stickers: film strip, brass compass, wax seals, washi tape and more.", preview: "/downloads/ephemera-stickers-preview.png", file: "/downloads/ephemera-stickers.zip", size: "1.1 MB" },
  { slug: "vintage-stickers", name: "Vintage sticker pack", note: "43 stickers: tapes, bows, pressed leaves, brass charms.", preview: "/downloads/vintage-stickers-preview.png", file: "/downloads/vintage-stickers.zip", size: "1 MB" },
  { slug: "bangkok-stickers", name: "Bangkok stickers & photos", note: "The blue orchid, brass 9, bronze pig and coffee lid, cut out, plus three photos.", preview: "/images/stickers/blue-orchid.png", file: "/downloads/bangkok-stickers-and-photos.zip", size: "9.7 MB" },
  { slug: "bangkok-board-photos", name: "Bangkok board photos", note: "Eight photos from the trip, ready to print for a mood board.", preview: "/images/story/bangkok-sunrise.jpg", file: "/downloads/bangkok-board-photos.zip", size: "5.7 MB" },
];
