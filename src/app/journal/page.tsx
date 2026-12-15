import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { format } from "date-fns";
import { posts } from "@/content/journal";
import SiteFooter from "@/components/SiteFooter";
import JsonLd from "@/components/JsonLd";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const TITLE = "The journal: travel journaling guides, how-tos and trip stories";
const DESCRIPTION =
  "How to keep a travel journal, what to keep for your scrapbook, how to remember every street food stall, and the Bangkok trip that started Sojournal.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/journal" },
};

export default function JournalIndex() {
  const [lead, ...rest] = posts;
  const structured = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${SITE_URL}/journal#blog`,
    name: `${SITE_NAME} journal`,
    description: DESCRIPTION,
    url: `${SITE_URL}/journal`,
    publisher: { "@id": `${SITE_URL}/#organization` },
    blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `${SITE_URL}/journal/${p.slug}`, datePublished: p.published })),
  };

  return (
    <>
      <main className="mx-auto max-w-6xl px-6 pb-24 pt-24">
        <Link href="/" className="text-sm opacity-60 hover:opacity-100">← Sojournal</Link>
        <p className="mt-6 font-hand text-2xl text-accent">eat first, write later</p>
        <h1 className="font-serif text-5xl tracking-tight">The journal</h1>
        <p className="mt-3 max-w-xl text-lg text-ink/75">
          Guides, how-tos and trip stories about keeping the small moments: street food, night buses, wrong turns and the pages that come out of them.
        </p>

        <Link href={`/journal/${lead.slug}`} className="group mt-12 grid items-center gap-8 md:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-cream shadow-xl ring-1 ring-ink/10">
            <Image src={lead.photo} alt={lead.photoAlt} fill priority sizes="(max-width: 768px) 100vw, 560px" className="object-cover transition duration-500 group-hover:scale-105" />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-muted">{lead.category} · {lead.minutes} min read</p>
            <h2 className="mt-2 font-serif text-4xl leading-tight tracking-tight group-hover:text-accent">{lead.title}</h2>
            <p className="mt-3 text-lg text-ink/75">{lead.description}</p>
          </div>
        </Link>

        <div className="mt-16 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {rest.map((p) => (
            <Link key={p.slug} href={`/journal/${p.slug}`} className="group block">
              <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-cream ring-1 ring-ink/10">
                <Image src={p.photo} alt={p.photoAlt} fill sizes="(max-width: 640px) 100vw, 280px" className="object-cover transition duration-500 group-hover:scale-105" />
              </div>
              <p className="mt-3 text-xs uppercase tracking-wider text-muted">
                {p.category} · <time dateTime={p.published}>{format(new Date(p.published), "d MMM yyyy")}</time>
              </p>
              <h2 className="mt-1 font-serif text-xl leading-snug group-hover:text-accent">{p.title}</h2>
            </Link>
          ))}
        </div>
      </main>
      <SiteFooter />
      <JsonLd data={structured} />
    </>
  );
}
