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

## Trip journal (Phase 1: capture and timeline)

`/trips` is the app you open on a trip. It runs in the browser and saves to IndexedDB, so it works without an account and keeps photos on the device.

- **Trips and days:** a trip's dates make its day pages. Each day shows plans and photos in time order, with "needs confirming" items and unchecked hard times at the top, a quick-add row, the day's three words, money and a note.
- **Capture (the + button):** photos from the camera roll (dates and GPS read from the original file, then the file name; undated photos go to the Undated tab, never to today; a photo taken during a planned item joins it), pasted links with an Open Graph preview from `/api/link-preview` (Google Maps links become places), and quick notes.
- **Items:** status, times, hard-time check, place with a Maps link, note, booking files, planned and actual cost, photos, and a review (rating, what you had, thoughts, verdict).
- **Plan, Inbox, Places, Documents, Pinned note:** every plan by status with totals; ideas without a day; reviewed places on a map filtered by verdict; document, packing and gift checklists with expiry warnings and files kept on the device; the pinned trip note.
- **Share this day:** a 1080×1920 Story card, shared through the phone's share sheet or saved.
- **Demo:** "Open the Bangkok demo trip" loads the 1 to 10 Dec 2026 test trip.
- **Android share target:** `/trips?title=…&text=…&url=…` opens the link capture, ready for a `share_target` in the web manifest.

Code: `src/lib/journal` (model, storage, EXIF and capture rules, seed, Story card) and `src/components/journal` (the screens).
