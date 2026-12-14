import Link from "next/link";
import Logo from "./Logo";

/** Shared footer. Work in progress: not yet used on the home or templates pages. */
export default function SiteFooter() {
  return (
    <footer className="bg-navy-deep">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-10 text-sm text-cream/60">
        <Logo className="text-xl" onDark />
        <nav className="flex gap-5">
          <Link href="/templates" className="hover:text-cream">Templates</Link>
        </nav>
      </div>
    </footer>
  );
}
