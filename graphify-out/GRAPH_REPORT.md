# Graph Report - sojourn_al  (2026-12-21)

## Corpus Check
- 166 files · ~106,468 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: .zip 4, (none) 2, .example 1)

## Summary
- 1294 nodes · 3478 edges · 51 communities (48 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 44 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `acc83485`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- db
- json
- Code Review and Quality
- BucketView.tsx
- make-vibe-templates.ts
- money.ts
- email.ts
- time.ts
- package.json
- library.ts
- dependencies
- booking-text.ts
- types.ts
- [slug]/page.tsx
- import-saves.ts
- next
- src/app/page.tsx
- make-logo.py
- compilerOptions
- components.json
- BudgetView.tsx
- prettyDate
- Test-Driven Development
- make-countries.mjs
- layout.tsx
- media.worker.ts
- StoryCollage.tsx
- patch
- Frontend UI Engineering
- scripts
- DayView.tsx
- Hardening Controls
- reset-password/page.tsx
- Sojournal
- AGENTS.md
- Incremental Implementation
- Debugging and Error Recovery
- geo.ts
- MapView.tsx
- Planning and Task Breakdown
- package.json
- BookingsView.tsx
- Ponytail, lazy senior dev mode
- bookings.ts
- Accessibility Engineering
- share-card.ts
- eslint.config.mjs
- BookingsView

## God Nodes (most connected - your core abstractions)
1. `db()` - 107 edges
2. `patch()` - 62 edges
3. `go()` - 47 edges
4. `react` - 44 edges
5. `save()` - 30 edges
6. `uuid()` - 29 edges
7. `Trip` - 27 edges
8. `prettyDate()` - 27 edges
9. `next` - 27 edges
10. `isBucketList()` - 26 edges

## Surprising Connections (you probably didn't know these)
- `Layout` --references--> `db()`  [INFERRED]
  PROJECT_GUIDE.md → src/journal/db.ts
- `Layout` --references--> `patch()`  [INFERRED]
  PROJECT_GUIDE.md → src/journal/db.ts
- `Layout` --references--> `ensureSchema()`  [INFERRED]
  PROJECT_GUIDE.md → src/lib/schema.ts
- `pickCountry()` --calls--> `countryByCode()`  [EXTRACTED]
  src/journal/ui/TripsList.tsx → src/journal/countries.ts
- `addTag()` --calls--> `patch()`  [EXTRACTED]
  src/journal/ui/BucketView.tsx → src/journal/db.ts

## Import Cycles
- 2-file cycle: `src/journal/ui/Pickers.tsx -> src/journal/ui/TripsList.tsx -> src/journal/ui/Pickers.tsx`
- 4-file cycle: `src/lib/auth.ts -> src/lib/email.ts -> src/lib/unsubscribe.ts -> src/lib/schema.ts -> src/lib/auth.ts`

## Communities (51 total, 3 thin omitted)

### Community 0 - "db"
Cohesion: 0.05
Nodes (113): leaflet@^1.9.4, dexie-react-hooks, leaflet, lucide-react, react, AppPage(), metadata, viewport (+105 more)

### Community 1 - "json"
Cohesion: 0.07
Nodes (64): DELETE(), GET(), Body, GET(), ownerOf(), POST(), tripIdOk(), Feature (+56 more)

### Community 2 - "Code Review and Quality"
Cohesion: 0.07
Nodes (29): 1. Correctness, 2. Readability & Simplicity, 3. Architecture, 4. Security, 5. Performance, Change Descriptions, Change Sizing, Code Review and Quality (+21 more)

### Community 3 - "BucketView.tsx"
Cohesion: 0.07
Nodes (54): assertPublic(), GET(), isPrivateIp(), meta(), readCapped(), capturePaste(), enrich(), fetchPreview() (+46 more)

### Community 4 - "make-vibe-templates.ts"
Cohesion: 0.05
Nodes (40): pdf-lib@^1.17.1, pdf-lib, assets, D, hex(), layouts, render(), tape() (+32 more)

### Community 5 - "money.ts"
Cohesion: 0.24
Nodes (7): budgetSummary(), CategoryLine, FX_CURRENCIES, ITEM_CATEGORY, rateFor(), SpendSummary, spendSummary()

### Community 6 - "email.ts"
Cohesion: 0.06
Nodes (53): Decisions so far, Find code with the map first (Graphify), How to write code here, Layout, Shipping, Sojournal project guide, What this is, better-auth (+45 more)

### Community 7 - "time.ts"
Cohesion: 0.09
Nodes (41): cameraZone(), CaptureInput, CaptureResult, CaptureSource, dateFromFileName(), build(), FileNameDate, fromInstant() (+33 more)

### Community 8 - "package.json"
Cohesion: 0.10
Nodes (21): devDependencies, fake-indexeddb@^6.2.9, tailwindcss@4.3.3, @tailwindcss/turbopack@4.3.3, tsx@^4.23.16, @types/leaflet@^1.9.23, @types/node@^22.20.8, @types/pg@^8.23.1 (+13 more)

### Community 9 - "library.ts"
Cohesion: 0.07
Nodes (31): @vercel/analytics@^2.0.1, @phosphor-icons/react, @vercel/analytics, metadata, STRUCTURED_DATA, TemplatesPage(), ease, FOLDERS (+23 more)

### Community 10 - "dependencies"
Cohesion: 0.08
Nodes (24): dependencies, better-auth@^1.7.30, class-variance-authority@^0.7.1, date-fns@^4.4.0, dexie@^4.4.7, dexie-react-hooks@^4.4.0, exifr@^7.1.3, heic-to@^1.6.7 (+16 more)

### Community 11 - "booking-text.ts"
Cohesion: 0.18
Nodes (15): BookingGuess, dateNear(), findDates(), push(), Found, guessBooking(), guessKind(), KIND_TESTS (+7 more)

### Community 12 - "types.ts"
Cohesion: 0.17
Nodes (21): JournalDB, Meta, NewRow, RowMap, TableRow, Base, BlobRow, Cost (+13 more)

### Community 13 - "[slug]/page.tsx"
Cohesion: 0.15
Nodes (13): date-fns, JournalIndex(), metadata, BlockView(), generateMetadata(), PostPage(), JsonLd(), Inline() (+5 more)

### Community 14 - "import-saves.ts"
Cohesion: 0.15
Nodes (24): fflate@^0.8.4, fflate, Acc, add(), ImportGroup, ImportLink, isUsefulName(), linksIn() (+16 more)

### Community 15 - "next"
Cohesion: 0.16
Nodes (13): nextConfig, next, NotFound(), metadata, PrivacyPage(), SECTIONS, Leave(), metadata (+5 more)

### Community 16 - "src/app/page.tsx"
Cohesion: 0.12
Nodes (20): motion, COMING, Home(), IN_APP, metadata, STRUCTURED_DATA, Hero(), Marquee() (+12 more)

### Community 17 - "make-logo.py"
Cohesion: 0.12
Nodes (4): outline(), raster(), runs_for(), svg()

### Community 18 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 19 - "components.json"
Cohesion: 0.12
Nodes (16): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+8 more)

### Community 20 - "BudgetView.tsx"
Cohesion: 0.20
Nodes (11): BudgetSummary, COST_CATEGORIES, CostCategory, Bar(), BudgetView(), m(), CAT_LABEL, Figure() (+3 more)

### Community 21 - "prettyDate"
Cohesion: 0.26
Nodes (13): remove(), setPhotoDay(), prettyDate(), Day, StatusPill(), Thumb(), TYPE_EMOJI, DayStrip() (+5 more)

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
Cohesion: 0.15
Nodes (10): getWorker(), ImportOptions, ImportSummary, pending, process(), decode(), isHeic(), WorkerRequest (+2 more)

### Community 26 - "StoryCollage.tsx"
Cohesion: 0.38
Nodes (6): Photo, PHOTOS, Polaroid(), STICKERS, StoryCollage(), StoryText()

### Community 27 - "patch"
Cohesion: 0.07
Nodes (69): fake-indexeddb, vitest, setBookingPrice(), countryByCode(), currencyLabel(), patch(), save(), uuid() (+61 more)

### Community 28 - "Frontend UI Engineering"
Cohesion: 0.08
Nodes (25): Accessibility (WCAG 2.1 AA), ARIA Labels, Avoid the AI Aesthetic, Color, Common Rationalizations, Component Architecture, Component Patterns, Design System Adherence (+17 more)

### Community 29 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, countries, db:migrate, dev, lint, start, templates (+1 more)

### Community 30 - "DayView.tsx"
Cohesion: 0.21
Nodes (14): googleMapsRoute(), legBetween(), shareCard(), timeOf(), money(), byTime(), DayData, DayView() (+6 more)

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

### Community 39 - "geo.ts"
Cohesion: 0.16
Nodes (20): Cluster, groupNearby(), find(), nearbySpots(), orderByNearness(), Spot, check(), nudgeIsOn() (+12 more)

### Community 40 - "MapView.tsx"
Cohesion: 0.17
Nodes (13): googleMapsLinkFor(), ITEM_STATUSES, Trip, Verdict, KIND_LABEL, STATUS_LABEL, COLORS, esc() (+5 more)

### Community 41 - "Planning and Task Breakdown"
Cohesion: 0.11
Nodes (18): Common Rationalizations, Output Files, Overview, Parallelization Opportunities, Plan Document Template, Planning and Task Breakdown, Red Flags, See Also (+10 more)

### Community 42 - "package.json"
Cohesion: 0.11
Nodes (17): clsx@^2.1.1, idb-keyval@^6.3.0, pg@^8.23.1, @radix-ui/react-label@^2.1.20, @radix-ui/react-slot@^1.5.3, resend@^6.44.0, tailwind-merge@^3.7.3, name (+9 more)

### Community 43 - "BookingsView.tsx"
Cohesion: 0.22
Nodes (15): addDocs(), DOC_LABEL, guessDocKind(), MAX_DOC_BYTES, openDoc(), removeDoc(), sizeLabel(), updateDoc() (+7 more)

### Community 44 - "Ponytail, lazy senior dev mode"
Cohesion: 0.50
Nodes (3): Before you write, Ponytail, lazy senior dev mode, The smallest complete change

### Community 46 - "bookings.ts"
Cohesion: 0.21
Nodes (12): BOOKING_EMOJI, BOOKING_LABEL, bookingCategory(), BookingInput, bookingItemType(), bookingTitle(), dayIdFor(), deleteBooking() (+4 more)

### Community 47 - "Accessibility Engineering"
Cohesion: 0.15
Nodes (12): Accessibility Engineering, Common Rationalizations, Overview, Phase 1: Route New UI Work, Phase 2: Audit, Phase 3: Manual Testing, Phase 4: Fix Violations, Red Flags (+4 more)

### Community 48 - "share-card.ts"
Cohesion: 0.39
Nodes (8): getBlob(), cssFont(), drawPrint(), drawShareCard(), loadBitmap(), rng(), ShareCardInput, wrap()

### Community 49 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^10, eslint-config-next@16.5.1, eslint, eslint-config-next

### Community 50 - "BookingsView"
Cohesion: 0.40
Nodes (5): sortBookings(), BookingsView(), edit(), priceOf(), emptyInput()

## Knowledge Gaps
- **2 isolated node(s):** `RFC-8058`, `RFC-8058`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 450 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `db` to `json`, `BucketView.tsx`, `email.ts`, `time.ts`, `library.ts`, `dependencies`, `[slug]/page.tsx`, `next`, `src/app/page.tsx`, `BudgetView.tsx`, `prettyDate`, `layout.tsx`, `patch`, `DayView.tsx`, `MapView.tsx`, `package.json`, `BookingsView.tsx`?**
  _High betweenness centrality (0.172) - this node is a cross-community bridge._
- **What connects `RFC-8058`, `RFC-8058` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `db` be split into smaller, more focused modules?**
  _Cohesion score 0.050359712230215826 - nodes in this community are weakly interconnected._
- **Why does `pdf-lib` connect `make-vibe-templates.ts` to `package.json`?**
  _High betweenness centrality (0.077) - this node is a cross-community bridge._
- **Should `json` be split into smaller, more focused modules?**
  _Cohesion score 0.06538987688098495 - nodes in this community are weakly interconnected._
- **Why does `db()` connect `db` to `json`, `BucketView.tsx`, `email.ts`, `types.ts`, `import-saves.ts`, `BudgetView.tsx`, `prettyDate`, `media.worker.ts`, `patch`, `DayView.tsx`, `geo.ts`, `MapView.tsx`, `BookingsView.tsx`, `bookings.ts`, `share-card.ts`, `BookingsView`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Should `Code Review and Quality` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._