import Link from "next/link";
import { Camera, Download, Map, PenTool, Sparkles } from "lucide-react";
import StoryCollage from "@/components/StoryCollage";
import Reveal from "@/components/Reveal";
import Logo from "@/components/Logo";
import Hero from "@/components/Hero";
import StyleGallery from "@/components/StyleGallery";
import { WaitlistBubble } from "@/components/Waitlist";

const PICKS = ["plum-trip", "vintage-today", "cream-expenses", "mocha-packing"];
const TILT = ["-rotate-6 translate-y-3", "-rotate-2", "rotate-2", "rotate-6 translate-y-3"];

const COMING = [
  { icon: PenTool, name: "Scrapbook editor", note: "Drag photos, stickers and notes onto a page, in any style." },
  { icon: Camera, name: "Trip capture", note: "Save a moment on the go and sort it into a page later." },
  { icon: Map, name: "Trip planner", note: "Plans, bookings and document uploads, all with the trip." },
  { icon: Sparkles, name: "New styles", note: "Comic, manga and more, picked by the people who use them." },
];

export default function Home() {
  return (
    <main>
      <Hero />

      {/* Our story */}
      <section id="story" className="overflow-hidden bg-paper px-6 py-20">
        <StoryCollage />
      </section>

      <StyleGallery />

      {/* Free templates: teaser, full library lives at /templates */}
      <section id="templates" className="overflow-hidden border-t border-ink/10 bg-white/[0.04]">
        <div className="mx-auto max-w-5xl px-6 py-24 text-center">
          <p className="font-hand text-2xl text-accent">free, forever</p>
          <h2 className="mt-1 font-serif text-4xl tracking-tight sm:text-5xl">Printable pages &amp; stickers</h2>
          <p className="mx-auto mt-4 max-w-lg text-lg text-muted">
            Plum, vintage, cream, mocha. Print them, stick them in a notebook, decorate them however you like.
          </p>
          <div className="mx-auto mt-14 flex max-w-4xl justify-center -space-x-6 sm:-space-x-10">
            {PICKS.map((slug, i) => (
              <Reveal key={slug} delay={i * 0.12} from={{ x: (1.5 - i) * 140, y: 40, rotate: 0, scale: 0.85 }} className="w-1/4 shrink-0">
              <Link
                href="/templates"
                aria-label={`Browse templates: ${slug.replace("-", " ")}`}
                className={`${TILT[i]} block transition duration-300 hover:z-10 hover:-translate-y-3 hover:rotate-0 hover:scale-105`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/templates/${slug}.png`} alt="" loading="lazy" className="block aspect-[595/842] w-full rounded-md bg-white shadow-xl ring-1 ring-black/10" />
              </Link>
              </Reveal>
            ))}
          </div>
          <Link href="/templates" className="mt-14 inline-flex items-center gap-2 rounded-full bg-cream px-7 py-3 text-[#0E1A2C] transition hover:opacity-85">
            <Download className="h-4 w-4" aria-hidden /> Browse all pages &amp; assets
          </Link>
        </div>
      </section>

      {/* Coming soon */}
      <section id="coming-soon" className="bg-[#172B46] text-cream">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <p className="font-hand text-2xl text-[#F0A091]">coming soon</p>
          <h2 className="mt-1 font-serif text-4xl tracking-tight sm:text-5xl">
            The rest of the journal
          </h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {COMING.map(({ icon: Icon, name, note }, i) => (
              <Reveal key={name} delay={i * 0.1} from={{ y: 40, rotate: i % 2 ? 3 : -3 }}>
              <div className="h-full rounded-2xl border border-cream/15 p-6 transition hover:-translate-y-1 hover:border-cream/40">
                <Icon className="h-6 w-6 text-[#F0A091]" aria-hidden />
                <p className="mt-4 font-medium">{name}</p>
                <p className="mt-1 text-sm text-cream/65">{note}</p>
              </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-10 text-sm text-muted">
        <Logo className="text-xl" />
        <span>Made in pursuit of small moments.</span>
      </footer>

      <WaitlistBubble />
    </main>
  );
}
