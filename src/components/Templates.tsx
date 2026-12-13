"use client";
import { track } from "@vercel/analytics";
import { templates, styles } from "@/content/site";

export default function Templates() {
  return (
    <section id="templates" className="bg-[#efe3c8]/60 px-6 py-24">
      <div className="mx-auto max-w-5xl">
        <p className="font-hand text-2xl text-[var(--accent)]">Free, forever</p>
        <h2 className="font-display text-4xl">Printable templates</h2>
        <p className="mt-2 max-w-xl opacity-80">Download a PDF, print it at home, and start sticking things in. No sign-up needed.</p>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((t) => {
            const s = styles.find((x) => x.id === t.style)!;
            return (
              <article key={t.slug} className="flex flex-col rounded-lg bg-white/70 p-4 shadow-sm">
                <div className="aspect-[3/4] w-full p-3" style={{ background: s.bg, border: s.border, borderRadius: s.radius }}>
                  <div className="h-full w-full" style={{ background: s.paper, borderRadius: s.radius / 2, border: s.border }} />
                </div>
                <h3 className="font-display mt-4 text-xl">{t.name}</h3>
                <p className="mt-1 flex-1 text-sm opacity-75">{t.blurb}</p>
                <a
                  href={`/templates/${t.slug}.pdf`} download
                  onClick={() => track("template_download", { template: t.slug })}
                  className="mt-4 rounded-full bg-[var(--ink)] px-4 py-2 text-center text-sm text-[var(--paper)] hover:opacity-85"
                >Download PDF</a>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
