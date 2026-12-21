/**
 * Facts about the site that search engines, link previews and the footer share.
 * Set NEXT_PUBLIC_SITE_URL in Vercel when Sojournal moves to its own domain;
 * every canonical link, the sitemap and the link previews follow it.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://sojournal-studio.vercel.app").replace(/\/$/, "");

export const SITE_NAME = "Sojournal";

export const SITE_TAGLINE = "A travel journal for every taste";

export const SITE_DESCRIPTION =
  "Sojournal is a travel journal and scrapbook for every style: vintage, minimalist, emo, anime, party and more. Download free printable travel journal pages and stickers, and join the waitlist for the app.";

/** The Sojournal shop on Gumroad, and the listings that are published there. */
export const GUMROAD_STORE = "https://sojournalstudio.gumroad.com";
export const GUMROAD_KIT = "https://sojournalstudio.gumroad.com/l/iuxgwd";

/** Tags a Gumroad link users click, so their views and sales show as "website" in Gumroad analytics. */
export const fromWebsite = (url: string) => `${url}?utm_source=website`;

export const GUMROAD_PRODUCTS = [
  {
    name: "Sojournal travel scrapbook kit",
    note: "The full kit: six vintage pages from cover to trip recap, for Canva, GoodNotes or print. $6.",
    url: "https://sojournalstudio.gumroad.com/l/iuxgwd",
    image: "/templates/canva/trip-in-review-spread.jpg",
    price: "6",
  },
  {
    name: "Sojournal travel scrapbook kit, free sample",
    note: "A filled-in Bangkok day page, a blank layout and stickers. Pay what you like, or nothing.",
    url: "https://sojournalstudio.gumroad.com/l/uomdyl",
    image: "/templates/canva/wat-arun-day-04.jpg",
    price: "0",
  },
  {
    name: "Sojourn(al) travel memory pages",
    note: "The My trip in review pages, ready to print. Pay what you like, or nothing.",
    url: "https://sojournalstudio.gumroad.com/l/qicklx",
    image: "/templates/canva/trip-in-review-cover.jpg",
    price: "0",
  },
];

/** Writes structured data (schema.org JSON-LD) safely into a <script> tag. */
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
