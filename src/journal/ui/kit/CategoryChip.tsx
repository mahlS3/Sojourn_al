/** The visible category tag on a card (the guide: show the category, not only through a gesture). */
export function CategoryChip({ label }: { label: string }) {
  return (
    <span className="rounded-full border px-2 py-0.5 text-[11px] text-ink" style={{ borderColor: "var(--sj-outline)" }}>
      {label}
    </span>
  );
}
