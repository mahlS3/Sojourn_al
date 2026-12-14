import type { Metadata } from "next";
import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Sojournal keeps about you, why, and how to leave the list. Short and plain.",
  alternates: { canonical: "/privacy" },
};

const SECTIONS = [
  {
    h: "Your email, if you join the list",
    p: "When you drop your email in, we keep the address and the date you joined. We use it for two things only: a short welcome, and one note when Sojournal opens. We don't sell it, share it or add you to anything else.",
  },
  {
    h: "Leaving the list",
    p: "Every email has a “Leave the list” link at the bottom. One tap takes you off, and we stop writing straight away. You can also reply to any of our emails and we'll take you off by hand.",
  },
  {
    h: "Who helps us",
    p: "The list is stored in a Supabase database. Emails are sent through Resend. The site runs on Vercel, which also counts page visits for us without cookies and without tracking you across other sites.",
  },
  {
    h: "Downloads",
    p: "The free pages and stickers need no sign-up. Downloading them doesn't tell us who you are.",
  },
  {
    h: "Gumroad",
    p: "If you get a kit from our Gumroad shop, Gumroad handles the checkout and its own privacy policy applies there.",
  },
  {
    h: "Questions",
    p: "Reply to any Sojournal email and a real person will answer. If you'd like to see or delete what we hold about you, ask and we'll do it.",
  },
];

export default function PrivacyPage() {
  return (
    <>
      <main className="mx-auto max-w-2xl px-6 pb-24 pt-28">
        <Link href="/" className="text-sm opacity-60 hover:opacity-100">← Sojournal</Link>
        <p className="mt-6 font-hand text-2xl text-accent">short and plain</p>
        <h1 className="font-serif text-5xl tracking-tight">Privacy</h1>
        <p className="mt-3 text-sm text-muted">Last updated 14 December 2026</p>
        <div className="mt-10 space-y-8">
          {SECTIONS.map((s) => (
            <section key={s.h}>
              <h2 className="font-serif text-2xl">{s.h}</h2>
              <p className="mt-2 text-lg leading-relaxed text-ink/80">{s.p}</p>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
