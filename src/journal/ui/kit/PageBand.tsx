"use client";

import { ArrowLeftIcon } from "./icons";
import type { ReactNode } from "react";

/**
 * Header for the pages behind a panel: the same green as the panel screen's top, a small pill
 * back to the panels, the page's icon and name, and a slanted bottom edge like the bands.
 */
export function PageBand({ back, onBack, icon, title, sub, right }: { back: string; onBack: () => void; icon?: ReactNode; title: string; sub?: string; right?: ReactNode }) {
  return (
    <div className="relative text-white" style={{ background: "var(--sj-panel-top)", clipPath: "polygon(0 0, 100% 0, 100% calc(100% - 18px), 0 100%)" }}>
      <div className="flex items-center justify-between px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <BackPill label={back} onClick={onBack} />
        {right}
      </div>
      <div className="flex items-center gap-2.5 px-5 pb-8 pt-1">
        {icon}
        <div className="min-w-0">
          <h1 className="truncate font-serif text-[1.7rem] leading-tight">{title}</h1>
          {sub && <p className="truncate text-xs text-white/85">{sub}</p>}
        </div>
      </div>
    </div>
  );
}

/** The small linen pill with an arrow that leads back, used at the top of pages inside a trip. */
export function BackPill({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex min-h-12 min-w-0 items-center">
      <span className="flex min-w-0 items-center gap-1 rounded-full bg-[#FFF9F3] px-3.5 py-2 text-[13px] font-semibold text-[#2B3A26] shadow-[0_2px_8px_rgba(0,0,0,0.25)]">
        <ArrowLeftIcon size={13} weight="bold" aria-hidden className="shrink-0" /> <span className="truncate">{label}</span>
      </span>
    </button>
  );
}
