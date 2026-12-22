"use client";

import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { outline, raised } from "./surface";

/** Never a blank screen: says why it's empty, what goes here, and one button to start. */
export function EmptyState({ icon, title, body, action }: { icon?: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className={`${raised} p-6 text-center`} style={outline}>
      {icon && <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-full bg-ink/5 text-ink">{icon}</div>}
      <p className="font-serif text-2xl">{title}</p>
      <p className="mx-auto mt-2 max-w-xs text-sm text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Shown while loading, so "nothing here" only appears once loading is done. */
export function LoadingState({ label, rows = 2, height = "h-20" }: { label: string; rows?: number; height?: string }) {
  return (
    <div role="status" aria-live="polite" className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} className={`${height} rounded-2xl`} />
      ))}
      <span className="sr-only">{label}</span>
    </div>
  );
}
