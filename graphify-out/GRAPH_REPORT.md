# Graph Report - sojourn_al  (2026-12-21)

## Corpus Check
- 158 files · ~89,799 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: .zip 4, (none) 2, .example 1)

## Summary
- 1106 nodes · 3298 edges · 46 communities (43 shown, 3 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 44 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `372a30c7`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- db
- json
- JournalApp.tsx
- capture.ts
- make-vibe-templates.ts
- phase11.test.ts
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
- BudgetView.tsx
- media.ts
- Waitlist.tsx
- make-countries.mjs
- layout.tsx
- media.worker.ts
- StoryCollage.tsx
- trip.ts
- KitFolders.tsx
- scripts
- DayView.tsx
- ItemDetail.tsx
- reset-password/page.tsx
- Sojournal
- AGENTS.md
- BucketView.tsx
- link-preview/route.ts
- geo.ts
- MapView.tsx
- unsubscribe/page.tsx
- Sojournal project guide
- CaptureSheet
- Ponytail, lazy senior dev mode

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
- `make()` --indirect_call--> `uuid()`  [INFERRED]
  src/journal/ui/TripInfo.tsx → src/journal/db.ts

## Import Cycles
- 2-file cycle: `src/journal/ui/Pickers.tsx -> src/journal/ui/TripsList.tsx -> src/journal/ui/Pickers.tsx`
- 4-file cycle: `src/lib/auth.ts -> src/lib/email.ts -> src/lib/unsubscribe.ts -> src/lib/schema.ts -> src/lib/auth.ts`

## Communities (46 total, 3 thin omitted)

### Community 0 - "db"
Cohesion: 0.06
Nodes (110): Layout, dexie-react-hooks, lucide-react, importLinks(), byCode, COUNTRIES, Country, COUNTRY_DATA_SOURCE (+102 more)

### Community 1 - "json"
Cohesion: 0.07
Nodes (64): DELETE(), GET(), Body, GET(), ownerOf(), POST(), tripIdOk(), Feature (+56 more)

### Community 2 - "JournalApp.tsx"
Cohesion: 0.07
Nodes (63): leaflet@^1.9.4, leaflet, AppPage(), metadata, viewport, download(), exportJson(), clusterSpots() (+55 more)

### Community 3 - "capture.ts"
Cohesion: 0.23
Nodes (14): enrich(), fetchPreview(), worker(), pinFromCaption(), repairLinkTitles(), isShortMapsLink(), LinkKind, linkKind() (+6 more)

### Community 4 - "make-vibe-templates.ts"
Cohesion: 0.05
Nodes (38): assets, D, hex(), layouts, render(), tape(), Th, themes (+30 more)

### Community 5 - "phase11.test.ts"
Cohesion: 0.21
Nodes (10): nearbySpots(), SpendSummary, buildPackingList(), has(), PackingInput, lisbon, porto, clean() (+2 more)

### Community 6 - "email.ts"
Cohesion: 0.08
Nodes (39): better-auth@^1.7.30, server-only@^0.0.1, better-auth, @react-email/components, server-only, joinWaitlist(), WaitlistState, GET() (+31 more)

### Community 7 - "time.ts"
Cohesion: 0.13
Nodes (27): cameraZone(), CaptureInput, CaptureResult, CaptureSource, dateFromFileName(), build(), FileNameDate, fromInstant() (+19 more)

### Community 8 - "package.json"
Cohesion: 0.08
Nodes (35): eslintConfig, devDependencies, countries-and-timezones@^3.11.0, country-to-currency@^3.0.2, eslint@^10, eslint-config-next@16.5.1, fake-indexeddb@^6.2.9, pdf-lib@^1.17.1 (+27 more)

### Community 9 - "library.ts"
Cohesion: 0.10
Nodes (21): metadata, STRUCTURED_DATA, Download(), Library(), Tab, pngAssets, Asset, assetKinds (+13 more)

### Community 10 - "dependencies"
Cohesion: 0.07
Nodes (29): dependencies, class-variance-authority@^0.7.1, clsx@^2.1.1, dexie@^4.4.7, dexie-react-hooks@^4.4.0, idb-keyval@^6.3.0, lucide-react@^1.91.0, next@16.5.1 (+21 more)

### Community 11 - "BookingsView.tsx"
Cohesion: 0.08
Nodes (37): BookingGuess, dateNear(), findDates(), push(), Found, guessBooking(), guessKind(), KIND_TESTS (+29 more)

### Community 12 - "types.ts"
Cohesion: 0.15
Nodes (24): JournalDB, Meta, NewRow, RowMap, TableRow, Base, BlobRow, Cost (+16 more)

### Community 13 - "[slug]/page.tsx"
Cohesion: 0.15
Nodes (15): date-fns@^4.4.0, date-fns, JournalIndex(), metadata, BlockView(), generateMetadata(), PostPage(), JsonLd() (+7 more)

### Community 14 - "import-saves.ts"
Cohesion: 0.17
Nodes (21): fflate@^0.8.4, fflate, Acc, add(), ImportGroup, ImportLink, isUsefulName(), linksIn() (+13 more)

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

### Community 20 - "BudgetView.tsx"
Cohesion: 0.09
Nodes (26): BudgetSummary, budgetSummary(), CategoryLine, formatMoney(), FX_CURRENCIES, ITEM_CATEGORY, rateFor(), spendSummary() (+18 more)

### Community 21 - "media.ts"
Cohesion: 0.14
Nodes (22): deleteBooking(), remove(), getWorker(), ImportOptions, importPhotos(), ImportSummary, linkMedia(), pending (+14 more)

### Community 22 - "Waitlist.tsx"
Cohesion: 0.37
Nodes (9): @phosphor-icons/react, react, Button(), buttonVariants, Checkbox(), Input(), Label(), WaitlistForm() (+1 more)

### Community 23 - "make-countries.mjs"
Cohesion: 0.17
Nodes (9): world-countries@^5.1.0, world-countries, countries, ct, currencies, currencyNames, MAIN_ZONE, require (+1 more)

### Community 24 - "layout.tsx"
Cohesion: 0.16
Nodes (11): bangers, bungee, caveat, fraunces, instrumentSerif, inter, metadata, permanentMarker (+3 more)

### Community 25 - "media.worker.ts"
Cohesion: 0.17
Nodes (8): exifr@^7.1.3, heic-to@^1.6.7, exifr, heic-to, decode(), isHeic(), WorkerRequest, WorkerResponse

### Community 26 - "StoryCollage.tsx"
Cohesion: 0.18
Nodes (11): motion@^15.0.2, motion, Photo, PHOTOS, Polaroid(), STICKERS, StoryCollage(), StoryText() (+3 more)

### Community 27 - "trip.ts"
Cohesion: 0.17
Nodes (21): fake-indexeddb, vitest, bookingCategory(), bookingItemType(), bookingTitle(), dayIdFor(), placeBookingsOnDays(), saveBooking() (+13 more)

### Community 28 - "KitFolders.tsx"
Cohesion: 0.20
Nodes (8): @vercel/analytics@^2.0.1, @vercel/analytics, ease, FOLDERS, Kit, KitFolders(), KitView(), TemplatePage

### Community 29 - "scripts"
Cohesion: 0.22
Nodes (9): scripts, build, countries, db:migrate, dev, lint, start, templates (+1 more)

### Community 30 - "DayView.tsx"
Cohesion: 0.16
Nodes (20): googleMapsRoute(), getBlob(), cssFont(), drawPrint(), drawShareCard(), loadBitmap(), rng(), shareCard() (+12 more)

### Community 31 - "ItemDetail.tsx"
Cohesion: 0.21
Nodes (18): save(), uuid(), addPlace(), OWNER, ITEM_STATUSES, KIND_LABEL, STATUS_LABEL, Spending() (+10 more)

### Community 32 - "reset-password/page.tsx"
Cohesion: 0.43
Nodes (4): metadata, ResetPasswordPage(), noop(), ResetPassword()

### Community 33 - "Sojournal"
Cohesion: 0.40
Nodes (4): Run it, Sojournal, Stack, The journal app (Phase 1)

### Community 34 - "AGENTS.md"
Cohesion: 0.50
Nodes (3): Next.js upgrade reminders, Project guide, This is NOT the Next.js you know

### Community 35 - "BucketView.tsx"
Cohesion: 0.23
Nodes (15): capturePaste(), findUrls(), ideasFromText(), BucketView(), groupOf(), GROUPS, IdeaCard(), addPics() (+7 more)

### Community 38 - "link-preview/route.ts"
Cohesion: 0.29
Nodes (9): assertPublic(), GET(), isPrivateIp(), meta(), readCapped(), decodeEntities(), PreviewText, safeChar() (+1 more)

### Community 39 - "geo.ts"
Cohesion: 0.24
Nodes (9): Cluster, groupNearby(), find(), orderByNearness(), distanceMetres(), MatchableItem, matchItem(), MatchResult (+1 more)

### Community 40 - "MapView.tsx"
Cohesion: 0.24
Nodes (10): legBetween(), googleMapsLinkFor(), Verdict, COLORS, esc(), Filter, FILTERS, MapView() (+2 more)

### Community 41 - "unsubscribe/page.tsx"
Cohesion: 0.39
Nodes (6): LeaveState, leaveWaitlist(), LeaveForm(), Leave(), metadata, UnsubscribePage()

### Community 42 - "Sojournal project guide"
Cohesion: 0.29
Nodes (6): Decisions so far, Find code with the map first (Graphify), How to write code here, Shipping, Sojournal project guide, What this is

### Community 43 - "CaptureSheet"
Cohesion: 0.47
Nodes (5): CaptureSheet(), close(), onFiles(), saveNote(), savePaste()

### Community 44 - "Ponytail, lazy senior dev mode"
Cohesion: 0.50
Nodes (3): Before you write, Ponytail, lazy senior dev mode, The smallest complete change

## Knowledge Gaps
- **2 isolated node(s):** `RFC-8058`, `RFC-8058`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 288 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **3 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Waitlist.tsx` to `db`, `json`, `JournalApp.tsx`, `email.ts`, `package.json`, `library.ts`, `dependencies`, `BookingsView.tsx`, `types.ts`, `[slug]/page.tsx`, `BudgetView.tsx`, `media.ts`, `layout.tsx`, `StoryCollage.tsx`, `KitFolders.tsx`, `DayView.tsx`, `ItemDetail.tsx`, `reset-password/page.tsx`, `BucketView.tsx`, `MapView.tsx`, `unsubscribe/page.tsx`?**
  _High betweenness centrality (0.219) - this node is a cross-community bridge._
- **What connects `RFC-8058`, `RFC-8058` to the rest of the system?**
  _2 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `db` be split into smaller, more focused modules?**
  _Cohesion score 0.05798587377534746 - nodes in this community are weakly interconnected._
- **Why does `pdf-lib` connect `package.json` to `make-vibe-templates.ts`?**
  _High betweenness centrality (0.086) - this node is a cross-community bridge._
- **Should `json` be split into smaller, more focused modules?**
  _Cohesion score 0.06538987688098495 - nodes in this community are weakly interconnected._
- **Why does `db()` connect `db` to `json`, `JournalApp.tsx`, `capture.ts`, `BookingsView.tsx`, `types.ts`, `BudgetView.tsx`, `media.ts`, `trip.ts`, `DayView.tsx`, `ItemDetail.tsx`, `BucketView.tsx`, `MapView.tsx`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `JournalApp.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06701754385964913 - nodes in this community are weakly interconnected._