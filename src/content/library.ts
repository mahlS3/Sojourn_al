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
  square?: boolean; // preview is square rather than A4
};

const themes = [
  { id: "vintage", name: "Vintage", swatch: "#a4472f" },
  { id: "cream", name: "Cream", swatch: "#d9c7a0" },
  { id: "mocha", name: "Mocha", swatch: "#7a5340" },
];

const layouts = [
  { id: "trip", name: "Trip at a glance", blurb: "Where, when, who, and one moment to keep." },
  // "Today" was replaced by Mahlet's own blank day pages above.
  { id: "expenses", name: "Expense log", blurb: "Every baht, yen or euro in one place." },
  { id: "packing", name: "Packing list", blurb: "Six groups, tick and forget." },
];

/** Mahlet's own Canva designs: the blanks are the downloads, the photo-filled ones are examples. */
const canva = (slug: string, name: string, blurb: string, extra: Partial<TemplatePage> = {}): TemplatePage => ({
  slug: `canva-${slug}`,
  name,
  blurb,
  group: "My trip in review",
  swatch: "#4a2337",
  preview: `/templates/canva/${slug}.jpg`,
  file: `/templates/canva/${slug}.pdf`,
  format: "PDF",
  ...extra,
});

const canvaPages: TemplatePage[] = [
  canva("trip-in-review-kit", "My trip in review, full kit", "All five pages in one PDF: the review spread, two photo grids and two sticker sheets.", {
    preview: "/templates/canva/trip-in-review-cover.jpg",
    format: "PDF · 5 pages",
    square: true,
  }),
  canva("trip-in-review-spread", "Trip in review", "Polaroid frames, top three moments and would I go back?"),
  canva("trip-in-squares-grid", "My trip in squares", "A plum grid of small photo squares, notes and flowers."),
  canva("trip-in-squares-big", "Trip in big squares", "The same plum grid with bigger photo frames."),
  canva("sticker-sheet-1", "Sticker sheet: Bangkok bits", "Flowers, stamps, a tuk-tuk, papers and pins."),
  canva("sticker-sheet-2", "Sticker sheet: tapes and charms", "Washi tapes, tags, clips, wax seals, bows and pressed leaves."),
  canva("trip-in-squares-bangkok", "Trip in squares, Bangkok", "Filled in with the Bangkok photos, as an example to copy."),
  canva("trip-in-review-bangkok", "Trip in review, Bangkok", "The review spread and both photo grids, filled in with the Bangkok trip.", {
    format: "PDF · 3 pages",
  }),
  canva("daily-pages-blank", "Today's adventure, blank day pages", "Two blank day layouts with photo frames, captions and three things for the day, plus a sticker sheet.", {
    group: "Day pages",
    swatch: "#c9a15a",
    format: "PDF · 3 pages",
  }),
  canva("wat-arun-day-04", "Day 04: Wat Arun, free sample", "A filled-in day page from Bangkok, a second layout and a sheet of stickers to cut out.", {
    group: "Day pages",
    swatch: "#c9a15a",
    format: "PDF · 3 pages",
  }),
];


/** The Matcha, Nightlife and Nature sets, made by scripts/make-vibe-templates.ts. */
const vibe = (set: string, group: string, swatch: string, items: [string, string, string][]): TemplatePage[] => [
  {
    slug: `${set}-set`,
    name: `The ${group.toLowerCase()} set`,
    blurb: `A cover and all three ${group.toLowerCase()} pages in one PDF.`,
    group,
    swatch,
    preview: `/templates/vibes/${set}-set.png`,
    file: `/templates/vibes/${set}-set.pdf`,
    format: "PDF · 4 pages",
  },
  ...items.map(([slug, name, blurb]) => ({
    slug: `${set}-${slug}`,
    name,
    blurb,
    group,
    swatch,
    preview: `/templates/vibes/${set}-${slug}.png`,
    file: `/templates/vibes/${set}-${slug}.pdf`,
    format: "PDF",
  })),
];

const vibePages: TemplatePage[] = [
  ...vibe("matcha", "Matcha", "#8fa86a", [
    ["cafe-crawl", "Café crawl", "Four stops, what you ordered, the price and whether you'd go back."],
    ["tasting-notes", "Matcha tasting notes", "Grade, colour, bitter to sweet, and a score for three cups."],
    ["slow-morning", "Slow morning", "Two photos, what you sipped, overheard and a thought to keep."],
  ]),
  ...vibe("nightlife", "Nightlife", "#1f1d4a", [
    ["night-out", "Night out", "The crew, the route stop by stop, and the next-morning verdict."],
    ["night-market", "Night market crawl", "Six stalls: what you ate, how spicy, and the one you'd fly back for."],
    ["gig-setlist", "Gig & setlist", "Ticket, setlist, the song stuck in your head, and an encore check."],
  ]),
  ...vibe("nature", "Nature", "#4f6b3e", [
    ["trail-log", "Trail log", "Distance, climb, an elevation sketch, weather and what you spotted."],
    ["field-notes", "Field notes", "Six frames to press a leaf, tape a find or sketch a bird."],
    ["wild-day", "A wild day", "One big photo, what you heard, smelled and touched, and the sky at dusk."],
  ]),
];

const generatedPages: TemplatePage[] = themes.flatMap((t) =>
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

/** Free kits designed in Canva, exported page by page as 1080x1350 PNGs. */
const kit = (id: string, group: string, swatch: string, items: [string, string][]): TemplatePage[] =>
  items.map(([file, name]) => ({
    slug: `kit-${id}-${file}`,
    name,
    group,
    swatch,
    preview: `/templates/kits/${id}/${file}.png`,
    file: `/templates/kits/${id}/${file}.png`,
    format: "PNG",
  }));

const kitPages: TemplatePage[] = [
  ...kit("mocha", "Mocha diary", "#6b4a35", [
    ["01-cover", "Mocha cover"],
    ["02-cafe-grid", "Cafe grid"],
    ["03-see-good", "See good"],
    ["04-sepia-bloom", "Sepia bloom"],
    ["05-menu-board", "Menu board"],
    ["06-start-here", "Start here"],
  ]),
  ...kit("matcha", "Matcha diary", "#4b6b4a", [
    ["01-cover", "Checker cover"],
    ["02-affirmation", "Affirmation poster"],
    ["03-grid-collage", "Grid collage"],
    ["04-now-spinning", "Now spinning"],
    ["05-checker-photo", "Checker photo"],
    ["06-start-here", "Start here"],
  ]),
  ...kit("film", "Film roll", "#1c1a18", [
    ["01-cover", "Film cover"],
    ["02-black-frames", "Contact sheet"],
    ["03-kraft-film-strips", "Slides from the trip"],
    ["04-four-frames", "Souvenirs on 35mm"],
    ["05-film-reel", "After hours"],
    ["06-start-here", "Start here"],
  ]),
  ...kit("bangkok", "Bangkok", "#243220", [
    ["01-cover", "Bangkok cover"],
    ["02-strips", "Through my phone"],
    ["03-green-hour", "Green hour"],
    ["04-slow", "Slow"],
    ["05-currently-playing", "Currently playing"],
    ["06-three-stacked", "In-between hours"],
    ["07-in-the-moment", "In the moment"],
    ["08-start-here", "Start here"],
    ["09-cafe-days", "Cafe days"],
    ["10-day-2", "Day 2 itinerary"],
  ]),
];

export const pages: TemplatePage[] = [...kitPages, ...canvaPages, ...vibePages, ...generatedPages];

/** Filter chips: one per group, in the order the pages list them. */
export const groups = [...new Map(pages.map((p) => [p.group, p.swatch])).entries()].map(([name, swatch]) => ({ name, swatch }));

/** The four pages fanned out in the home page teaser. */
export const featured = canvaPages.filter((p) => !p.square).slice(0, 4);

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
