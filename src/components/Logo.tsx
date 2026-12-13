import Link from "next/link";

/** The Sojournal wordmark: just type. Fraunces italic, with the "al" in deep red. */
export default function Logo({ className = "text-2xl" }: { className?: string }) {
  return (
    <Link href="/" aria-label="Sojournal, home" className={`font-serif italic tracking-tight text-cream ${className}`}>
      Sojourn<span className="text-accent">al</span>
    </Link>
  );
}
