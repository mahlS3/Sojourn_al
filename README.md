# Sojournal

A travel journal for every taste. This is the first website: a book opening ("Sojourner" becomes "Sojournal"), Our story, a style gallery, free printable templates, Coming soon and a small opt-in waitlist.

## Run it

```bash
npm install
cp .env.example .env.local   # then set BETTER_AUTH_SECRET (openssl rand -base64 32)
npm run db:migrate           # creates the Better Auth tables in data/sojournal.db
npm run dev                  # http://localhost:3000
```

Other scripts: `npm run build`, `npm start`, `npm run lint`, `npm run templates` (rebuilds the PDFs in `public/templates`).

## Stack

- Next.js (App Router, TypeScript, Tailwind CSS, ESLint)
- `motion`: the book opening and style gallery animations
- `lucide-react`: icons
- `better-auth` + `better-sqlite3`: sign-in, set up but not used by any page yet
- `@vercel/analytics`: page analytics (works once deployed on Vercel)
- `idb-keyval`, `date-fns`: for the trip journal (browser storage, dates), not used yet
- `pdf-lib` (dev): generates the free templates

The waitlist and Better Auth share a local SQLite file. Swap it for a hosted database before deploying to a serverless host.

## The journal app (Phase 1)

The app lives at `/app`. It is local-first: everything is saved on the phone in IndexedDB (Dexie) and works with no signal.

- `src/journal/`: data model, on-device store with a sync outbox, photo import (EXIF time, de-duplication, previews in a Web Worker), place matching, link capture, share card.
- `src/journal/ui/`: the screens. One page (`/app`) with hash routes, so a single cached copy opens every screen offline.
- `public/sw.js`: service worker. Keeps `/app` and its built files for offline use, and receives Android "Share to Sojournal".
- `src/app/api/link-preview`: fetches a link's title and picture, with guards against private addresses.
- `npm test` runs the date, matching and store tests.

Not in Phase 1 yet: online backup and sign-in. The sync outbox is already filled, so a server can pick it up later.
Load "the Bangkok test trip" from the trips screen to try it.
