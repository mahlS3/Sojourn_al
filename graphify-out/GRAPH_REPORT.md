# Graph Report - sojourn_al  (2026-12-21)

## Corpus Check
- 168 files · ~107,192 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: .zip 4, (none) 2, .example 1)

## Summary
- 1303 nodes · 3498 edges · 52 communities (49 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 44 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `6e12b047`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- TripSettings.tsx
- json
- Code Review and Quality
- trip.ts
- make-vibe-templates.ts
- phase11.test.ts
- email.ts
- time.ts
- package.json
- library.ts
- package.json
- booking-text.ts
- types.ts
- [slug]/page.tsx
- import-saves.ts
- next
- src/app/page.tsx
- make-logo.py
- compilerOptions
- components.json
- TripInfo.tsx
- go
- Test-Driven Development
- make-countries.mjs
- layout.tsx
- media.worker.ts
- BudgetView.tsx
- BucketView.tsx
- Frontend UI Engineering
- scripts
- DayView.tsx
- Hardening Controls
- TripShell.tsx
- Sojournal
- AGENTS.md
- Incremental Implementation
- Debugging and Error Recovery
- geo.ts
- MapView.tsx
- Planning and Task Breakdown
- DateRangeField.tsx
- BookingsView.tsx
- Ponytail, lazy senior dev mode
- Waitlist.tsx
- Accessibility Engineering
- unsubscribe/page.tsx
- eslint.config.mjs
- Sojournal project guide
- share-card.ts

## God Nodes (most connected - your core abstractions)
1. `db()` - 107 edges
2. `patch()` - 62 edges
3. `go()` - 47 edges
4. `react` - 46 edges
5. `save()` - 30 edges
6. `uuid()` - 29 edges
7. `Trip` - 27 edges
8. `prettyDate()` - 27 edges
9. `next` - 27 edges
10. `importPhotos()` - 26 edges

## Surprising Connections (you probably didn't know these)
- `Layout` --references--> `ensureSchema()`  [INFERRED]
  PROJECT_GUIDE.md → src/lib/schema.ts
- `Layout` --references--> `db()`  [INFERRED]
  PROJECT_GUIDE.md → src/journal/db.ts
- `Layout` --references--> `patch()`  [INFERRED]
  PROJECT_GUIDE.md → src/journal/db.ts
- `getMeta()` --calls--> `db()`  [EXTRACTED]
  src/journal/sync.ts → src/journal/db.ts
- `addTag()` --calls--> `patch()`  [EXTRACTED]
  src/journal/ui/BucketView.tsx → src/journal/db.ts

## Import Cycles
- 2-file cycle: `src/journal/ui/Pickers.tsx -> src/journal/ui/TripsList.tsx -> src/journal/ui/Pickers.tsx`
- 4-file cycle: `src/lib/auth.ts -> src/lib/email.ts -> src/lib/unsubscribe.ts -> src/lib/schema.ts -> src/lib/auth.ts`

## Communities (52 total, 3 thin omitted)

### Community 0 - "TripSettings.tsx"
Cohesion: 0.42
Nodes (8): remove(), download(), exportJson(), setTripDates(), syncDays(), SYNCED_TABLES, TripSettings(), saveIt()

### Community 1 - "json"
Cohesion: 0.07
Nodes (62): DELETE(), GET(), Body, GET(), ownerOf(), POST(), tripIdOk(), Feature (+54 more)

### Community 2 - "Code Review and Quality"
Cohesion: 0.07
Nodes (29): 1. Correctness, 2. Readability & Simplicity, 3. Architecture, 4. Security, 5. Performance, Change Descriptions, Change Sizing, Code Review and Quality (+21 more)

### Community 3 - "trip.ts"
Cohesion: 0.17
Nodes (22): fake-indexeddb, save(), uuid(), linkMedia(), datesBetween(), addPlace(), askForPersistentStorage(), BANGKOK (+14 more)

### Community 4 - "make-vibe-templates.ts"
Cohesion: 0.05
Nodes (38): assets, D, hex(), layouts, render(), tape(), Th, themes (+30 more)

### Community 5 - "phase11.test.ts"
Cohesion: 0.12
Nodes (16): vitest, BudgetSummary, budgetSummary(), CategoryLine, FX_CURRENCIES, ITEM_CATEGORY, rateFor(), SpendSummary (+8 more)

### Community 6 - "email.ts"
Cohesion: 0.09
Nodes (37): better-auth@^1.7.30, server-only@^0.0.1, better-auth, @react-email/components, server-only, joinWaitlist(), GET(), handler (+29 more)

### Community 7 - "time.ts"
Cohesion: 0.13
Nodes (28): cameraZone(), CaptureInput, CaptureResult, CaptureSource, dateFromFileName(), build(), FileNameDate, fromInstant() (+20 more)

### Community 8 - "package.json"
Cohesion: 0.10
Nodes (26): devDependencies, fake-indexeddb@^6.2.9, pdf-lib@^1.17.1, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, tsx@^4.23.16, @types/leaflet@^1.9.23, @types/node@^22.20.8 (+18 more)

### Community 9 - "library.ts"
Cohesion: 0.08
Nodes (28): @vercel/analytics@^2.0.1, @phosphor-icons/react, @vercel/analytics, metadata, STRUCTURED_DATA, TemplatesPage(), ease, FOLDERS (+20 more)

### Community 10 - "package.json"
Cohesion: 0.06
Nodes (31): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, date-fns@^4.4.0, dexie@^4.4.7, dexie-react-hooks@^4.4.0, idb-keyval@^6.3.0, lucide-react@^1.91.0 (+23 more)

### Community 11 - "booking-text.ts"
Cohesion: 0.20
Nodes (14): BookingGuess, dateNear(), findDates(), push(), Found, guessBooking(), guessKind(), KIND_TESTS (+6 more)

### Community 12 - "types.ts"
Cohesion: 0.11
Nodes (31): JournalDB, Meta, NewRow, RowMap, TableRow, buildSnapshot(), safeUrl(), Base (+23 more)

### Community 13 - "[slug]/page.tsx"
Cohesion: 0.12
Nodes (20): date-fns, JournalIndex(), metadata, BlockView(), generateMetadata(), PostPage(), JsonLd(), Inline() (+12 more)

### Community 14 - "import-saves.ts"
Cohesion: 0.17
Nodes (21): fflate@^0.8.4, fflate, Acc, add(), ImportGroup, ImportLink, isUsefulName(), linksIn() (+13 more)

### Community 15 - "next"
Cohesion: 0.20
Nodes (9): nextConfig, OLD_HOSTS, next, NotFound(), metadata, PrivacyPage(), SECTIONS, Logo() (+1 more)

### Community 16 - "src/app/page.tsx"
Cohesion: 0.10
Nodes (22): motion, COMING, Home(), IN_APP, metadata, STRUCTURED_DATA, Hero(), KitFolders() (+14 more)

### Community 17 - "make-logo.py"
Cohesion: 0.12
Nodes (4): outline(), raster(), runs_for(), svg()

### Community 18 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 19 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+8 more)

### Community 20 - "TripInfo.tsx"
Cohesion: 0.09
Nodes (57): Layout, dayIdFor(), placeBookingsOnDays(), pinFromCaption(), repairLinkTitles(), byCode, COUNTRIES, Country (+49 more)

### Community 21 - "go"
Cohesion: 0.05
Nodes (97): gsap@^3.15.1, leaflet@^1.9.4, dexie-react-hooks, gsap, leaflet, lucide-react, react, AppPage() (+89 more)

### Community 22 - "Test-Driven Development"
Cohesion: 0.07
Nodes (29): Browser Testing with DevTools, Common Rationalizations, DAMP Over DRY in Tests, Decision Guide, Discover the Stack First, Name Tests Descriptively, One Assertion Per Concept, Overview (+21 more)

### Community 23 - "make-countries.mjs"
Cohesion: 0.12
Nodes (13): countries-and-timezones@^3.11.0, country-to-currency@^3.0.2, world-countries@^5.1.0, countries-and-timezones, country-to-currency, world-countries, countries, ct (+5 more)

### Community 24 - "layout.tsx"
Cohesion: 0.16
Nodes (12): bangers, bungee, caveat, fraunces, instrumentSerif, inter, metadata, permanentMarker (+4 more)

### Community 25 - "media.worker.ts"
Cohesion: 0.12
Nodes (14): exifr@^7.1.3, heic-to@^1.6.7, exifr, heic-to, getWorker(), ImportOptions, ImportSummary, pending (+6 more)

### Community 26 - "BudgetView.tsx"
Cohesion: 0.21
Nodes (14): formatMoney(), fetchRate(), BookingCard(), Bar(), BudgetView(), m(), CAT_LABEL, Figure() (+6 more)

### Community 27 - "BucketView.tsx"
Cohesion: 0.06
Nodes (58): assertPublic(), GET(), isPrivateIp(), meta(), readCapped(), capturePaste(), enrich(), fetchPreview() (+50 more)

### Community 28 - "Frontend UI Engineering"
Cohesion: 0.08
Nodes (25): Accessibility (WCAG 2.1 AA), ARIA Labels, Avoid the AI Aesthetic, Color, Common Rationalizations, Component Architecture, Component Patterns, Design System Adherence (+17 more)

### Community 29 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, countries, db:migrate, dev, lint, start, templates (+1 more)

### Community 30 - "DayView.tsx"
Cohesion: 0.23
Nodes (13): googleMapsRoute(), shareCard(), timeOf(), money(), StatusPill(), byTime(), DayData, DayView() (+5 more)

### Community 31 - "Hardening Controls"
Cohesion: 0.08
Nodes (24): AI / LLM features, Always Do (No Exceptions), Ask First (Requires Human Approval), Authentication and sessions, Common Rationalizations, Dependencies and supply chain, Destructive operations on derived paths, Hardening Controls (+16 more)

### Community 32 - "TripShell.tsx"
Cohesion: 0.25
Nodes (13): setPhotoDay(), MONTH_SHORT, prettyDate(), WEEKDAY_SHORT, DayStrip(), useDays(), useTrip(), InboxView() (+5 more)

### Community 33 - "Sojournal"
Cohesion: 0.40
Nodes (4): Run it, Sojournal, Stack, The journal app (Phase 1)

### Community 34 - "AGENTS.md"
Cohesion: 0.50
Nodes (3): Next.js upgrade reminders, Project guide, This is NOT the Next.js you know

### Community 35 - "Incremental Implementation"
Cohesion: 0.09
Nodes (22): Common Rationalizations, Contract-First Slicing, Implementation Rules, Increment Checklist, Incremental Implementation, Overview, Red Flags, Risk-First Slicing (+14 more)

### Community 38 - "Debugging and Error Recovery"
Cohesion: 0.09
Nodes (21): Build Failure Triage, Common Rationalizations, Debugging and Error Recovery, Error-Specific Patterns, Instrumentation Guidelines, Overview, Red Flags, Runtime Error Triage (+13 more)

### Community 39 - "geo.ts"
Cohesion: 0.16
Nodes (20): Cluster, groupNearby(), find(), nearbySpots(), orderByNearness(), Spot, check(), nudgeIsOn() (+12 more)

### Community 40 - "MapView.tsx"
Cohesion: 0.24
Nodes (10): legBetween(), googleMapsLinkFor(), Verdict, COLORS, esc(), Filter, FILTERS, MapView() (+2 more)

### Community 41 - "Planning and Task Breakdown"
Cohesion: 0.11
Nodes (18): Common Rationalizations, Output Files, Overview, Parallelization Opportunities, Plan Document Template, Planning and Task Breakdown, Red Flags, See Also (+10 more)

### Community 42 - "DateRangeField.tsx"
Cohesion: 0.29
Nodes (11): addDays(), dateParts(), daysInclusive(), MONTH_LONG, wallFromString(), DateRangeField(), niceDate(), pad() (+3 more)

### Community 43 - "BookingsView.tsx"
Cohesion: 0.13
Nodes (28): BOOKING_EMOJI, BOOKING_LABEL, bookingCategory(), BookingInput, bookingItemType(), bookingTitle(), deleteBooking(), saveBooking() (+20 more)

### Community 44 - "Ponytail, lazy senior dev mode"
Cohesion: 0.50
Nodes (3): Before you write, Ponytail, lazy senior dev mode, The smallest complete change

### Community 46 - "Waitlist.tsx"
Cohesion: 0.33
Nodes (9): WaitlistState, Button(), buttonVariants, Checkbox(), Input(), Label(), WaitlistButton(), WaitlistForm() (+1 more)

### Community 47 - "Accessibility Engineering"
Cohesion: 0.15
Nodes (12): Accessibility Engineering, Common Rationalizations, Overview, Phase 1: Route New UI Work, Phase 2: Audit, Phase 3: Manual Testing, Phase 4: Fix Violations, Red Flags (+4 more)

### Community 48 - "unsubscribe/page.tsx"
Cohesion: 0.39
Nodes (6): LeaveState, leaveWaitlist(), LeaveForm(), Leave(), metadata, UnsubscribePage()

### Community 49 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^10, eslint-config-next@16.5.1, eslint, eslint-config-next

### Community 50 - "Sojournal project guide"
Cohesion: 0.29
Nodes (6): Decisions so far, Find code with the map first (Graphify), How to write code here, Shipping, Sojournal project guide, What this is

### Community 51 - "share-card.ts"
Cohesion: 0.39
Nodes (8): getBlob(), cssFont(), drawPrint(), drawShareCard(), loadBitmap(), rng(), ShareCardInput, wrap()

## Knowledge Gaps
- **2 isolated node(s):** `RFC-8058`, `RFC-8058`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 452 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `go` to `TripSettings.tsx`, `json`, `email.ts`, `package.json`, `library.ts`, `package.json`, `types.ts`, `[slug]/page.tsx`, `src/app/page.tsx`, `TripInfo.tsx`, `layout.tsx`, `BudgetView.tsx`, `BucketView.tsx`, `DayView.tsx`, `TripShell.tsx`, `MapView.tsx`, `DateRangeField.tsx`, `BookingsView.tsx`, `Waitlist.tsx`, `unsubscribe/page.tsx`?**
  _High betweenness centrality (0.162) - this node is a cross-community bridge._
- **What connects `RFC-8058`, `RFC-8058` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `json` be split into smaller, more focused modules?**
  _Cohesion score 0.06526610644257703 - nodes in this community are weakly interconnected._
- **Why does `pdf-lib` connect `package.json` to `make-vibe-templates.ts`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `Code Review and Quality` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._
- **Why does `db()` connect `TripInfo.tsx` to `TripSettings.tsx`, `trip.ts`, `phase11.test.ts`, `types.ts`, `go`, `media.worker.ts`, `BudgetView.tsx`, `BucketView.tsx`, `DayView.tsx`, `TripShell.tsx`, `geo.ts`, `MapView.tsx`, `BookingsView.tsx`, `share-card.ts`?**
  _High betweenness centrality (0.075) - this node is a cross-community bridge._
- **Should `make-vibe-templates.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.053830227743271224 - nodes in this community are weakly interconnected._