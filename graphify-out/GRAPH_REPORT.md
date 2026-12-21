# Graph Report - sojourn_al  (2026-12-21)

## Corpus Check
- 155 files · ~88,574 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: .zip 4, .example 1, (none) 1)

## Summary
- 1092 nodes · 3284 edges · 38 communities (34 shown, 4 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 41 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bafd1349`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- db
- json
- JournalApp.tsx
- capture.ts
- make-vibe-templates.ts
- patch
- email.ts
- time.ts
- package.json
- library.ts
- dependencies
- BookingsView.tsx
- types.ts
- [slug]/page.tsx
- import-saves.ts
- next
- src/app/page.tsx
- make-logo.py
- compilerOptions
- components.json
- phase11.test.ts
- bookings.test.ts
- Waitlist.tsx
- make-countries.mjs
- layout.tsx
- media.worker.ts
- StoryCollage.tsx
- bookings.ts
- KitFolders.tsx
- scripts
- buildSnapshot
- eslint.config.mjs
- reset-password/page.tsx
- Sojournal
- AGENTS.md
- @radix-ui/react-slot

## God Nodes (most connected - your core abstractions)
1. `db()` - 106 edges
2. `patch()` - 61 edges
3. `go()` - 47 edges
4. `react` - 44 edges
5. `save()` - 30 edges
6. `uuid()` - 29 edges
7. `next` - 27 edges
8. `prettyDate()` - 27 edges
9. `Trip` - 27 edges
10. `importPhotos()` - 26 edges

## Surprising Connections (you probably didn't know these)
- `WaitlistForm()` --indirect_call--> `joinWaitlist()`  [INFERRED]
  src/components/Waitlist.tsx → src/app/actions.ts
- `getMeta()` --calls--> `db()`  [EXTRACTED]
  src/journal/sync.ts → src/journal/db.ts
- `make()` --indirect_call--> `uuid()`  [INFERRED]
  src/journal/ui/TripInfo.tsx → src/journal/db.ts
- `setRate()` --calls--> `patch()`  [EXTRACTED]
  src/journal/ui/BudgetView.tsx → src/journal/db.ts
- `onFiles()` --calls--> `importPhotos()`  [EXTRACTED]
  src/journal/ui/CaptureSheet.tsx → src/journal/media.ts

## Import Cycles
- 2-file cycle: `src/journal/ui/Pickers.tsx -> src/journal/ui/TripsList.tsx -> src/journal/ui/Pickers.tsx`
- 4-file cycle: `src/lib/auth.ts -> src/lib/email.ts -> src/lib/unsubscribe.ts -> src/lib/schema.ts -> src/lib/auth.ts`

## Communities (38 total, 4 thin omitted)

### Community 0 - "db"
Cohesion: 0.05
Nodes (127): dexie-react-hooks, fake-indexeddb, lucide-react, react, db(), remove(), save(), uuid() (+119 more)

### Community 1 - "json"
Cohesion: 0.05
Nodes (75): better-auth, DELETE(), GET(), handler, POST(), GET(), Body, GET() (+67 more)

### Community 2 - "JournalApp.tsx"
Cohesion: 0.07
Nodes (62): leaflet@^1.9.4, leaflet, AppPage(), metadata, viewport, download(), exportJson(), clusterSpots() (+54 more)

### Community 3 - "capture.ts"
Cohesion: 0.05
Nodes (61): assertPublic(), GET(), isPrivateIp(), meta(), readCapped(), capturePaste(), enrich(), fetchPreview() (+53 more)

### Community 4 - "make-vibe-templates.ts"
Cohesion: 0.05
Nodes (38): assets, D, hex(), layouts, render(), tape(), Th, themes (+30 more)

### Community 5 - "patch"
Cohesion: 0.08
Nodes (57): byCode, COUNTRIES, Country, COUNTRY_DATA_SOURCE, countryByCode(), countryForZone(), CURRENCIES, Currency (+49 more)

### Community 6 - "email.ts"
Cohesion: 0.09
Nodes (34): server-only@^0.0.1, @react-email/components, server-only, joinWaitlist(), WaitlistState, POST(), RFC-8058, LeaveState (+26 more)

### Community 7 - "time.ts"
Cohesion: 0.09
Nodes (40): cameraZone(), CaptureInput, CaptureResult, CaptureSource, dateFromFileName(), build(), FileNameDate, fromInstant() (+32 more)

### Community 8 - "package.json"
Cohesion: 0.10
Nodes (28): devDependencies, countries-and-timezones@^3.11.0, fake-indexeddb@^6.2.9, pdf-lib@^1.17.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, tsx@^4.23.16, @types/leaflet@^1.9.23 (+20 more)

### Community 9 - "library.ts"
Cohesion: 0.10
Nodes (21): metadata, STRUCTURED_DATA, Download(), Library(), Tab, pngAssets, Asset, assetKinds (+13 more)

### Community 10 - "dependencies"
Cohesion: 0.07
Nodes (27): dependencies, better-auth@^1.7.30, class-variance-authority@^0.7.1, clsx@^2.1.1, dexie@^4.4.7, dexie-react-hooks@^4.4.0, idb-keyval@^6.3.0, lucide-react@^1.91.0 (+19 more)

### Community 11 - "BookingsView.tsx"
Cohesion: 0.14
Nodes (23): deleteBooking(), sortBookings(), addDocs(), DOC_LABEL, guessDocKind(), MAX_DOC_BYTES, openDoc(), removeDoc() (+15 more)

### Community 12 - "types.ts"
Cohesion: 0.14
Nodes (22): JournalDB, Meta, NewRow, RowMap, TableRow, Base, BlobRow, BOOKING_KINDS (+14 more)

### Community 13 - "[slug]/page.tsx"
Cohesion: 0.15
Nodes (15): date-fns@^4.4.0, date-fns, JournalIndex(), metadata, BlockView(), generateMetadata(), PostPage(), JsonLd() (+7 more)

### Community 14 - "import-saves.ts"
Cohesion: 0.17
Nodes (22): fflate@^0.8.4, fflate, Acc, add(), ImportGroup, ImportLink, isUsefulName(), linksIn() (+14 more)

### Community 15 - "next"
Cohesion: 0.17
Nodes (13): nextConfig, next, NotFound(), Home(), metadata, PrivacyPage(), SECTIONS, TemplatesPage() (+5 more)

### Community 16 - "src/app/page.tsx"
Cohesion: 0.14
Nodes (13): COMING, IN_APP, metadata, STRUCTURED_DATA, Hero(), Marquee(), WORDS, Reveal() (+5 more)

### Community 17 - "make-logo.py"
Cohesion: 0.12
Nodes (4): outline(), raster(), runs_for(), svg()

### Community 18 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 19 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+8 more)

### Community 20 - "phase11.test.ts"
Cohesion: 0.17
Nodes (12): vitest, BudgetSummary, budgetSummary(), CategoryLine, FX_CURRENCIES, ITEM_CATEGORY, rateFor(), SpendSummary (+4 more)

### Community 21 - "bookings.test.ts"
Cohesion: 0.20
Nodes (14): BookingGuess, dateNear(), findDates(), push(), Found, guessBooking(), guessKind(), KIND_TESTS (+6 more)

### Community 22 - "Waitlist.tsx"
Cohesion: 0.33
Nodes (9): @phosphor-icons/react@^2.1.10, @phosphor-icons/react, Button(), buttonVariants, Checkbox(), Input(), Label(), WaitlistForm() (+1 more)

### Community 23 - "make-countries.mjs"
Cohesion: 0.14
Nodes (11): country-to-currency@^3.0.2, world-countries@^5.1.0, country-to-currency, world-countries, countries, ct, currencies, currencyNames (+3 more)

### Community 24 - "layout.tsx"
Cohesion: 0.16
Nodes (11): bangers, bungee, caveat, fraunces, instrumentSerif, inter, metadata, permanentMarker (+3 more)

### Community 25 - "media.worker.ts"
Cohesion: 0.17
Nodes (8): exifr@^7.1.3, heic-to@^1.6.7, exifr, heic-to, decode(), isHeic(), WorkerRequest, WorkerResponse

### Community 26 - "StoryCollage.tsx"
Cohesion: 0.18
Nodes (11): motion@^15.0.2, motion, Photo, PHOTOS, Polaroid(), STICKERS, StoryCollage(), StoryText() (+3 more)

### Community 27 - "bookings.ts"
Cohesion: 0.23
Nodes (12): BOOKING_EMOJI, BOOKING_LABEL, bookingCategory(), BookingInput, bookingItemType(), bookingTitle(), dayIdFor(), placeBookingsOnDays() (+4 more)

### Community 28 - "KitFolders.tsx"
Cohesion: 0.20
Nodes (8): @vercel/analytics@^2.0.1, @vercel/analytics, ease, FOLDERS, Kit, KitFolders(), KitView(), TemplatePage

### Community 29 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, countries, db:migrate, dev, lint, start, templates (+1 more)

### Community 30 - "buildSnapshot"
Cohesion: 0.43
Nodes (8): buildSnapshot(), call(), CopyOrShare(), PlanTogether(), act(), ShareLink(), publish(), setOpt()

### Community 31 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^10, eslint-config-next@16.5.1, eslint, eslint-config-next

### Community 32 - "reset-password/page.tsx"
Cohesion: 0.40
Nodes (4): metadata, ResetPasswordPage(), noop(), ResetPassword()

### Community 33 - "Sojournal"
Cohesion: 0.40
Nodes (4): Run it, Sojournal, Stack, The journal app (Phase 1)

## Knowledge Gaps
- **2 isolated node(s):** `RFC-8058`, `RFC-8058`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 277 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `db` to `json`, `JournalApp.tsx`, `capture.ts`, `patch`, `email.ts`, `time.ts`, `package.json`, `library.ts`, `dependencies`, `BookingsView.tsx`, `[slug]/page.tsx`, `Waitlist.tsx`, `layout.tsx`, `StoryCollage.tsx`, `KitFolders.tsx`?**
  _High betweenness centrality (0.243) - this node is a cross-community bridge._
- **What connects `RFC-8058`, `RFC-8058` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `db` be split into smaller, more focused modules?**
  _Cohesion score 0.05022048015678589 - nodes in this community are weakly interconnected._
- **Why does `pdf-lib` connect `package.json` to `make-vibe-templates.ts`?**
  _High betweenness centrality (0.112) - this node is a cross-community bridge._
- **Should `json` be split into smaller, more focused modules?**
  _Cohesion score 0.05177993527508091 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `json`, `JournalApp.tsx`, `make-vibe-templates.ts`, `email.ts`, `package.json`, `library.ts`, `dependencies`, `[slug]/page.tsx`, `src/app/page.tsx`, `Waitlist.tsx`, `layout.tsx`, `StoryCollage.tsx`, `reset-password/page.tsx`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Should `JournalApp.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06701754385964913 - nodes in this community are weakly interconnected._