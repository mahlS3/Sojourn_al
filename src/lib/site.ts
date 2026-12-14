/**
 * Facts about the site that search engines, link previews and the footer share.
 * Set NEXT_PUBLIC_SITE_URL in Vercel when Sojournal moves to its own domain;
 * every canonical link, the sitemap and the link previews follow it.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://sojournal-six.vercel.app").replace(/\/$/, "");

export const SITE_NAME = "Sojournal";

export const SITE_TAGLINE = "A travel journal for every taste";

export const SITE_DESCRIPTION =
  "Sojournal is a travel journal and scrapbook for every style: vintage, minimalist, emo, anime, party and more. Download free printable travel journal pages and stickers, and join the waitlist for the app.";

/** The Sojournal shop on Gumroad, and the listings that are published there. */
export const GUMROAD_STORE = "https://mshiferaw.gumroad.com";

export const GUMROAD_PRODUCTS = [
  {
    name: "Sojournal travel scrapbook kit, free sample",
    note: "A filled-in Bangkok day page, a blank layout and stickers. Pay what you like, or nothing.",
    url: "https://mshiferaw.gumroad.com/l/uomdyl",
    image: "/templates/canva/wat-arun-day-04.jpg",
  },
  {
    name: "Sojourn(al) travel memory pages",
    note: "The My trip in review pages, ready to print. Pay what you like, or nothing.",
    url: "https://mshiferaw.gumroad.com/l/qicklx",
    image: "/templates/canva/trip-in-review-cover.jpg",
  },
  // The paid kit (https://mshiferaw.gumroad.com/l/iuxgwd) is still a draft; add it here once it's published.
];

/** Writes structured data (schema.org JSON-LD) safely into a <script> tag. */
export function jsonLd(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
