import Link from "next/link";

/** The Sojournal wordmark, sojourn(al): Instrument Serif, with "(al)" in italic and the brackets softened. */
export default function Logo({ className = "text-3xl", onDark = false }: { className?: string; onDark?: boolean }) {
  return (
    <Link
      href="/"
      aria-label="Sojournal, home"
      className={`font-logo leading-none tracking-tight ${onDark ? "text-cream" : "text-[#121212]"} ${className}`}
    >
      <span aria-hidden>
        sojourn<span className="ml-[-0.06em] italic"><span className="opacity-45">(</span>al<span className="opacity-45">)</span></span>
      </span>
    </Link>
  );
}
