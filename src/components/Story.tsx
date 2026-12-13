import { story } from "@/content/site";
export default function Story() {
  return (
    <section id="story" className="mx-auto grid max-w-5xl gap-10 px-6 py-24 md:grid-cols-2 md:items-center">
      <div className="relative mx-auto aspect-[4/5] w-full max-w-sm -rotate-2 bg-[#fbf5e6] p-4 shadow-xl">
        <div className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-2 bg-yellow-200/70" />
        <div className="h-full w-full bg-gradient-to-br from-amber-200 via-rose-200 to-teal-200" aria-hidden />
        <p className="font-hand absolute bottom-6 right-6 rotate-3 text-2xl">Bangkok, Dec ’26</p>
      </div>
      <div>
        <p className="font-hand text-2xl text-[var(--accent)]">{story.kicker}</p>
        <h2 className="font-display mt-1 text-4xl leading-tight">{story.title}</h2>
        {story.paragraphs.map((p) => <p key={p} className="mt-4 text-lg leading-relaxed opacity-85">{p}</p>)}
        <ul className="mt-6 flex flex-wrap gap-2">
          {story.chips.map((c) => <li key={c} className="rounded-full border border-current/30 px-3 py-1 text-sm">{c}</li>)}
        </ul>
      </div>
    </section>
  );
}
