import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { SnapshotItem, TripSnapshot } from "@/journal/share-link";
import { readShare } from "@/lib/shares";

export const metadata: Metadata = {
  title: "A shared trip · Sojournal",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const EMOJI: Record<string, string> = { place: "📍", food: "🍜", stay: "🛏️", transport: "🚆", activity: "🎟️", note: "📝", link: "🔗" };

function prettyDate(date: string) {
  const d = new Date(`${date}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
}

function Photo({ token, id, big = false }: { token: string; id: string; big?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/api/s/${encodeURIComponent(token)}/photo/${encodeURIComponent(id)}?size=${big ? "preview" : "thumb"}`}
      alt=""
      loading="lazy"
      className={big ? "aspect-[4/3] w-full rounded-xl object-cover" : "h-20 w-20 shrink-0 rounded-lg object-cover"}
    />
  );
}

function Stop({ item, token }: { item: SnapshotItem; token: string }) {
  const maps =
    item.place?.lat != null && item.place?.lng != null
      ? `https://www.openstreetmap.org/?mlat=${item.place.lat}&mlon=${item.place.lng}#map=17/${item.place.lat}/${item.place.lng}`
      : null;
  return (
    <li className="rounded-2xl border border-ink/10 bg-card/80 p-3">
      <div className="flex gap-3">
        <span aria-hidden className="text-xl">{EMOJI[item.type] ?? "📍"}</span>
        <div className="min-w-0 flex-1">
          <p className="font-medium leading-snug">
            {item.startTime && <span className="mr-1.5 text-muted">{item.startTime}</span>}
            {item.title}
            {item.done && <span className="ml-1.5 text-sm text-muted">✓ done</span>}
          </p>
          {item.place && item.place.name !== item.title && <p className="text-sm text-muted">{item.place.name}</p>}
          {item.note && <p className="mt-1 whitespace-pre-line text-sm">{item.note}</p>}
          <p className="mt-1 flex gap-3 text-sm">
            {maps && (
              <a className="underline decoration-ink/30" href={maps} target="_blank" rel="noopener noreferrer nofollow">
                Map
              </a>
            )}
            {item.url && (
              <a className="underline decoration-ink/30" href={item.url} target="_blank" rel="noopener noreferrer nofollow">
                Link
              </a>
            )}
          </p>
        </div>
      </div>
      {item.photoIds.length > 0 && (
        <div className="mt-2 flex gap-1.5 overflow-x-auto">
          {item.photoIds.map((id) => (
            <Photo key={id} token={token} id={id} />
          ))}
        </div>
      )}
    </li>
  );
}

function Trip({ s, token, updatedAt }: { s: TripSnapshot; token: string; updatedAt: number }) {
  const linked = new Set(s.items.flatMap((i) => i.photoIds));
  const ideas = s.items.filter((i) => !i.dayId);
  const dates = s.startDate && s.endDate ? `${prettyDate(s.startDate)} – ${prettyDate(s.endDate)}` : "No dates yet";
  return (
    <>
      <header className="space-y-1">
        <p className="text-sm text-muted">{[s.destination, s.country].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join(", ")}</p>
        <h1 className="font-serif text-4xl leading-tight">{s.title}</h1>
        <p className="text-sm text-muted">{dates}</p>
      </header>
      {s.days.map((day, n) => {
        const stops = s.items.filter((i) => i.dayId === day.id);
        const photos = s.photos.filter((p) => p.dayId === day.id && !linked.has(p.id));
        if (!stops.length && !photos.length && !day.threeWords && !day.title) return null;
        return (
          <section key={day.id} className="space-y-3">
            <div>
              <h2 className="font-serif text-2xl">
                Day {n + 1} · {prettyDate(day.date)}
              </h2>
              {day.title && <p className="font-medium">{day.title}</p>}
              {day.threeWords && <p className="font-serif text-lg italic text-muted">{day.threeWords}</p>}
            </div>
            {photos.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {photos.slice(0, 6).map((p) => (
                  <Photo key={p.id} token={token} id={p.id} big />
                ))}
              </div>
            )}
            {stops.length > 0 && (
              <ul className="space-y-2">
                {stops.map((i) => (
                  <Stop key={i.id} item={i} token={token} />
                ))}
              </ul>
            )}
          </section>
        );
      })}
      {ideas.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-serif text-2xl">{s.bucket ? "The list" : "Ideas"}</h2>
          <ul className="space-y-2">
            {ideas.map((i) => (
              <Stop key={i.id} item={i} token={token} />
            ))}
          </ul>
        </section>
      )}
      <p className="text-xs text-muted">
        Shared from Sojournal. Last updated {new Date(updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}.
      </p>
    </>
  );
}

async function Shared({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const share = await readShare(token);
  if (!share) {
    return (
      <div className="space-y-2">
        <h1 className="font-serif text-3xl">This trip isn&apos;t shared any more</h1>
        <p className="text-muted">The person who shared it turned the link off, or the link is mistyped.</p>
      </div>
    );
  }
  return <Trip s={share.snapshot} token={token} updatedAt={share.updatedAt} />;
}

export default function SharedTripPage(props: { params: Promise<{ token: string }> }) {
  return (
    <main className="mx-auto min-h-dvh max-w-md space-y-8 px-5 pb-16 pt-8">
      <Link href="/" className="font-serif text-lg italic">
        sojourn<span className="text-accent">(al)</span>
      </Link>
      <Suspense fallback={<p className="text-muted">Opening the trip…</p>}>
        <Shared {...props} />
      </Suspense>
    </main>
  );
}
