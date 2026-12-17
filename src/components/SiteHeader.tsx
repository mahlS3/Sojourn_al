import Link from "next/link";
import Logo from "./Logo";
import { WaitlistButton } from "./Waitlist";

/** Stays at the top of every page: the wordmark, four links and the waitlist button, on parchment. */
export default function SiteHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-ink/10 bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5 sm:px-6">
        <Logo className="text-[1.75rem]" />
        <nav className="ml-auto flex items-center gap-5 text-sm text-ink/75">
          <Link href="/#styles" className="hidden transition hover:text-ink sm:inline">Styles</Link>
          <Link href="/templates" className="transition hover:text-ink">Templates</Link>
          <Link href="/journal" className="transition hover:text-ink">Journal</Link>
          <a href="/app" className="font-medium text-ink transition hover:text-accent">App</a>
        </nav>
        <WaitlistButton />
      </div>
    </header>
  );
}
