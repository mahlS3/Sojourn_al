import Link from "next/link";
import { CameraIcon, DownloadSimpleIcon, MapTrifoldIcon, PaintBrushIcon, PaletteIcon } from "@phosphor-icons/react/ssr";
import StoryCollage from "@/components/StoryCollage";
import Reveal from "@/components/Reveal";
import Hero from "@/components/Hero";
import StyleGallery from "@/components/StyleGallery";
import Marquee from "@/components/Marquee";
import { pages as templatePages } from "@/content/library";
import KitFolders from "@/components/KitFolders";
import { posts } from "@/content/journal";
import Image from "next/image";
import SiteFooter from "@/components/SiteFooter";
import JsonLd from "@/components/JsonLd";
import type { Metadata } from "next";
import { fromWebsite, GUMROAD_KIT, GUMROAD_STORE, SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      slogan: SITE_TAGLINE,
      sameAs: [GUMROAD_STORE],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESCRIPTION,
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};


const IN_APP = [
  { icon: MapTrifoldIcon, name: "Trip planner", note: "A day-by-day plan with bookings, a budget and the route on a map." },
  { icon: CameraIcon, name: "Trip capture", note: "Save photos, links and notes on the go, even with no signal." },
];

const COMING = [
  { icon: PaintBrushIcon, name: "Scrapbook editor", note: "Drag photos, stickers and notes onto a page, in any style." },
  { icon: PaletteIcon, name: "New styles", note: "Comic, manga and more, picked by the people who use them." },
];

export default function Home() {
  return (
    <main>
      <Hero />
      <Marquee />

      {/* Our story */}
      <section id="story" className="overflow-hidden bg-paper px-6 py-20">
        <StoryCollage />
      </section>

      <StyleGallery />

      {/* Free templates: teaser, full library lives at /templates */}
      <section id="templates" className="relative overflow-hidden border-y border-ink/10 bg-cream/50">
        <div className="relative mx-auto max-w-5xl px-6 py-24 text-center">
          <p className="font-hand text-2xl text-accent">free, forever</p>
          <h2 className="mt-1 font-serif text-4xl tracking-tight sm:text-5xl">Printable pages &amp; stickers</h2>
          <p className="mx-auto mt-4 max-w-lg text-lg text-muted">
            The My trip in review kit, sticker packs and Bangkok cut-outs. Print them, stick them in a notebook, decorate them however you like.
          </p>
          <div className="mt-14 text-left">
            <KitFolders pages={templatePages} />
          </div>
          <Link href="/templates" className="mt-14 inline-flex items-center gap-2 rounded-full bg-accent px-7 py-3 text-cream shadow-lg shadow-ink/15 transition hover:-translate-y-0.5 hover:bg-[#642521]">
            <DownloadSimpleIcon weight="bold" className="size-5" aria-hidden /> Browse all pages &amp; assets
          </Link>
          <p className="mt-8 text-sm text-muted">Want the whole scrapbook, with Canva template, stickers and a start-here guide?</p>
          <a href={fromWebsite(GUMROAD_KIT)} rel="noopener" className="mt-3 inline-flex items-center gap-2 rounded-full border border-ink/25 bg-white px-7 py-3 font-medium transition hover:-translate-y-0.5 hover:shadow-md">
            Get the full kit &mdash; $6
          </a>
        </div>
      </section>

      {/* From the journal */}
      <section id="journal" aria-labelledby="journal-title" className="bg-paper">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <p className="font-hand text-2xl text-accent">eat first, write later</p>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="journal-title" className="mt-1 font-serif text-4xl tracking-tight sm:text-5xl">From the journal</h2>
            <Link href="/journal" className="text-sm font-medium text-accent hover:underline">All stories and guides →</Link>
          </div>
          <div className="mt-10 grid gap-8 sm:grid-cols-3">
            {posts.slice(0, 3).map((p) => (
              <Link key={p.slug} href={`/journal/${p.slug}`} className="group block">
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-cream shadow-md ring-1 ring-ink/10">
                  <Image src={p.photo} alt={p.photoAlt} fill sizes="(max-width: 640px) 100vw, 360px" className="object-cover transition duration-500 group-hover:scale-105" />
                </div>
                <p className="mt-3 text-xs uppercase tracking-wider text-muted">{p.category} · {p.minutes} min read</p>
                <h3 className="mt-1 font-serif text-xl leading-snug group-hover:text-accent">{p.title}</h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* The app, and what's coming */}
      <section id="coming-soon" className="bg-navy text-cream">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <p className="font-hand text-2xl text-[#F0A091]">in the app now</p>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-serif text-4xl tracking-tight sm:text-5xl">Plan the trip, keep the trip</h2>
            <Link
              href="/app"
              className="rounded-full bg-cream px-5 py-2.5 text-sm font-medium text-navy transition hover:bg-white"
            >
              Open the app, free
            </Link>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            {IN_APP.map(({ icon: Icon, name, note }, i) => (
              <Reveal key={name} delay={i * 0.1} from={{ y: 40, rotate: i % 2 ? 3 : -3 }}>
              <Link
                href="/app"
                className="block h-full rounded-2xl border border-cream/25 bg-white/[0.06] p-6 transition hover:-translate-y-1 hover:border-cream/50"
              >
                <Icon weight="duotone" className="size-9 text-cream" aria-hidden />
                <p className="mt-4 font-medium">{name}</p>
                <p className="mt-1 text-sm text-cream/65">{note}</p>
              </Link>
              </Reveal>
            ))}
          </div>

          <p className="mt-16 font-hand text-2xl text-[#F0A091]">coming soon</p>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {COMING.map(({ icon: Icon, name, note }, i) => (
              <Reveal key={name} delay={i * 0.1} from={{ y: 40, rotate: i % 2 ? 3 : -3 }}>
              <div className="h-full rounded-2xl border border-cream/15 bg-white/[0.03] p-6 transition hover:-translate-y-1 hover:border-cream/40">
                <Icon weight="duotone" className="size-9 text-cream" aria-hidden />
                <p className="mt-4 font-medium">{name}</p>
                <p className="mt-1 text-sm text-cream/65">{note}</p>
              </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
      <JsonLd data={STRUCTURED_DATA} />

    </main>
  );
}
