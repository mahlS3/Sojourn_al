import Image from "next/image";
import { Camera, Download, FileText, Map, PenTool, Sparkles } from "lucide-react";
import BookOpening from "@/components/BookOpening";
import StyleGallery from "@/components/StyleGallery";
import { WaitlistBubble, WaitlistForm } from "@/components/Waitlist";

const STORY_PHOTOS = [
  { src: "/images/story/bangkok-sunrise.jpg", alt: "Sunrise over the Bangkok skyline", w: 1400, h: 788, cls: "col-span-2 -rotate-1" },
  { src: "/images/story/bangkok-5.jpg", alt: "A black cat on a shiny tiled floor", w: 1050, h: 1400, cls: "rotate-2" },
  { src: "/images/story/bangkok-8.jpg", alt: "Latte and cake on a café table", w: 787, h: 1400, cls: "-rotate-2" },
  { src: "/images/story/mirror-selfie-thai-mural.jpg", alt: "Mirror selfie in front of a Thai mural", w: 1135, h: 1400, cls: "rotate-1" },
  { src: "/images/story/bangkok-3.jpg", alt: "A Thai pavilion by a pond in a park", w: 1400, h: 1050, cls: "-rotate-1" },
];

const KIT_URL = "https://mshiferaw.gumroad.com/l/iuxgwd?utm_source=website";
const SHOP_URL = "https://mshiferaw.gumroad.com/?utm_source=website";

const TEMPLATES = [
  { file: "trip-at-a-glance", name: "Trip at a glance", note: "Where, when, who, and one moment to keep." },
  { file: "daily-page", name: "Today", note: "One page a day, two photo boxes and room to ramble." },
  { file: "expense-log", name: "Expense log", note: "Every baht, yen or euro in one place." },
  { file: "packing-list", name: "Packing list", note: "Six groups, tick and forget." },
];

const COMING = [
  { icon: PenTool, name: "Scrapbook editor", note: "Drag photos, stickers and notes onto a page, in any style." },
  { icon: Camera, name: "Trip capture", note: "Save a moment on the go and sort it into a page later." },
  { icon: Map, name: "Trip planner", note: "Plans, bookings and document uploads, all with the trip." },
  { icon: Sparkles, name: "New styles", note: "Comic, manga and more, picked by the people who use them." },
];

export default function Home() {
  return (
    <main>
      <BookOpening />

      {/* Our story */}
      <section id="story" className="border-y border-ink/10 bg-[#fbf8f1]">
        <div className="mx-auto grid max-w-6xl gap-14 px-6 py-24 lg:grid-cols-2">
          <div>
            <p className="font-hand text-2xl text-accent">our story</p>
            <h2 className="mt-1 font-serif text-4xl tracking-tight sm:text-5xl">
              It started in Bangkok
            </h2>
            <div className="mt-6 space-y-4 text-lg leading-relaxed text-muted">
              <p>
                In December 2026 I went to Bangkok and kept noticing small things: a
                brass number 9 on a door, a bronze pig, lipstick on a coffee lid, a heron in a
                garden.
              </p>
              <p>
                I love making things, but I often feel what I make isn&apos;t good enough to keep.
                Sojournal is my way of keeping the moments anyway, in a style that feels like me
                that day, and helping you do the same with yours.
              </p>
              <p className="font-hand text-2xl text-ink">— Mahlet</p>
            </div>
            <Image
              src="/images/stickers/note-scrap.png"
              alt="Handwritten note: not noticed in Bangkok"
              width={900}
              height={630}
              className="mt-8 w-72 -rotate-3 drop-shadow-md"
            />
          </div>

          <div className="grid grid-cols-2 gap-5 self-start">
            {STORY_PHOTOS.map((p) => (
              <figure key={p.src} className={`bg-white p-2 pb-6 shadow-md ${p.cls}`}>
                <Image
                  src={p.src}
                  alt={p.alt}
                  width={p.w}
                  height={p.h}
                  sizes="(max-width: 1024px) 50vw, 300px"
                  className="h-auto w-full"
                />
              </figure>
            ))}
          </div>
        </div>
      </section>

      <StyleGallery />

      {/* Free templates */}
      <section id="templates" className="border-t border-ink/10 bg-white/60">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <p className="font-hand text-2xl text-accent">free, forever</p>
          <h2 className="mt-1 font-serif text-4xl tracking-tight sm:text-5xl">Printable templates</h2>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            Print them, stick them in a notebook, decorate them however you like.
          </p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {TEMPLATES.map((t) => (
              <a
                key={t.file}
                href={`/templates/${t.file}.pdf`}
                download
                className="group flex flex-col rounded-2xl border border-ink/10 bg-paper p-5 transition hover:-translate-y-1 hover:shadow-lg"
              >
                <div className="mb-5 flex aspect-[3/4] items-center justify-center rounded-lg border border-dashed border-ink/20 bg-white">
                  <FileText className="h-10 w-10 text-ink/30" aria-hidden />
                </div>
                <span className="font-medium">{t.name}</span>
                <span className="mt-1 flex-1 text-sm text-muted">{t.note}</span>
                <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-accent">
                  <Download className="h-4 w-4" aria-hidden /> PDF
                </span>
              </a>
            ))}
          </div>

          <div className="mt-12 flex flex-col items-start gap-4 rounded-2xl border border-ink/10 bg-paper p-7 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-serif text-2xl">Want the whole scrapbook?</p>
              <p className="mt-1 text-sm text-muted">
                The full kit: Canva template, printable pages, stickers and a start-here guide.
              </p>
            </div>
            <a
              href={KIT_URL}
              target="_blank"
              rel="noopener"
              className="shrink-0 rounded-full bg-ink px-6 py-3 text-sm font-medium text-paper transition hover:opacity-85"
            >
              Get the full kit — $6
            </a>
          </div>
        </div>
      </section>

      {/* Coming soon */}
      <section id="coming-soon" className="bg-ink text-paper">
        <div className="mx-auto max-w-6xl px-6 py-24">
          <p className="font-hand text-2xl text-[#9db4ff]">coming soon</p>
          <h2 className="mt-1 font-serif text-4xl tracking-tight sm:text-5xl">
            The rest of the journal
          </h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {COMING.map(({ icon: Icon, name, note }) => (
              <div key={name} className="rounded-2xl border border-paper/15 p-6">
                <Icon className="h-6 w-6 text-[#9db4ff]" aria-hidden />
                <p className="mt-4 font-medium">{name}</p>
                <p className="mt-1 text-sm text-paper/65">{note}</p>
              </div>
            ))}
          </div>

          <div id="waitlist" className="mt-16 max-w-xl rounded-2xl bg-paper p-7 text-ink">
            <p className="font-serif text-2xl">Want to hear when it opens?</p>
            <p className="mb-5 mt-1 text-sm text-muted">One email when it&apos;s ready. That&apos;s it.</p>
            <WaitlistForm />
          </div>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-10 text-sm text-muted">
        <span className="font-serif text-base text-ink">Sojournal</span>
        <a href={SHOP_URL} target="_blank" rel="noopener" className="underline-offset-4 hover:text-ink hover:underline">
          Shop
        </a>
        <span>Made in pursuit of small moments.</span>
      </footer>

      <WaitlistBubble />
    </main>
  );
}
