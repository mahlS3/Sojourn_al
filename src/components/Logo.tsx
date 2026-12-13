import Link from "next/link";

/** The Sojournal wordmark: just type. Fraunces italic, with the "al" in deep red. */
export default function Logo({ className = "text-2xl", onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <Link href="/" aria-label="Sojournal, home" className={`font-serif italic tracking-tight ${onDark ? "text-cream" : "text-ink"} ${className}`}>
      Sojourn<span className={onDark ? "text-coral" : "text-accent"}>al</span>
    </Link>
  );
}
