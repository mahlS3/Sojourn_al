"use client";
import { useState } from "react";
import { track } from "@vercel/analytics";
import { assets, groups, pages } from "@/content/library";

function Download({ href, kind, slug, format }: { href: string; kind: string; slug: string; format: string }) {
  return (
    <a href={href} download onClick={() => track("download", { kind, item: slug })}
      className="rounded-full bg-white px-5 py-2 text-sm font-medium text-navy shadow-lg transition hover:scale-105 focus-visible:scale-105">
      ↓ Download {format}
    </a>
  );
}

export default function Library() {
  const [tab, setTab] = useState<"pages" | "assets">("pages");
  const [theme, setTheme] = useState<string>("all");
  const shown = theme === "all" ? pages : pages.filter((p) => p.group === theme);

  const pill = (on: boolean) => `rounded-full border px-4 py-2 text-sm transition ${on ? "border-navy bg-navy text-paper" : "border-ink/15 bg-white hover:border-accent/50"}`;
  return (
    <div>
      <div role="tablist" aria-label="Library" className="inline-flex rounded-full bg-ink/5 p-1">
        {(["pages", "assets"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`rounded-full px-6 py-2 text-sm font-medium capitalize transition ${tab === t ? "bg-navy text-paper" : ""}`}>
            {t === "pages" ? `Pages (${pages.length})` : `Assets (${assets.length})`}
          </button>
        ))}
      </div>

      {tab === "pages" ? (
        <>
          {groups.length > 1 && (
            <div className="mt-6 flex flex-wrap gap-2" aria-label="Filter">
              <button onClick={() => setTheme("all")} className={pill(theme === "all")}>All</button>
              {groups.map((g) => (
                <button key={g.name} onClick={() => setTheme(g.name)} className={`${pill(theme === g.name)} flex items-center gap-2`}>
                  {g.swatch && <span className="h-3 w-3 rounded-full" style={{ background: g.swatch }} />} {g.name}
                </button>
              ))}
            </div>
          )}
          <ul className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
            {shown.map((p) => (
              <li key={p.slug} className="group">
                <div className="relative overflow-hidden rounded-lg bg-white shadow-md ring-1 ring-black/5 transition group-hover:-translate-y-1 group-hover:shadow-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.preview} alt={`${p.name} page`} loading="lazy" className="block aspect-[595/842] w-full object-cover" />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 [@media(hover:none)]:items-end [@media(hover:none)]:bg-gradient-to-t [@media(hover:none)]:from-black/50 [@media(hover:none)]:to-transparent [@media(hover:none)]:pb-3">
                    <Download href={p.file} kind="page" slug={p.slug} format={p.format} />
                  </div>
                </div>
                <p className="font-serif mt-3 text-lg leading-tight">{p.name}</p>
                <p className="text-sm opacity-60">{p.group}</p>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <ul className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
          {assets.map((a) => (
            <li key={a.slug} className="group">
              <div className="relative grid aspect-square place-items-center overflow-hidden rounded-lg bg-[linear-gradient(45deg,#0000000a_25%,transparent_25%,transparent_75%,#0000000a_75%),linear-gradient(45deg,#0000000a_25%,transparent_25%,transparent_75%,#0000000a_75%)] bg-white [background-position:0_0,10px_10px] [background-size:20px_20px] p-6 shadow-md ring-1 ring-black/5 transition group-hover:-translate-y-1 group-hover:shadow-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/assets/${a.slug}.svg`} alt={a.name} loading="lazy" className="max-h-full max-w-full object-contain" />
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 [@media(hover:none)]:items-end [@media(hover:none)]:bg-gradient-to-t [@media(hover:none)]:from-black/50 [@media(hover:none)]:to-transparent [@media(hover:none)]:pb-3">
                  <Download href={`/assets/${a.slug}.svg`} kind="asset" slug={a.slug} format="SVG" />
                </div>
              </div>
              <p className="font-serif mt-3 text-lg leading-tight">{a.name}</p>
              <p className="text-sm opacity-60">{a.kind}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
