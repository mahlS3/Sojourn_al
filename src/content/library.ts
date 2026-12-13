export const themes = [
  { id: "plum", name: "Plum", swatch: "#7b3f6e" },
  { id: "vintage", name: "Vintage", swatch: "#a4472f" },
  { id: "cream", name: "Cream", swatch: "#d9c7a0" },
  { id: "mocha", name: "Mocha", swatch: "#7a5340" },
] as const;

export const layouts = [
  { id: "trip", name: "Trip at a glance", blurb: "Where, when, who, and one moment to keep." },
  { id: "today", name: "Today", blurb: "One page a day, two photo boxes and room to ramble." },
  { id: "expenses", name: "Expense log", blurb: "Every baht, yen or euro in one place." },
  { id: "packing", name: "Packing list", blurb: "Six groups, tick and forget." },
] as const;

export const pages = themes.flatMap((t) =>
  layouts.map((l) => ({ slug: `${t.id}-${l.id}`, theme: t.id, name: l.name, blurb: l.blurb, themeName: t.name })),
);

export const assets = [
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
] as const;
