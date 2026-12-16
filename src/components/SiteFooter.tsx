import Link from "next/link";
import Logo from "./Logo";
import { fromWebsite, GUMROAD_STORE } from "@/lib/site";

/** The footer on every page: the wordmark and the few links people look for. */
export default function SiteFooter() {
  return (
    <footer className="bg-navy-deep">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-10 text-sm text-cream/70">
        <div className="space-y-2">
          <Logo className="text-xl" onDark />
          <p>Made in pursuit of small moments.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/#story" className="hover:text-cream">Our story</Link>
          <Link href="/#styles" className="hover:text-cream">Styles</Link>
          <Link href="/templates" className="hover:text-cream">Free templates</Link>
          <Link href="/journal" className="hover:text-cream">Journal</Link>
          <a href={fromWebsite(GUMROAD_STORE)} className="hover:text-cream" rel="noopener">Shop on Gumroad</a>
          <Link href="/privacy" className="hover:text-cream">Privacy</Link>
        </nav>
      </div>
    </footer>
  );
}
