"use client";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { AnimatePresence, motion } from "motion/react";
import { track } from "@vercel/analytics";
import { ArrowLeft, ArrowRight, DownloadSimple, X } from "@phosphor-icons/react";
import type { TemplatePage } from "@/content/library";

/** Folder colours, in order. Each kit takes the next one. */
const FOLDERS = [
  { bg: "#462E24", fg: "#F3E5C2" },
  { bg: "#A4BCD4", fg: "#1D120E" },
  { bg: "#490B0C", fg: "#F3E5C2" },
  { bg: "#F3E5C2", fg: "#462E24" },
  { bg: "#1D120E", fg: "#F3E5C2" },
];

type Kit = { name: string; pages: TemplatePage[]; color: (typeof FOLDERS)[number] };

const ease = [0.7, 0, 0.2, 1] as const;

/** True on desktop-width screens. Phones get stacked horizontal folders, desktops tall vertical ones. */
function useWide() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(min-width: 768px)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(min-width: 768px)").matches,
    () => false,
  );
}

export default function KitFolders({ pages }: { pages: TemplatePage[] }) {
  const kits: Kit[] = [...new Set(pages.map((p) => p.group))].map((name, i) => ({
    name,
    pages: pages.filter((p) => p.group === name),
    color: FOLDERS[i % FOLDERS.length],
  }));
  const [open, setOpen] = useState<string | null>(null);
  const kit = kits.find((k) => k.name === open) ?? null;

  const wide = useWide();
  const openKit = (name: string) => {
    setOpen(name);
    track("open_kit", { kit: name });
  };

  return (
    <>
      {wide ? (
        <ul aria-label="Kits" className="flex items-end pr-8 pt-6">
          {kits.map((k, i) => (
            <li key={k.name} className="relative min-w-0 flex-1 -ml-5 first:ml-0" style={{ zIndex: kits.length - i }}>
              <motion.button
                layoutId={`folder-${k.name}`}
                onClick={() => openKit(k.name)}
                whileHover={{ y: -22 }}
                transition={{ duration: 0.5, ease }}
                className="group relative block h-[min(76vh,700px)] w-full rounded-l-sm rounded-tr-xl text-left shadow-[10px_0_24px_rgba(29,18,14,0.28)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#A4BCD4]"
                style={{ background: k.color.bg, color: k.color.fg }}
                aria-label={`Open the ${k.name} kit, ${k.pages.length} pages`}
              >
                {/* the tab that sticks out on the right, lower for each folder */}
                <span
                  aria-hidden
                  className="absolute -right-7 top-[var(--tab)] flex h-36 w-7 items-center justify-center rounded-r-xl text-[10px] uppercase tracking-[0.25em] [writing-mode:vertical-rl]"
                  style={{ background: k.color.bg, "--tab": `${6 + (i % 5) * 11}%` } as CSSProperties}
                >
                  Kit_{String(i + 1).padStart(2, "0")} //
                </span>
                <span className="absolute bottom-[56%] left-4 top-5 overflow-hidden whitespace-nowrap font-serif text-3xl leading-none [writing-mode:vertical-rl] rotate-180 lg:text-4xl">
                  {k.name}
                </span>
                {k.pages[0] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={k.pages[0].preview}
                    alt=""
                    loading="lazy"
                    className="absolute left-3 top-[46%] h-[calc(54%-3.5rem)] w-[calc(100%-1.5rem)] rounded-sm object-cover opacity-90 shadow-md transition duration-700 group-hover:opacity-100"
                  />
                )}
                <span className="absolute bottom-5 left-4 text-[10px] uppercase tracking-[0.25em] opacity-75">
                  File_{String(i + 1).padStart(2, "0")} · {k.pages.length}p
                </span>
              </motion.button>
            </li>
          ))}
        </ul>
      ) : (
      <ul aria-label="Kits" className="relative pb-6">
        {kits.map((k, i) => (
          <li key={k.name} className="relative -mt-14 first:mt-0" style={{ zIndex: i }}>
            <motion.button
              layoutId={`folder-${k.name}`}
              onClick={() => openKit(k.name)}
              whileHover={{ y: -18 }}
              transition={{ duration: 0.5, ease }}
              className="group relative block w-full text-left focus-visible:outline-none"
              style={{ color: k.color.fg }}
              aria-label={`Open the ${k.name} kit, ${k.pages.length} pages`}
            >
              {/* the tab that sticks out of the folder */}
              <span
                className="relative ml-[var(--tab)] inline-flex h-10 items-center rounded-t-xl px-5 font-serif text-base"
                style={{ background: k.color.bg, "--tab": `${(i % 4) * 14 + 2}%` } as CSSProperties}
              >
                {k.name}
              </span>
              <span
                className="flex h-32 items-start justify-between rounded-2xl rounded-tl-none px-6 pt-4 shadow-[0_-6px_18px_rgba(29,18,14,0.18)] ring-1 ring-black/5 transition group-focus-visible:ring-4 group-focus-visible:ring-[#A4BCD4] sm:h-36"
                style={{ background: k.color.bg }}
              >
                <span className="text-xs uppercase tracking-[0.25em] opacity-75">
                  {String(i + 1).padStart(2, "0")} · {k.pages.length} {k.pages.length === 1 ? "page" : "pages"}
                </span>
                <span className="flex -space-x-6">
                  {k.pages.slice(0, 3).map((p, j) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={p.slug}
                      src={p.preview}
                      alt=""
                      loading="lazy"
                      className="h-20 w-14 rounded-sm object-cover shadow-md ring-2 ring-white/70 transition duration-500 group-hover:-translate-y-2"
                      style={{ rotate: `${(j - 1) * 6}deg` }}
                    />
                  ))}
                </span>
              </span>
            </motion.button>
          </li>
        ))}
      </ul>
      )}

      <AnimatePresence>{kit && <KitView key={kit.name} kit={kit} onClose={() => setOpen(null)} />}</AnimatePresence>
    </>
  );
}

function KitView({ kit, onClose }: { kit: Kit; onClose: () => void }) {
  const track_ = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") scrollBy(1);
      if (e.key === "ArrowLeft") scrollBy(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // A mouse wheel moves the pages sideways.
  useEffect(() => {
    const el = track_.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  function scrollBy(dir: number) {
    const el = track_.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.6, behavior: "smooth" });
  }

  return (
    <motion.div
      layoutId={`folder-${kit.name}`}
      role="dialog"
      aria-modal="true"
      aria-label={`${kit.name} kit`}
      className="fixed inset-0 z-50 flex flex-col overflow-hidden"
      style={{ background: kit.color.bg, color: kit.color.fg, borderRadius: 0 }}
      transition={{ duration: 0.8, ease }}
    >
      <motion.header
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0, transition: { delay: 0.45, duration: 0.6, ease } }}
        exit={{ opacity: 0, transition: { duration: 0.15 } }}
        className="flex items-end justify-between gap-4 px-6 pt-8 sm:px-12"
      >
        <div>
          <p className="text-xs uppercase tracking-[0.3em] opacity-70">Free kit · {kit.pages.length} pages</p>
          <h2 className="font-serif text-5xl leading-none sm:text-7xl">{kit.name}</h2>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => scrollBy(-1)} aria-label="Previous pages" className="hidden rounded-full p-3 ring-1 ring-current/30 transition hover:bg-white/10 sm:block">
            <ArrowLeft weight="bold" className="size-5" />
          </button>
          <button onClick={() => scrollBy(1)} aria-label="Next pages" className="hidden rounded-full p-3 ring-1 ring-current/30 transition hover:bg-white/10 sm:block">
            <ArrowRight weight="bold" className="size-5" />
          </button>
          <button ref={closeBtn} onClick={onClose} aria-label="Close kit" className="rounded-full p-3 ring-1 ring-current/30 transition hover:bg-white/10">
            <X weight="bold" className="size-5" />
          </button>
        </div>
      </motion.header>

      <div
        ref={track_}
        className="flex flex-1 snap-x snap-mandatory items-center gap-8 overflow-x-auto px-6 py-10 [scrollbar-width:none] sm:gap-12 sm:px-12 [&::-webkit-scrollbar]:hidden"
      >
        {kit.pages.map((p, i) => (
          <motion.figure
            key={p.slug}
            initial={{ opacity: 0, x: 80, rotate: i % 2 ? 2 : -2 }}
            animate={{ opacity: 1, x: 0, rotate: 0, transition: { delay: 0.5 + i * 0.07, duration: 0.7, ease } }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            className="group flex h-full max-h-[70vh] shrink-0 snap-center flex-col"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={p.preview}
              alt={`${p.name} page`}
              loading="lazy"
              className={`min-h-0 flex-1 rounded-md shadow-2xl ${p.square ? "aspect-square object-contain" : "aspect-[595/842] object-cover"}`}
            />
            <figcaption className="mt-4 flex max-w-xs items-start justify-between gap-4">
              <span>
                <span className="block font-serif text-xl leading-tight">{p.name}</span>
                {p.blurb && <span className="mt-1 block text-sm opacity-70">{p.blurb}</span>}
              </span>
              <a
                href={p.file}
                download
                onClick={() => track("download", { kind: "page", item: p.slug })}
                aria-label={`Download ${p.name}, ${p.format}`}
                className="shrink-0 rounded-full p-2.5 ring-1 ring-current/30 transition hover:bg-white/10"
              >
                <DownloadSimple weight="bold" className="size-5" />
              </a>
            </figcaption>
          </motion.figure>
        ))}
        <span aria-hidden className="w-1 shrink-0" />
      </div>
    </motion.div>
  );
}
