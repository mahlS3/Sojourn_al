"use client";

import { useEffect, useState, type ReactNode } from "react";
import { XIcon } from "@phosphor-icons/react";
import { blobUrl } from "@/lib/journal/store";
import { cn } from "@/lib/utils";

export const field =
  "w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm text-ink outline-none transition focus:border-accent/60 focus:ring-2 focus:ring-accent/15";
export const label = "mb-1 block text-xs font-medium uppercase tracking-wide text-muted";
export const chip = "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium";

/** A bottom sheet on phones, a centred card on wider screens. */
export function Sheet({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <button aria-label="Close" className="absolute inset-0 bg-navy-deep/40 backdrop-blur-[2px]" onClick={onClose} />
      <div className={cn("relative max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-paper shadow-2xl sm:rounded-2xl", wide ? "sm:max-w-2xl" : "sm:max-w-lg")}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-ink/10 bg-paper/95 px-5 py-3 backdrop-blur">
          <h2 className="font-serif text-xl italic">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-1.5 text-muted hover:bg-ink/5 hover:text-ink">
            <XIcon className="size-5" />
          </button>
        </div>
        <div className="px-5 pb-8 pt-4">{children}</div>
      </div>
    </div>
  );
}

/** Shows a stored photo (thumbnail by default). */
export function StoredImage({ mediaId, size = "thumb", alt = "", className }: { mediaId: string; size?: "thumb" | "preview" | "orig"; alt?: string; className?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let alive = true;
    blobUrl(`${mediaId}:${size}`).then(async (u) => {
      const url = u ?? (size !== "orig" ? await blobUrl(`${mediaId}:orig`) : null);
      if (!alive) return;
      if (url) setSrc(url);
      else setMissing(true);
    });
    return () => {
      alive = false;
    };
  }, [mediaId, size]);
  if (missing) return <div className={cn("grid place-items-center bg-cream text-[10px] text-muted", className)}>No preview</div>;
  if (!src) return <div className={cn("animate-pulse bg-cream", className)} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={cn("object-cover", className)} draggable={false} />;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-ink/15 bg-white/60 px-4 py-6 text-center text-sm text-muted">{children}</p>;
}

export function Stars({ value, onChange }: { value: number; onChange?: (n: number) => void }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} of 5`}>
      {[1, 2, 3, 4, 5].map((n) =>
        onChange ? (
          <button key={n} type="button" onClick={() => onChange(n === value ? 0 : n)} className={cn("text-xl leading-none", n <= value ? "text-mustard" : "text-ink/20")} aria-label={`${n} star${n > 1 ? "s" : ""}`}>
            ★
          </button>
        ) : (
          <span key={n} className={cn("text-sm leading-none", n <= value ? "text-mustard" : "text-ink/15")}>★</span>
        ),
      )}
    </span>
  );
}
