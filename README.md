# Sojournal

Marketing site MVP: animated book hero, our story, free PDF templates, style gallery, coming soon, waitlist.

**Stack:** Next.js (App Router) · Tailwind · Better Auth (email + password) · SQLite (`better-sqlite3`) · Motion · Vercel Analytics · pdf-lib.

## Run
```bash
cp .env.example .env.local   # set BETTER_AUTH_SECRET
npm install
npm run db:migrate           # creates Better Auth tables (waitlist table auto-creates)
npm run dev
```
`npm run templates` regenerates PDFs + PNG thumbnails (`public/templates`, needs `pdftoppm`) and SVG assets (`public/assets`). Library lists live in `src/content/library.ts`.

## Notes
- **Hosting:** SQLite needs a persistent disk (Fly.io/Railway/VPS). For Vercel, swap `src/lib/db.ts` for Turso/Postgres (Better Auth supports both). Run `db:migrate` on deploy.
- **Analytics:** `@vercel/analytics` (page views + `download`, `style_preview`, `waitlist_signup` events). Swap for Plausible if not on Vercel.
- **Waitlist:** double-opt-in is not built; consent checkbox, honeypot and basic rate limit are. Emails live in the `waitlist` table.
- Story copy in `src/content/site.ts` is draft text to be edited by Mahlet.
