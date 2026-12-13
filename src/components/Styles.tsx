"use client";
import { useState } from "react";
import { track } from "@vercel/analytics";
import { styles } from "@/content/site";

export default function Styles() {
  const [id, setId] = useState<string>(styles[0].id);
  const s = styles.find((x) => x.id === id)!;
  return (
    <section id="styles" className="mx-auto max-w-5xl px-6 py-24">
      <p className="font-hand text-2xl text-[var(--accent)]">For every taste</p>
      <h2 className="font-display text-4xl">Pick a style. Make it yours.</h2>
      <div role="tablist" aria-label="Styles" className="mt-8 flex flex-wrap gap-2">
        {styles.map((x) => (
          <button key={x.id} role="tab" aria-selected={x.id === id}
            onClick={() => { setId(x.id); track("style_preview", { style: x.id }); }}
            className={`rounded-full border px-4 py-2 text-sm transition ${x.id === id ? "bg-[var(--ink)] text-[var(--paper)]" : "hover:bg-black/5"}`}>
            {x.name}
          </button>
        ))}
      </div>

      {/* Each style is a mini theme: own palette, font, borders, stickers */}
      <div className="mt-8 grid place-items-center p-6 transition-colors duration-500 sm:p-12" style={{ background: s.bg, color: s.ink, borderRadius: s.radius }}>
        <div key={s.id} className="relative w-full max-w-md animate-[fadein_.5s_ease] p-6 shadow-xl" style={{ background: s.paper, border: s.border, borderRadius: s.radius, fontFamily: s.font }}>
          <div className="absolute -top-4 right-6 grid h-10 w-10 place-items-center rounded-full text-lg text-white" style={{ background: s.accent, rotate: "8deg" }} aria-hidden>{s.sticker}</div>
          <p className="text-xs uppercase tracking-widest" style={{ color: s.accent }}>Day 3 · Bangkok</p>
          <h3 className="mt-1 text-3xl font-bold">Boats, noodles, neon</h3>
          <div className="my-4 aspect-video" style={{ background: `linear-gradient(135deg, ${s.accent}, ${s.bg})`, borderRadius: s.radius / 2, border: s.border }} aria-hidden />
          <p className="text-base">“We ate until the night market ran out of chairs.”</p>
          <p className="mt-3 text-sm opacity-70">{s.name} — {s.tag}</p>
        </div>
      </div>
      <style>{`@keyframes fadein{from{opacity:0;transform:translateY(8px) rotate(-1deg)}to{opacity:1;transform:none}}`}</style>
    </section>
  );
}
