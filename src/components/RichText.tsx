import Link from "next/link";
import type { ReactNode } from "react";

/** Turns "[words](/link)" and "**bold**" in a post's text into links and bold. */
export function Inline({ text }: { text: string }) {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) {
      const href = m[2];
      out.push(
        href.startsWith("/") ? (
          <Link key={m.index} href={href} className="font-medium text-accent underline decoration-accent/30 underline-offset-4 hover:decoration-accent">{m[1]}</Link>
        ) : (
          <a key={m.index} href={href} rel="noopener" className="font-medium text-accent underline decoration-accent/30 underline-offset-4 hover:decoration-accent">{m[1]}</a>
        ),
      );
    } else {
      out.push(<strong key={m.index} className="font-semibold text-ink">{m[3]}</strong>);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out}</>;
}

/** Plain text of a post's inline markup, for descriptions and structured data. */
export const plain = (text: string) => text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1");
