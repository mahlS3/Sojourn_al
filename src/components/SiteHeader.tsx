import Link from "next/link";
import Logo from "./Logo";

export default function SiteHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-30 flex items-center justify-between px-6 py-5">
      <Logo />
      <nav className="flex gap-5 text-sm text-ink/80">
        <Link href="/#styles" className="hidden hover:text-ink sm:inline">Styles</Link>
        <Link href="/templates" className="hover:text-ink">Templates</Link>
        <Link href="/journal" className="hover:text-ink">Journal</Link>
      </nav>
    </header>
  );
}
