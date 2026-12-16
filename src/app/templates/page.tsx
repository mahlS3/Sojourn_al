import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import Library from "@/components/Library";
import SiteFooter from "@/components/SiteFooter";
import JsonLd from "@/components/JsonLd";
import { pages, packs } from "@/content/library";
import { fromWebsite, GUMROAD_PRODUCTS, SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Free printable travel journal templates & stickers",
  description:
    "Free printable travel journal pages, scrapbook templates and sticker packs from Sojournal: the My trip in review kit, blank day pages, washi tape and vintage ephemera. PDF and PNG, no sign-up.",
  alternates: { canonical: "/templates" },
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "CollectionPage",
      "@id": `${SITE_URL}/templates#page`,
      name: "Free printable travel journal templates & stickers",
      url: `${SITE_URL}/templates`,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: [...pages, ...packs].map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          item: {
            "@type": "CreativeWork",
            name: p.name,
            image: `${SITE_URL}${p.preview}`,
            url: `${SITE_URL}${p.file}`,
            isAccessibleForFree: true,
            creator: { "@id": `${SITE_URL}/#organization` },
          },
        })),
      },
    },
    ...GUMROAD_PRODUCTS.map((g) => ({
      "@type": "Product",
      name: g.name,
      description: g.note,
      image: `${SITE_URL}${g.image}`,
      url: g.url,
      brand: { "@type": "Brand", name: SITE_NAME },
      offers: { "@type": "Offer", price: g.price, priceCurrency: "USD", availability: "https://schema.org/InStock", url: g.url },
    })),
  ],
};

export default function TemplatesPage() {
  return (
    <>
      <main className="mx-auto max-w-6xl px-6 pb-24 pt-24">
        <Link href="/" className="text-sm opacity-60 hover:opacity-100">← Sojournal</Link>
        <p className="font-hand mt-6 text-2xl text-[var(--accent)]">Free, forever</p>
        <h1 className="font-serif text-5xl">Free travel journal templates &amp; stickers</h1>
        <p className="mt-3 max-w-xl text-lg opacity-75">
          Printable travel journal pages, scrapbook layouts and sticker packs. Print a page, stick things in, decorate it your way.
          Hover any item to download, no sign-up needed.
        </p>
        <div className="mt-10"><Library /></div>

        <section aria-labelledby="gumroad" className="mt-20 rounded-3xl bg-cream/50 p-8 ring-1 ring-ink/10">
          <p className="font-hand text-2xl text-accent">also on Gumroad</p>
          <h2 id="gumroad" className="font-serif text-3xl tracking-tight">Kits you can keep in one place</h2>
          <p className="mt-2 max-w-xl text-ink/75">The same pages, bundled for GoodNotes, Canva or print. The full kit is $6, and the samples are pay what you like, or nothing.</p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {GUMROAD_PRODUCTS.map((g) => (
              <a key={g.url} href={fromWebsite(g.url)} rel="noopener" className="group flex items-center gap-4 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/10 transition hover:-translate-y-0.5 hover:shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={g.image} alt={`${g.name} on Gumroad`} loading="lazy" className="size-20 shrink-0 rounded-lg object-cover" />
                <span>
                  <span className="flex items-center gap-1 font-medium">
                    {g.name} <ArrowUpRightIcon weight="bold" className="size-4 text-accent transition group-hover:translate-x-0.5" aria-hidden />
                  </span>
                  <span className="mt-1 block text-sm text-muted">{g.note}</span>
                </span>
              </a>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
      <JsonLd data={STRUCTURED_DATA} />
    </>
  );
}
