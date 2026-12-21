# Graph Report - sojourn_al  (2026-12-21)

## Corpus Check
- 167 files · ~106,798 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: .zip 4, (none) 2, .example 1)

## Summary
- 1300 nodes · 3490 edges · 52 communities (49 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 44 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `7612c239`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- sync.ts
- json
- Code Review and Quality
- capture.ts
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
- react
- Test-Driven Development
- make-countries.mjs
- layout.tsx
- media.worker.ts
- StoryCollage.tsx
- db
- Frontend UI Engineering
- scripts
- DayView.tsx
- Hardening Controls
- reset-password/page.tsx
- Sojournal
- AGENTS.md
- Incremental Implementation
- Debugging and Error Recovery
- AppSettings.tsx
- TripTogether.tsx
- Planning and Task Breakdown
- go
- BookingsView.tsx
- Ponytail, lazy senior dev mode
- Waitlist.tsx
- Accessibility Engineering
- media.ts
- eslint.config.mjs
- Sojournal project guide
- hooks.ts

## God Nodes (most connected - your core abstractions)
1. `db()` - 107 edges
2. `patch()` - 62 edges
3. `go()` - 47 edges
4. `react` - 45 edges
5. `save()` - 30 edges
6. `uuid()` - 29 edges
7. `next` - 27 edges
8. `prettyDate()` - 27 edges
9. `Trip` - 27 edges
10. `importPhotos()` - 26 edges

## Surprising Connections (you probably didn't know these)
- `Layout` --references--> `ensureSchema()`  [INFERRED]
  PROJECT_GUIDE.md → src/lib/schema.ts
- `Layout` --references--> `db()`  [INFERRED]
  PROJECT_GUIDE.md → src/journal/db.ts
- `Layout` --references--> `patch()`  [INFERRED]
  PROJECT_GUIDE.md → src/journal/db.ts
- `WaitlistForm()` --indirect_call--> `joinWaitlist()`  [INFERRED]
  src/components/Waitlist.tsx → src/app/actions.ts
- `getMeta()` --calls--> `db()`  [EXTRACTED]
  src/journal/sync.ts → src/journal/db.ts

## Import Cycles
- 2-file cycle: `src/journal/ui/Pickers.tsx -> src/journal/ui/TripsList.tsx -> src/journal/ui/Pickers.tsx`
- 4-file cycle: `src/lib/auth.ts -> src/lib/email.ts -> src/lib/unsubscribe.ts -> src/lib/schema.ts -> src/lib/auth.ts`

## Communities (52 total, 3 thin omitted)

### Community 0 - "sync.ts"
Cohesion: 0.15
Nodes (27): buildSnapshot(), api(), applyRemote(), downloadPhotos(), getMeta(), metaKey(), pull(), pullFromStart() (+19 more)

### Community 1 - "json"
Cohesion: 0.07
Nodes (62): DELETE(), GET(), Body, GET(), ownerOf(), POST(), tripIdOk(), Feature (+54 more)

### Community 2 - "Code Review and Quality"
Cohesion: 0.07
Nodes (29): 1. Correctness, 2. Readability & Simplicity, 3. Architecture, 4. Security, 5. Performance, Change Descriptions, Change Sizing, Code Review and Quality (+21 more)

### Community 3 - "capture.ts"
Cohesion: 0.11
Nodes (26): assertPublic(), GET(), isPrivateIp(), meta(), readCapped(), enrich(), fetchPreview(), worker() (+18 more)

### Community 4 - "make-vibe-templates.ts"
Cohesion: 0.05
Nodes (40): pdf-lib@^1.17.1, pdf-lib, assets, D, hex(), layouts, render(), tape() (+32 more)

### Community 5 - "phase11.test.ts"
Cohesion: 0.14
Nodes (15): budgetSummary(), CategoryLine, FX_CURRENCIES, ITEM_CATEGORY, rateFor(), SpendSummary, spendSummary(), buildPackingList() (+7 more)

### Community 6 - "email.ts"
Cohesion: 0.09
Nodes (36): better-auth, @react-email/components, joinWaitlist(), WaitlistState, GET(), handler, POST(), POST() (+28 more)

### Community 7 - "time.ts"
Cohesion: 0.08
Nodes (45): cameraZone(), CaptureInput, CaptureResult, CaptureSource, dateFromFileName(), build(), FileNameDate, fromInstant() (+37 more)

### Community 8 - "package.json"
Cohesion: 0.10
Nodes (21): devDependencies, fake-indexeddb@^6.2.9, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, tsx@^4.23.16, @types/leaflet@^1.9.23, @types/node@^22.20.8, @types/pg@^8.23.1 (+13 more)

### Community 9 - "library.ts"
Cohesion: 0.08
Nodes (27): @vercel/analytics@^2.0.1, @phosphor-icons/react, @vercel/analytics, ease, FOLDERS, Kit, KitFolders(), KitView() (+19 more)

### Community 10 - "package.json"
Cohesion: 0.07
Nodes (39): dependencies, better-auth@^1.7.30, class-variance-authority@^0.7.1, clsx@^2.1.1, date-fns@^4.4.0, dexie@^4.4.7, dexie-react-hooks@^4.4.0, gsap@^3.15.1 (+31 more)

### Community 11 - "booking-text.ts"
Cohesion: 0.18
Nodes (15): BookingGuess, dateNear(), findDates(), push(), Found, guessBooking(), guessKind(), KIND_TESTS (+7 more)

### Community 12 - "types.ts"
Cohesion: 0.12
Nodes (26): JournalDB, Meta, NewRow, RowMap, TableRow, Base, BlobRow, Booking (+18 more)

### Community 13 - "[slug]/page.tsx"
Cohesion: 0.14
Nodes (13): date-fns, JournalIndex(), metadata, BlockView(), generateMetadata(), PostPage(), Inline(), Block (+5 more)

### Community 14 - "import-saves.ts"
Cohesion: 0.17
Nodes (21): fflate@^0.8.4, fflate, Acc, add(), ImportGroup, ImportLink, isUsefulName(), linksIn() (+13 more)

### Community 15 - "next"
Cohesion: 0.16
Nodes (13): nextConfig, OLD_HOSTS, next, NotFound(), metadata, PrivacyPage(), SECTIONS, Leave() (+5 more)

### Community 16 - "src/app/page.tsx"
Cohesion: 0.11
Nodes (24): motion, COMING, Home(), IN_APP, metadata, STRUCTURED_DATA, metadata, STRUCTURED_DATA (+16 more)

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
Cohesion: 0.11
Nodes (43): byCode, COUNTRIES, Country, COUNTRY_DATA_SOURCE, countryByCode(), countryForZone(), CURRENCIES, Currency (+35 more)

### Community 21 - "react"
Cohesion: 0.14
Nodes (25): dexie-react-hooks, lucide-react, react, OWNER, Verdict, btn, btnGhost, btnPrimary (+17 more)

### Community 22 - "Test-Driven Development"
Cohesion: 0.07
Nodes (29): Browser Testing with DevTools, Common Rationalizations, DAMP Over DRY in Tests, Decision Guide, Discover the Stack First, Name Tests Descriptively, One Assertion Per Concept, Overview (+21 more)

### Community 23 - "make-countries.mjs"
Cohesion: 0.12
Nodes (13): countries-and-timezones@^3.11.0, country-to-currency@^3.0.2, world-countries@^5.1.0, countries-and-timezones, country-to-currency, world-countries, countries, ct (+5 more)

### Community 24 - "layout.tsx"
Cohesion: 0.16
Nodes (11): bangers, bungee, caveat, fraunces, instrumentSerif, inter, metadata, permanentMarker (+3 more)

### Community 25 - "media.worker.ts"
Cohesion: 0.17
Nodes (8): exifr@^7.1.3, heic-to@^1.6.7, exifr, heic-to, decode(), isHeic(), WorkerRequest, WorkerResponse

### Community 26 - "StoryCollage.tsx"
Cohesion: 0.38
Nodes (6): Photo, PHOTOS, Polaroid(), STICKERS, StoryCollage(), StoryText()

### Community 27 - "db"
Cohesion: 0.06
Nodes (107): Layout, fake-indexeddb, vitest, bookingCategory(), bookingItemType(), bookingTitle(), dayIdFor(), deleteBooking() (+99 more)

### Community 28 - "Frontend UI Engineering"
Cohesion: 0.08
Nodes (25): Accessibility (WCAG 2.1 AA), ARIA Labels, Avoid the AI Aesthetic, Color, Common Rationalizations, Component Architecture, Component Patterns, Design System Adherence (+17 more)

### Community 29 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, countries, db:migrate, dev, lint, start, templates (+1 more)

### Community 30 - "DayView.tsx"
Cohesion: 0.13
Nodes (24): googleMapsRoute(), groupNearby(), find(), getBlob(), cssFont(), drawPrint(), drawShareCard(), loadBitmap() (+16 more)

### Community 31 - "Hardening Controls"
Cohesion: 0.08
Nodes (24): AI / LLM features, Always Do (No Exceptions), Ask First (Requires Human Approval), Authentication and sessions, Common Rationalizations, Dependencies and supply chain, Destructive operations on derived paths, Hardening Controls (+16 more)

### Community 32 - "reset-password/page.tsx"
Cohesion: 0.40
Nodes (4): metadata, ResetPasswordPage(), noop(), ResetPassword()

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

### Community 39 - "AppSettings.tsx"
Cohesion: 0.31
Nodes (13): nearbySpots(), check(), nudgeIsOn(), nudgeSupported(), savedSpots(), startNudgeWatch(), stopNudgeWatch(), turnNudgeOff() (+5 more)

### Community 40 - "TripTogether.tsx"
Cohesion: 0.11
Nodes (24): leaflet@^1.9.4, leaflet, Cluster, clusterSpots(), legBetween(), orderByNearness(), Spot, googleMapsLinkFor() (+16 more)

### Community 41 - "Planning and Task Breakdown"
Cohesion: 0.11
Nodes (18): Common Rationalizations, Output Files, Overview, Parallelization Opportunities, Plan Document Template, Planning and Task Breakdown, Red Flags, See Also (+10 more)

### Community 42 - "go"
Cohesion: 0.20
Nodes (19): AppPage(), metadata, viewport, backupCounts(), readSyncState(), setSyncUser(), AccountSection(), ago() (+11 more)

### Community 43 - "BookingsView.tsx"
Cohesion: 0.11
Nodes (27): BOOKING_EMOJI, BOOKING_LABEL, BookingInput, sortBookings(), addDocs(), DOC_LABEL, guessDocKind(), MAX_DOC_BYTES (+19 more)

### Community 44 - "Ponytail, lazy senior dev mode"
Cohesion: 0.50
Nodes (3): Before you write, Ponytail, lazy senior dev mode, The smallest complete change

### Community 46 - "Waitlist.tsx"
Cohesion: 0.26
Nodes (11): LeaveState, leaveWaitlist(), LeaveForm(), Button(), buttonVariants, Checkbox(), Input(), Label() (+3 more)

### Community 47 - "Accessibility Engineering"
Cohesion: 0.15
Nodes (12): Accessibility Engineering, Common Rationalizations, Overview, Phase 1: Route New UI Work, Phase 2: Audit, Phase 3: Manual Testing, Phase 4: Fix Violations, Red Flags (+4 more)

### Community 48 - "media.ts"
Cohesion: 0.29
Nodes (6): getWorker(), ImportOptions, ImportSummary, pending, process(), Media

### Community 49 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^10, eslint-config-next@16.5.1, eslint, eslint-config-next

### Community 50 - "Sojournal project guide"
Cohesion: 0.29
Nodes (6): Decisions so far, Find code with the map first (Graphify), How to write code here, Shipping, Sojournal project guide, What this is

### Community 51 - "hooks.ts"
Cohesion: 0.67
Nodes (3): subscribeHash(), urlCache, useRoute()

## Knowledge Gaps
- **2 isolated node(s):** `RFC-8058`, `RFC-8058`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 451 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `json`, `email.ts`, `time.ts`, `library.ts`, `package.json`, `[slug]/page.tsx`, `next`, `src/app/page.tsx`, `TripInfo.tsx`, `layout.tsx`, `db`, `DayView.tsx`, `AppSettings.tsx`, `TripTogether.tsx`, `go`, `BookingsView.tsx`, `Waitlist.tsx`, `hooks.ts`?**
  _High betweenness centrality (0.171) - this node is a cross-community bridge._
- **What connects `RFC-8058`, `RFC-8058` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `sync.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1455026455026455 - nodes in this community are weakly interconnected._
- **Why does `pdf-lib` connect `make-vibe-templates.ts` to `package.json`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **Should `json` be split into smaller, more focused modules?**
  _Cohesion score 0.06758742286218043 - nodes in this community are weakly interconnected._
- **Why does `db()` connect `db` to `sync.ts`, `capture.ts`, `types.ts`, `TripInfo.tsx`, `react`, `DayView.tsx`, `AppSettings.tsx`, `TripTogether.tsx`, `go`, `BookingsView.tsx`, `media.ts`, `hooks.ts`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Should `Code Review and Quality` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._