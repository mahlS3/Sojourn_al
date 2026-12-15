# Sojournal

A travel journal for every taste. This is the first website: a book opening ("Sojourner" becomes "Sojournal"), Our story, a style gallery, free printable templates, Coming soon and a small opt-in waitlist.

## Run it

```bash
npm install
cp .env.example .env.local   # then set BETTER_AUTH_SECRET (openssl rand -base64 32)
                             # and DATABASE_URL, or run a local Postgres with a sojournal database
npm run db:migrate           # optional: tables are also created on first use
npm run dev                  # http://localhost:3000
```

Other scripts: `npm run build`, `npm start`, `npm run lint`, `npm run templates` (rebuilds the PDFs in `public/templates`).

## Stack

- Next.js (App Router, TypeScript, Tailwind CSS, ESLint)
- `motion`: the book opening and style gallery animations
- `lucide-react`: icons
- `better-auth` + `pg`: sign-in, set up but not used by any page yet
- `@vercel/analytics`: page analytics (works once deployed on Vercel)
- `idb-keyval`, `date-fns`: for the trip journal (browser storage, dates), not used yet
- `pdf-lib` (dev): generates the free templates

The waitlist and Better Auth share one Postgres database: Supabase in production (connected through Vercel, which sets `POSTGRES_URL`), any Postgres locally. Missing tables are created on first use, with row level security switched on so Supabase's public REST API can't read them.

## The journal app (Phase 1)

The app lives at `/app`. It is local-first: everything is saved on the phone in IndexedDB (Dexie) and works with no signal.

- `src/journal/`: data model, on-device store with a sync outbox, photo import, place matching, link capture, routes, money, packing and the nearby nudge.
- `src/journal/ui/`: the screens. One page (`/app`) with hash routes, so a single cached copy opens every screen offline.
- `public/sw.js`: service worker. Keeps `/app` for offline use and receives Android "Share to Sojournal".
- `src/app/api/`: link previews, sign-in (Better Auth), online backup (`sync`), and free services for place search (`places`), weather (`weather`) and exchange rates (`fx`).
- `npm test` runs the journal tests.

Load "the Bangkok test trip" from the trips screen to try it.
