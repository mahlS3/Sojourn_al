import { StarIcon } from "@phosphor-icons/react";

/** A read-only star rating, small, for cards and rows. */
export function Stars({ value, size = 12 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-px text-[var(--sj-olive)]" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon key={n} size={size} weight={n <= value ? "fill" : "regular"} aria-hidden />
      ))}
    </span>
  );
}
