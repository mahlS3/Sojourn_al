"use client";

import type { ReactNode } from "react";

/**
 * Top of a main tab (Home, Journal, Companions, Trips): the olive band from the trip screens,
 * with a script kicker, the page title, and the profile photo on the right. Slanted bottom edge
 * like the bands. The colour comes from --sj-panel-top.
 */
export function TabBand({ kicker, title, right }: { kicker?: string; title: string; right?: ReactNode }) {
  return (
    <header
      className="-mx-5 mb-5 text-white"
      style={{ background: "var(--sj-panel-top)", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 22px), 0 100%)" }}
    >
      <div className="flex items-start justify-between gap-3 px-5 pb-10 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="min-w-0">
          {kicker && <p className="font-hand text-2xl text-white/85">{kicker}</p>}
          <h1 className="font-serif text-4xl tracking-tight">{title}</h1>
        </div>
        {right}
      </div>
    </header>
  );
}
