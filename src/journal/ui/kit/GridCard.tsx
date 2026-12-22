"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { raised } from "./surface";

/**
 * A side-by-side grid card: a square picture, a name and one detail line, in the light raised look.
 * Put several in <CardGrid> for two columns on a phone.
 */
export function GridCard({ picture, title, detail, onClick, badge }: { picture: ReactNode; title: string; detail?: string; onClick: () => void; badge?: ReactNode }) {
  return (
    <motion.button whileTap={{ scale: 0.97 }} onClick={onClick} className={`${raised} relative block w-full overflow-hidden text-left`}>
      <span className="block aspect-square w-full overflow-hidden">{picture}</span>
      {badge && <span className="absolute left-2 top-2">{badge}</span>}
      <span className="block p-3">
        <span className="block truncate font-serif text-lg leading-tight">{title}</span>
        {detail && <span className="block truncate text-xs text-muted">{detail}</span>}
      </span>
    </motion.button>
  );
}

export function CardGrid({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-2 gap-3">{children}</div>;
}

/** A picture from a URL that fills its box (template pictures, link previews). */
export function CoverImage({ src, alt = "" }: { src: string; alt?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className="h-full w-full object-cover" draggable={false} />;
}

/**
 * A tall side-by-side choice card in the panels' look: a picture on top and an olive band with a
 * slanted top edge below it, a thin white icon over a white title and one short line. Light
 * raised look around it. Used for Home's quick start.
 */
export function ChoiceCard({ picture, icon, title, line, tone = "var(--sj-panel-2)", onClick }: { picture: ReactNode; icon: ReactNode; title: string; line: string; tone?: string; onClick: () => void }) {
  return (
    <motion.button whileTap={{ scale: 0.97 }} onClick={onClick} className={`${raised} relative flex aspect-[3/4.4] w-full flex-col overflow-hidden text-left`}>
      <span className="absolute inset-0">{picture}</span>
      <span
        className="relative mt-auto flex flex-col items-center gap-1 px-3 pb-5 pt-12 text-center text-white"
        style={{ background: tone, clipPath: "polygon(0 34px, 100% 0, 100% 100%, 0 100%)" }}
      >
        {icon}
        <span className="mt-1 block font-serif text-xl leading-tight">{title}</span>
        <span className="block text-[12px] leading-snug text-white/90">{line}</span>
      </span>
    </motion.button>
  );
}
