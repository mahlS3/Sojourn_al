"use client";
import { useState } from "react";
import { track } from "@vercel/analytics";
import { DownloadSimple, FileZip } from "@phosphor-icons/react";
import { assetKinds, assets, groups, packs, pages } from "@/content/library";
import { Button } from "@/components/ui/button";
import KitFolders from "@/components/KitFolders";

type Tab = "pages" | "assets" | "packs";

function Download({ href, kind, slug, format }: { href: string; kind: string; slug: string; format: string }) {
  return (
    <Button asChild variant="light" size="sm">
      <a href={href} download onClick={() => track("download", { kind, item: slug })}>
        <DownloadSimple weight="bold" className="size-4" aria-hidden /> Download {format}
      </a>
    </Button>
  );
}

const overlay =
  "absolute inset-0 flex items-center justify-center bg-cream/80 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100 [@media(hover:none)]:items-end [@media(hover:none)]:bg-gradient-to-t [@media(hover:none)]:from-cream/90 [@media(hover:none)]:to-transparent [@media(hover:none)]:pb-3";
const checker =
  "bg-[linear-gradient(45deg,#14253d08_25%,transparent_25%,transparent_75%,#14253d08_75%),linear-gradient(45deg,#14253d08_25%,transparent_25%,transparent_75%,#14253d08_75%)] bg-cream/40 [background-position:0_0,10px_10px] [background-size:20px_20px]";

export default function Library() {
  const [tab, setTab] = useState<Tab>("pages");
  const [group, setGroup] = useState("all");
  const [kind, setKind] = useState("all");
  const [view, setView] = useState<"folders" | "grid">("folders");
  const shownPages = group === "all" ? pages : pages.filter((p) => p.group === group);
  const shownAssets = kind === "all" ? assets : assets.filter((a) => a.kind === kind);

  const pill = (on: boolean) =>
    `rounded-full border px-4 py-2 text-sm transition ${on ? "border-navy bg-navy text-paper" : "border-ink/15 bg-white hover:bg-cream"}`;
  const label: Record<Tab, string> = {
    pages: `Pages (${pages.length})`,
    assets: `Stickers (${assets.length})`,
    packs: `Packs (${packs.length})`,
  };

  return (
    <div>
      <div role="tablist" aria-label="Library" className="inline-flex flex-wrap rounded-full bg-ink/5 p-1">
        {(Object.keys(label) as Tab[]).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`rounded-full px-5 py-2 text-sm font-medium transition ${tab === t ? "bg-navy text-paper shadow" : "hover:text-accent"}`}>
            {label[t]}
          </button>
        ))}
      </div>

      {tab === "pages" && (
        <div className="mt-6 flex gap-2" aria-label="View">
          <button onClick={() => setView("folders")} className={pill(view === "folders")}>Kits</button>
          <button onClick={() => setView("grid")} className={pill(view === "grid")}>Every page</button>
        </div>
      )}

      {tab === "pages" && view === "folders" && (
        <div className="mt-10"><KitFolders pages={pages} /></div>
      )}

      {tab === "pages" && view === "grid" && (
        <>
          {groups.length > 1 && (
            <div className="mt-6 flex flex-wrap gap-2" aria-label="Filter">
              <button onClick={() => setGroup("all")} className={pill(group === "all")}>All</button>
              {groups.map((g) => (
                <button key={g.name} onClick={() => setGroup(g.name)} className={`${pill(group === g.name)} flex items-center gap-2`}>
                  {g.swatch && <span className="h-3 w-3 rounded-full" style={{ background: g.swatch }} />} {g.name}
                </button>
              ))}
            </div>
          )}
          <ul className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
            {shownPages.map((p) => (
              <li key={p.slug} className="group">
                <div className="relative overflow-hidden rounded-lg bg-cream shadow-md ring-1 ring-ink/5 transition group-hover:-translate-y-1 group-hover:shadow-xl">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.preview} alt={`${p.name} page`} loading="lazy" className={`block w-full ${p.square ? "aspect-[595/842] object-contain bg-[#4a2337]" : "aspect-[595/842] object-cover"}`} />
                  <div className={overlay}>
                    <Download href={p.file} kind="page" slug={p.slug} format={p.format} />
                  </div>
                </div>
                <p className="mt-3 font-serif text-lg leading-tight">{p.name}</p>
                <p className="text-sm text-muted">{p.blurb ?? p.group}</p>
              </li>
            ))}
          </ul>
        </>
      )}

      {tab === "assets" && (
        <>
          <div className="mt-6 flex flex-wrap gap-2" aria-label="Filter">
            <button onClick={() => setKind("all")} className={pill(kind === "all")}>All</button>
            {assetKinds.map((k) => (
              <button key={k} onClick={() => setKind(k)} className={pill(kind === k)}>{k}</button>
            ))}
          </div>
          <ul className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {shownAssets.map((a) => (
              <li key={a.slug} className="group">
                <div className={`relative grid aspect-square place-items-center overflow-hidden rounded-lg p-5 shadow-md ring-1 ring-ink/5 transition group-hover:-translate-y-1 group-hover:shadow-xl ${checker}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.src} alt={a.name} loading="lazy" className="max-h-full max-w-full object-contain" />
                  <div className={overlay}>
                    <Download href={a.src} kind="asset" slug={a.slug} format={a.format} />
                  </div>
                </div>
                <p className="mt-3 font-serif text-base leading-tight">{a.name}</p>
                <p className="text-sm text-muted">{a.kind}</p>
              </li>
            ))}
          </ul>
        </>
      )}

      {tab === "packs" && (
        <ul className="mt-8 grid gap-6 sm:grid-cols-2">
          {packs.map((p) => (
            <li key={p.slug} className="flex flex-col overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-ink/5 transition hover:-translate-y-1 hover:shadow-xl">
              <div className={`grid h-56 place-items-center overflow-hidden p-4 ${checker}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.preview} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
              </div>
              <div className="flex flex-1 flex-col gap-3 p-5">
                <div className="flex items-start gap-3">
                  <FileZip weight="duotone" className="size-8 shrink-0 text-accent" aria-hidden />
                  <div>
                    <p className="font-serif text-xl leading-tight">{p.name}</p>
                    <p className="mt-1 text-sm text-muted">{p.note}</p>
                  </div>
                </div>
                <Button asChild className="mt-auto self-start">
                  <a href={p.file} download onClick={() => track("download", { kind: "pack", item: p.slug })}>
                    <DownloadSimple weight="bold" className="size-4" aria-hidden /> Download zip · {p.size}
                  </a>
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
