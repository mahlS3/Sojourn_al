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
