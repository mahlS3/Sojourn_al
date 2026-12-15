"use client";

import { ArrowLeft } from "lucide-react";
import { go } from "./hooks";

const SECTIONS = [
  {
    h: "On your phone first",
    p: "Trips, notes, plans and photos are saved in this browser on your device. Without an account, nothing leaves it except link previews: when you paste a link, our server fetches that page's title and picture for you.",
  },
  {
    h: "If you create an account",
    p: "We keep your email, your name, a scrambled copy of your password, and your sign-in sessions. Your trips, notes, plans and small copies of your photos are backed up so they open on your other devices. Full-size photos stay on your phone. Anything marked “on this phone only”, like a passport scan, is never uploaded.",
  },
  {
    h: "Where it's kept",
    p: "Backups live in a private Supabase database and private file storage. The app runs on Vercel. Only you can read your backup through the app; there are no ads, no selling and no sharing.",
  },
  {
    h: "Taking it with you, or deleting it",
    p: "Settings has a download of all your trips as a file, any time. “Delete my account” removes your account and every backed-up record and photo copy straight away. Trips already on your phone stay there until you delete them.",
  },
  {
    h: "Where the travel facts come from",
    p: "Country names, capitals, languages and calling codes come from the world-countries project by Mohammed Le Doze, under the Open Database License. Time zones come from countries-and-timezones and currencies from country-to-currency. Maps and place search use OpenStreetMap, weather uses Open-Meteo and exchange rates use Frankfurter.",
  },
  {
    h: "Questions",
    p: "Reply to any Sojournal email and a real person will answer.",
  },
];

export default function PrivacyView() {
  return (
    <main className="mx-auto min-h-dvh max-w-md space-y-6 px-5 pb-20 pt-6">
      <button className="flex items-center gap-2 text-sm text-muted" onClick={() => go("settings")}>
        <ArrowLeft size={16} /> Settings
      </button>
      <h1 className="font-serif text-3xl">Your data in the app</h1>
      {SECTIONS.map((s) => (
        <section key={s.h}>
          <h2 className="font-serif text-xl">{s.h}</h2>
          <p className="mt-1 text-sm leading-relaxed text-ink/80">{s.p}</p>
        </section>
      ))}
    </main>
  );
}
