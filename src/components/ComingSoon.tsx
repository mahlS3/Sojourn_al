import { comingSoon } from "@/content/site";
export default function ComingSoon() {
  return (
    <section id="soon" className="bg-[var(--ink)] px-6 py-24 text-[var(--paper)]">
      <div className="mx-auto max-w-5xl">
        <p className="font-hand text-2xl text-amber-300">Coming soon</p>
        <h2 className="font-display text-4xl">What we’re making next</h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2">
          {comingSoon.map((c, i) => (
            <div key={c.id} className="rounded-xl border border-white/15 p-6" style={{ rotate: `${i % 2 ? 0.6 : -0.6}deg` }}>
              <div className="text-3xl" aria-hidden>{c.icon}</div>
              <h3 className="font-display mt-3 text-xl">{c.title}</h3>
              <p className="mt-1 opacity-75">{c.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
