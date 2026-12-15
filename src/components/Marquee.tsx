/** A navy ribbon of style names that scrolls on its own, between the hero and the story. */
const WORDS = ["Vintage", "Minimalist", "Emo", "Anime", "Party animal", "Comic", "Cottagecore", "Film photo"];

export default function Marquee() {
  const row = (hidden: boolean) => (
    <div aria-hidden={hidden} className="flex shrink-0 items-center">
      {WORDS.map((w) => (
        <span key={w} className="flex items-center gap-6 px-6 font-serif text-2xl italic sm:text-3xl">
          {w}
          <span aria-hidden className="inline-block size-1 rounded-full bg-cream/40 align-middle" />
        </span>
      ))}
    </div>
  );
  return (
    <div className="relative z-10 -rotate-1 overflow-hidden bg-navy py-4 text-cream shadow-lg">
      <p className="sr-only">Styles: {WORDS.join(", ")}</p>
      <div className="marquee">
        {row(true)}
        {row(true)}
      </div>
    </div>
  );
}
