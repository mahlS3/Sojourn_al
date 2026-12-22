/** Shared look for raised cards and buttons: a soft shadow plus a thin outline that passes 3:1,
 *  so a control still reads as tappable. Colours come from the --sj-* tokens in globals.css. */
export const raised = "rounded-2xl bg-card shadow-[0_6px_18px_-10px_rgba(23,43,70,0.35)] border border-[var(--sj-outline)]";
export const outline = { borderColor: "var(--sj-outline)" } as const;
/** Main action on olive, for the linen Trips page. */
export const btnOlive =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition active:scale-[0.98] bg-[var(--sj-olive)] text-[var(--sj-olive-fg)] hover:brightness-110";
/** Main action button on the accent token (placeholder until the accent is picked). */
export const btnAccent =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition active:scale-[0.98] bg-[var(--sj-accent)] text-[var(--sj-accent-fg)] hover:brightness-95";
