import type { Metadata } from "next";
import Link from "next/link";
import Library from "@/components/Library";

export const metadata: Metadata = {
  title: "Free templates & assets — Sojournal",
  description: "The My trip in review kit and more printable travel journal pages, plus free stickers, sticker packs and washi tape.",
};

export default function TemplatesPage() {
  return (
    <main className="mx-auto max-w-6xl px-6 pb-24 pt-24">
      <Link href="/" className="text-sm opacity-60 hover:opacity-100">← Sojournal</Link>
      <p className="font-hand mt-6 text-2xl text-[var(--accent)]">Free, forever</p>
      <h1 className="font-serif text-5xl">Templates &amp; assets</h1>
      <p className="mt-3 max-w-xl text-lg opacity-75">Print a page, stick things in, decorate it your way. Hover any item to download — no sign-up needed.</p>
      <div className="mt-10"><Library /></div>
    </main>
  );
}
