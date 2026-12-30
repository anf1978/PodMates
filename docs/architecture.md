# Architecture

How PodMates is put together, layer by layer. Each feature has its section in
[architecture-features.md](architecture-features.md). What the app does and the data it keeps:
[overview.md](overview.md). Rules for changing it: [CLAUDE.md](../CLAUDE.md). Terms: [glossary.md](glossary.md).

## Big picture

PodMates is a static Vite site. `index.html` holds markup, the main CSS and two script tags: `src/main.ts`, and the colour-theme
pre-paint placeholder, which the build replaces with `src/features/themes/prepaint.ts` as a plain script because it must run
before first paint. `tests/static-shell.test.ts` rejects any other inline script or event handler. Nothing is published
on `window`.

`src/main.ts` runs once the document is parsed. It imports the **composition root**, `src/app/`, in a fixed order that sets the
order of the page's listeners:

1. `page.ts` starts loading the card data and mounts the deck form and the mode tabs.
2. `input-limits.ts` and `card-clicks.ts` add the page-wide focus and click delegates.
3. One wiring module per feature supplies its ports from services and other features' exports.

Then `main.ts` installs the page-wide helpers (error handlers, Back closes a dialog, sticky Close, the "Collapse −" footers),
mounts notifications and tutorials in the account bar, and restores the tab that was open.

```mermaid
flowchart TB
  H["index.html<br/>static markup + CSS"] -->|module tag| M["src/main.ts"]
  M --> A["app/ (composition root)"]
  A --> F["features/*"]
  A --> S["services/"]
  F --> UI["ui/"]
  F --> S
  S --> C["services/cloud (Firebase)"]
  S --> K["cards/ + DB worker"]
  F --> E["engine/ (pure)"]
  S --> E
  E --> K
  E --> D["data/ (curated tables)"]
```

`src/app/` also holds what several features share: `battle.ts` (the decks compared now and the Gathering they came from),
`active-pod.ts`, `mode.ts` (the Deck chart and MyPods tabs) and `analysis.ts` (one decklist to an analysis). They have no side
effects when imported, so any wiring module may use them. No wiring module imports another that mounts something.

## Layers

| Folder                 | Owns                                                            | May import                                            |
| ---------------------- | --------------------------------------------------------------- | ----------------------------------------------------- |
| `src/app/`             | Composition root: one wiring module per feature, shared pieces  | anything                                              |
| `src/features/<name>/` | One user-facing area each                                       | `ui`, `engine`, `cards`, `services`, `data`, `shared` |
| `src/services/`        | Shared state and behaviour                                      | `ui`, `engine`, `cards`, `data`, `shared`             |
| `src/services/cloud/`  | Firebase Auth and Firestore, one repository per area            | the same, and the Firebase SDK (only here)            |
| `src/engine/`          | Pure deck analysis and scoring                                  | own files, `cards`, `data` (not the loader), `shared` |
| `src/cards/`           | Card tuples, database worker and codec, lookup, decklist parser | own files, `shared`, `data/load-dataset`              |
| `src/data/`            | Curated tables, game content and the dataset loader             | not `engine`, `features` or `app`                     |
| `src/ui/`              | Shared primitives                                               | own files, `shared`                                   |
| `src/shared/`          | Code run by the app and by the pipelines                        | own files only; no browser or Node APIs               |
| `src/styles/`          | `tokens.css` (custom properties) and `base.css`                 | —                                                     |

`features`, `services`, `ui` and `engine` have a `CLAUDE.md` with their file list and rules.

**Events:** features talk to each other through ports or through `src/services/events.ts`, a typed list of every message with a
comment on what each one means.

### `src/shared`

PriceScry's name key, shard hash, day numbers and consensus price (`pricescry.ts`), the trade plan (`trade-plan.ts`) and which
mana a card makes (`mana-production.ts`). The pipelines import the `.ts` files directly and Node strips the types, so they must
stay erasable TypeScript, with `.ts` on relative imports. `pipelines/lib/shared-runtime.test.mjs` runs them in plain `node`.
Pinned values in their tests are contracts with published data.

## Cards (`src/cards`)

- `tuple.ts` owns the published layout: a card is an array, and only this file knows which position holds which field. It
  matches `pipelines/card-db/build-card-db.mjs`. Its length guards keep older databases readable.
- `load-db.ts` starts `db.worker.ts`, which fetches, unpacks and indexes the card database off the main thread with
  `db-codec.js`. The payload may be stored as rows or as columns (`105`); the codec reads both. Without a worker the same codec
  runs on the main thread. `load-db.ts` is the one file here that may use `services/report-error`.
- `lookup.ts` (names, fuzzy matching), `parse-decklist.ts` and `search.ts` (ranked name search) work on the loaded cards.

`src/services/card-db-boot.ts` loads the required datasets and merges the card text into the same card objects before the page
says Ready (`119`). The Spellbook is optional: after its deadline or a failure, curated combos are used alone.
`services/card-data.ts` holds the results, and `services/boot-status.ts` the loading bar, whose watchdog reports a stall only
when nothing has progressed for a while.

## Data

`public/data/*.json` are generated snapshots, listed in [overview.md](overview.md#32-datasets). `src/data/load-dataset.ts` reads
`data/manifest.json` first, then fetches each file with `?v=<sha256>`, so a cached copy is used until its content changes.

- **At start:** card core, card text, Spellbook, tags, win rates, reference scores and tiers, staples and mana-base baselines.
- **When needed:** the Try a Deck lists, fingerprints and deck metadata with the first chart, the card knowledge with "Cards you
  could add", and the Impact candidates with their dialog.

The footer shows the card and win-rate dates and warns when card data is old. How the weekly data reaches the site:
[deploy.md](deploy.md#weekly-data-refreshes). How it is built: [`pipelines/README.md`](../pipelines/README.md).

## Engine (`src/engine`)

`analyzeDeck()` turns a matched decklist and an `EngineContext` (cards, Spellbook index, win rates) into one analysis, which
every panel reads. It is pure: the same deck and context always give the same result. Files, calibration and the owner's
decisions are in [`src/engine/CLAUDE.md`](../src/engine/CLAUDE.md).

## Cloud (`src/services/cloud`)

One typed repository per Firestore area, using the paths and field names in [overview.md](overview.md#33-data-model-firestore)
exactly. Only `firebase.ts` imports the SDK. `operations.ts` wraps calls with error reporting, `limits.ts` holds the size
limits and `shared.ts` applies them. Queries filter or sort on one field only, because the project has no composite indexes. The
security rules, their tests and the known gaps are in [`firebase/`](../firebase/CLAUDE.md).

Data podmates may read is copied where they can read it: a member's name, avatar and badges are kept on `users/{uid}` and in each
`pods/{podId}/members/{uid}`, and a linked deck is mirrored into the player's saved decks.

## Things many screens show

### Decks by their art

`src/ui/deck-art.ts` shows a deck by its commander: `deckFace()` inside a `.deck-tile`, `artReel()` inside an `.art-banner`,
`deckThumb()` in lists, `versusSplit()` for two sides and `emptyNote()` for a screen with nothing in it. `deckVars()` gives a
frame the deck's colours. Pictures load once they are on screen. `artCredits()` closes the dialog or panel (`143`, `145`).
`src/services/deck-art.ts` supplies colours and artists, `src/services/pod-crowd.ts` a pod's members and recent commanders.

### Player avatars

`playerAvatar(uid, name)` draws a `<pm-avatar>`, which redraws itself when a player's choice or its art arrives.
`loadPodMembers()` fills the register behind it; `src/services/avatars.ts` fetches card art and the members of pods no screen
has read. The dialog to choose one is `src/features/profile/avatar-picker.ts` (`142`).

### Badges

Each player's own app works out their badges: `src/services/badges.ts` reads the facts, `badge-rules.ts` decides and
`cloud/badges.ts` saves them, with a copy on each pod membership. Podmates read only that copy. Stewards write `awards` on the
same member document. A badge once earned is never taken away. `src/app/badges.ts` runs the checks in the background. A badge
used as an avatar is the picture `badge:<id>` (`147`; tiers and series `166`).

### Styles

`tokens.css` and `base.css` load before everything else, then each linked stylesheet, then the CSS inside `index.html`. A linked
rule that ties on specificity with one in `index.html` loses, so make it more specific. Fonts are in `public/fonts` (`164`).

## Errors

`src/services/report-error.ts` is the one place errors are logged. Only a fixed operation name, a safe category and a severity
reach the console: never raw messages, links, document paths or credentials. When the player asked for the action, they also
see a short message. An error that crosses several boundaries is reported once. Background failures never block the page.

## Security

- Everything renders through lit templates, which escape text. `scripts/rendering-lint.mjs` rejects every way of inserting
  computed HTML and wants a `Trusted:` comment on each `trustedHtml()` call.
- The page's content security policy allows only the origins the app needs. `scripts/content-security-policy.mjs` computes the
  hash of the inlined theme script at build time: never write a hash by hand. Browser tests fail on a violation.
- A pod invite link asks for consent before joining.

### Deck links and the Cloudflare Worker

Archidekt and Moxfield decks are read through `deck-link-sync-worker.js`. It accepts only the app's own origins and known deck
paths, and limits time and size. **The owner deploys it by pasting it into Cloudflare,** so after changing the file, ask them
to, or the two drift apart. Three traps:

- Moxfield's commander comes back only in `commander`; `fetchDeckByLink()` adds any that the list lacks (`121`).
- Archidekt cards whose first category is outside the deck, such as the Maybeboard, are skipped (`123`).
- Upstream requests use `redirect: "manual"` and refuse a 3xx. Cloudflare rejects `"error"`, although Node accepts it (`124`).

## Accessibility

`tests/e2e/accessibility.spec.ts` runs axe on the deck form, Try a Deck, a chart with its panels open, the info dialog and the
account screens. Serious and critical findings fail it. Signed-in pod screens are not covered.

**One accepted exception:** the teal "Warps" tag on a combo is just under the required contrast. The test waives that rule only
for elements marked `data-contrast-review="combo-warp"` with exactly those colours. Don't turn the rule off or widen the waiver;
remove it when the owner approves a new colour pair.

## Build

`vite.config.js`'s `page-html` plugin writes `index.html` with the theme script inlined, the policy hash computed, `src/main.ts`
replaced by its hashed file, and each stylesheet in its list written as a hashed, minified file. `vite-plugin-pwa` adds the
service worker. PriceScry, Mana Maelstrom and War of the Guilds are separate chunks, loaded when first opened. What is
published, offline use, updates and the size limits: [deploy.md](deploy.md#build-contents).

## Lint-enforced boundaries

`eslint.config.js` makes every rule an error:

- The imports in the table above, Firebase only in `services/cloud`, and lit-html only in `src/ui/html.ts`. Two gaps: a feature
  importing another as `../other/…`, and imports made in `src/engine/matchup/` and `src/engine/opening-hand/`, are not caught.
- No writes to `window`, `globalThis` or `self` in `src/`.
- `max-lines` 500, without blank lines and comments, for `src/` and `tests/`. `src/data` is exempt.
- The pipelines and the Worker are plain JavaScript under the recommended rules.

TypeScript is strict. `allowJs` stays on because `db-codec.js`, the pipelines and the Worker are JavaScript
([ADR 0007](adr/0007-typescript-strictness.md)).

## Tests

- **Unit** (Vitest): beside the code as `*.test.ts`. Repo-wide checks (docs, links, workflows, static shell) are in `tests/`.
- **Golden** (`tests/golden`): every Try a Deck sample through the engine, on pinned data. See
  [`src/engine/CLAUDE.md`](../src/engine/CLAUDE.md#golden-tests).
- **Firestore rules** (`firebase/`): on the emulator, as a separate CI job.
- **Browser** (`tests/e2e`, Playwright with Chromium): most specs run against the built site on port 4183. `*.modules.spec.ts` run
  against the Vite dev server on the next port and use `withModules()` (`tests/e2e/modules.ts`) to reach the page's own modules,
  for flows with no signed-out way in. Set `PM_E2E_PORT` when another session is testing on the same computer.
  - `offline.ts` answers Scryfall locally and fails any other outside request. Console and page errors always fail.
  - Tips are switched off in every test browser; `tutorials.spec.ts` turns them on.
  - Signed-in flows are tested with mocked repositories in unit tests, not with a live account.
  - `db-boot.perf.spec.ts` runs only with `PM_BOOT_BENCHMARK=1`. `PM_R1_SCREENSHOTS` names a folder for dialog screenshots.
- **Long tests must give way:** Vitest gives up on a worker that stays busy too long and fails the run with
  `Timeout calling "onTaskUpdate"`, even when every test passes. Use `await yieldToEventLoop()`
  (`pipelines/pricescry/yield-to-event-loop.mjs`) between simulations; a single `setImmediate` is not enough.

## What is not done yet

Some `src/app/` ports cast between feature types that differ in shape (Try a Deck and Gathering library rows, comparison and
Gathering decks). A shared typed model would remove the casts.
