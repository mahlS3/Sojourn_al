# Sojournal project guide

Read this first, then the code map, before opening files. Keep it short and current.

## How to write code here
Follow `docs/ponytail.md` (Ponytail coding rules): the smallest change that fully solves the task,
reuse what the codebase already has, no new dependency for a few lines, and never cut validation,
error handling that prevents data loss, security or accessibility.

For a specific kind of work, read the one matching guide in `docs/agent-skills/` (from Addy Osmani's
Agent Skills). Read only the one you need; don't load them all.
- Planning a feature: `planning-and-task-breakdown.md`, then `incremental-implementation.md`
- Screens and the new look: `frontend-ui-engineering.md` and `accessibility-engineering.md`
- Tests: `test-driven-development.md`. Bugs: `debugging-and-error-recovery.md`
- Before shipping: `code-review-and-quality.md`. Auth, sync, sharing, uploads: `security-and-hardening.md`

Where they disagree with Ponytail (for example how many tests or how much refactoring), Ponytail
decides how much to build. Security, accessibility and validation rules from either always apply.
Shipping follows the routine below, not the skills' own deploy advice.

## What this is
- Sojournal: a free travel planning app (bucket list -> trail -> dated trip -> journal) plus a
  marketing site with free printable scrapbook kits.
- Owner: Mahlet. Focus right now is the travel planning app. The scrapbook editor is on hold;
  the existing kits stay free as they are.
- Week plan: `/mnt/project-files/sojournal/plans/app-plan-week-of-2026-12-21.md` (launch target Fri 25 Dec).
  Bigger plan: `full-system-and-build-plan.md` in the same folder.

## Find code with the map first (Graphify)
The repo has a code map in `graphify-out/` (`GRAPH_REPORT.md` and `graph.json`).
```
python3 -m pip install graphifyy        # once per machine; the PyPI name has two y's
graphify outline src/journal/ui/DayView.tsx   # symbols and line numbers
graphify def legBetween                  # where something is defined
graphify callers patch                   # who calls it
graphify importers src/journal/geo.ts    # who imports a file
graphify query "how does sync work"      # wider question
graphify update .                        # refresh after code changes (free, about a minute)
```
Check `GRAPH_REPORT.md` "Built from commit" against `git rev-parse HEAD`; refresh it and commit
the two files when they are stale. Only those two are committed; the rest of `graphify-out/` is ignored.

## Layout
- Stack: Next.js 16 App Router, React 19, Tailwind v4, TypeScript. Next 16 differs from older
  versions: read `node_modules/next/dist/docs/` before using a Next API (see AGENTS.md).
- `src/app/` site pages: `page.tsx` (home), `templates/`, `journal/` (blog), `privacy/`, `s/[token]` (shared trips).
- `src/app/app/` mounts the travel app at `/app`. The app itself is a client-side,
  local-first app in `src/journal/`, with hash routes (`#/t/{tripId}/d/{date}`, `#/settings`, `.../map`).
  - `src/journal/db.ts`: Dexie (IndexedDB) store; `db()` and `patch()` are the hubs.
  - `src/journal/types.ts`: Trip, Day, Item, Place, Booking, Media, etc.
  - `src/journal/ui/`: screens. `JournalApp.tsx` routes, `TripShell.tsx` is the trip frame
    (desktop sidebar, phone bottom tabs), `DayView.tsx` the day plan, `MapView.tsx` the Map tab.
  - `src/journal/geo.ts` distances, walking-time legs, Google Maps route links.
  - `sync.ts` pushes to the server for signed-in users; everything works signed out and offline.
  - `public/sw.js` service worker.
- `src/app/api/` server routes: auth (Better Auth), sync, share, group, places, link-preview, fx, weather.
- `src/lib/` server code: `auth.ts` (Better Auth, email and password; `allowedHosts` covers the main
  address and the two older ones), `pg.ts`/`db.ts`/`schema.ts` (Supabase Postgres; `ensureSchema()` creates tables with
  IF NOT EXISTS and row level security), `storage.ts` (Supabase Storage bucket `sojournal-media`).
- `src/components/` site components (header, kit folders, hero, waitlist).
- `src/content/` kit library and blog posts. `scripts/` generators for templates and covers.
- Tests: `npm test` (vitest), in `src/journal/__tests__/`.

## Shipping
- Hosting: Vercel project `sojournal` (prj_PxTlkOdgkChhcHQ3r3Ga7ybLWTl9), team solo-ventures
  (team_FgQccL2wvp8UUh0d1PGlHM9B). Main address sojournal-studio.vercel.app (BETTER_AUTH_URL points there).
  The older sojourn-al-studio.vercel.app and sojournal-six.vercel.app forward to it (308, `redirects()` in `next.config.ts`).
- App work happens on branch `claude/project-thread-69fa6e`, kits work on `claude/project-thread-p764z2`,
  and the address move on `claude/project-thread-hs0mb4`. All of them deploy to production, so before any
  production deploy:
  1. `git fetch origin`, then merge the other two branches into yours (for app work:
     `git merge origin/claude/project-thread-p764z2 origin/claude/project-thread-hs0mb4`), or the
     kits, the new address and its redirects are lost.
  2. Push. The push builds a preview; it sits behind Vercel login, so open it with a share link.
  3. Check the preview at phone (500 px) and desktop (1400 px) widths with "Load the Bangkok test trip".
  4. Deploy production from that exact commit, then check `/app` and `/api/auth/get-session` (200 "null").
- The free plan's 10 GB of deployment storage is full (Vercel mail, 17 Dec). Vercel deletes the oldest
  deployments by itself; there's no charge, but old versions may not be there to roll back to.
- Build errors show as type-check failures in the Vercel build log; there's no local `node_modules`
  unless someone installs it.

## Decisions so far
- Everything stays free: no paid services or domains.
- Don't touch the waitlist data. Don't send anything to anyone from the app work.
- Main address: sojournal-studio.vercel.app (Mahlet's choice, 21 Dec).
- Landing page: "in the app now" lists the trip planner and capture with an Open the app button;
  scrapbook editor and new styles stay "coming soon".
- Map tab: kept for now. Whether to keep a full map or lean on Google Maps hand-offs is an open
  question for Mahlet (see the week plan).
- Walking times between stops are estimates from straight-line distance, not live directions.
