import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import LeaveForm from "./LeaveForm";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Leave the list · Sojournal",
  robots: { index: false },
};

async function Leave({ searchParams }: PageProps<"/unsubscribe">) {
  const q = await searchParams;
  const email = typeof q.e === "string" ? q.e : "";
  const token = typeof q.t === "string" ? q.t : "";
  if (!email || !token) {
    return (
      <p className="text-lg text-ink/80">
        This page needs the link from the bottom of one of our emails. If you can&apos;t find it, just reply to any
        Sojournal email and we&apos;ll take you off by hand.
      </p>
    );
  }
  // The button, not the link, does the unsubscribing, so mail scanners that open links can't.
  return <LeaveForm email={email} token={token} />;
}

export default function UnsubscribePage(props: PageProps<"/unsubscribe">) {
  return (
    <>
      <main className="mx-auto min-h-[70vh] max-w-xl px-6 pb-24 pt-32">
        <p className="font-hand text-2xl text-accent">no hard feelings</p>
        <h1 className="mt-1 font-serif text-5xl tracking-tight">Leave the list</h1>
        <div className="mt-8">
          <Suspense fallback={<p className="text-muted">One moment…</p>}>
            <Leave {...props} />
          </Suspense>
        </div>
        <p className="mt-12 text-sm text-muted">
          The free pages stay free either way. <Link href="/templates" className="underline hover:text-ink">Browse them here</Link>.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
