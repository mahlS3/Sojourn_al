import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";

export default function NotFound() {
  return (
    <>
      <main className="mx-auto flex min-h-[80vh] max-w-xl flex-col items-start justify-center px-6 pb-24 pt-32">
        <p className="font-hand text-2xl text-accent">a wrong turn</p>
        <h1 className="mt-1 font-serif text-5xl tracking-tight sm:text-6xl">This page took a detour</h1>
        <p className="mt-4 text-lg text-ink/75">
          The best trips have a few of these. The page you were after isn&apos;t here, but the free pages are.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/" className="rounded-full bg-accent px-6 py-3 text-cream transition hover:bg-[#642521]">Back to Sojournal</Link>
          <Link href="/templates" className="rounded-full px-6 py-3 ring-1 ring-ink/20 transition hover:ring-ink/50">Free templates</Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
