import Link from "next/link";
import { pages } from "@/content/library";

// Home-page teaser: a fanned stack of real thumbnails linking to the full library.
const picks = ["plum-trip", "vintage-today", "cream-expenses", "mocha-packing"].map((s) => pages.find((p) => p.slug === s)!);
const tilt = ["-rotate-6 translate-y-3", "-rotate-2", "rotate-2", "rotate-6 translate-y-3"];

export default function Templates() {
  return (
    <section id="templates" className="overflow-hidden bg-gradient-to-b from-transparent via-[#e4cde0]/40 to-transparent px-6 py-28">
      <div className="mx-auto max-w-5xl text-center">
        <p className="font-hand text-2xl text-[var(--accent)]">Free, forever</p>
        <h2 className="font-display text-4xl sm:text-5xl">Printable pages &amp; stickers</h2>
        <p className="mx-auto mt-3 max-w-lg opacity-75">Plum, vintage, cream, mocha — print them, stick them in a notebook, make them yours.</p>

        <div className="mx-auto mt-14 flex max-w-4xl justify-center -space-x-6 sm:-space-x-10">
          {picks.map((p, i) => (
            <Link key={p.slug} href="/templates" aria-label={`${p.themeName} ${p.name}`}
              className={`${tilt[i]} w-1/4 shrink-0 transition duration-300 hover:z-10 hover:-translate-y-3 hover:rotate-0 hover:scale-105`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/templates/${p.slug}.png`} alt="" loading="lazy" className="block aspect-[595/842] w-full rounded-md bg-white shadow-xl ring-1 ring-black/10" />
            </Link>
          ))}
        </div>

        <Link href="/templates" className="mt-14 inline-block rounded-full bg-[var(--ink)] px-7 py-3 text-[var(--paper)] transition hover:opacity-85">
          Browse all pages &amp; assets →
        </Link>
      </div>
    </section>
  );
}
