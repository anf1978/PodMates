# Architecture (as built)

How PodMates is put together today, layer by layer. The target is the [refactor plan](refactor-plan.md) §4;
this page describes what exists. Contributor rules
are in [CLAUDE.md](../CLAUDE.md); domain terms in the [glossary](glossary.md).

## Big picture

PodMates is a static Vite site. `index.html` is a static shell: markup, the main CSS and two script tags,
`<script type="module" src="./src/main.ts">` and the colour-theme pre-paint placeholder, which the build
replaces with `src/features/themes/prepaint.ts` bundled to a classic script (it must run before first paint,
so it cannot be a deferred module). `tests/static-shell.test.ts` keeps it that way: no inline scripts and no
inline event handlers. Nothing is published on `window`.

`src/main.ts` runs after the document is parsed and before `DOMContentLoaded`. It imports the
**composition root**, `src/app/`, one module per feature, in a fixed order:

1. `app/page.ts` starts the card-database boot (`services/card-data.ts`) and its stall watchdog
   (`services/boot-status.ts`), and mounts the deck form and the mode tabs: the work the inline page script
   used to do while the document parsed, so its listeners stay first.
2. `app/input-limits.ts` and `app/card-clicks.ts`, the page-wide focus and click delegates.
3. One wiring module per feature (Deck Chart, Try-a-Deck, export, card viewer, scan, Deck Crafter, Impact,
   Spoiler Bait, comparison, trades, PriceScry, profile, auth, Gatherings, Chronicles, saved decks, MyPods),
   then the Japanese hint. Each supplies its feature's ports from services and other features' exports.

Then `main.ts` installs the global error handlers and the sticky-Close net and mounts notifications.

```mermaid
flowchart TB
  H["index.html<br/>static markup + CSS"] -->|module tag| M["src/main.ts"]
  M --> A["app/ (composition root)"]
  A --> F["features/*"]
  A --> S["services/"]
  F --> UI["ui/"]
  F --> S
  F --> E["engine/ (pure)"]
  F --> C["cards/"]
  S --> CL["services/cloud/"]
  S --> E
  E --> C
  E --> D["data/ (curated tables)"]
```

### Build

`vite.config.js`'s `page-html` plugin emits `index.html` (the logo and favicon are `public/` files, `104`), the theme pre-paint
inlined and the CSP's script hashes computed. It builds one entry (`main`), substitutes `./src/main.ts` with the
hashed chunk, and emits the linked stylesheets as hashed, minified assets. JavaScript is minified with esbuild
(`102`). A missing `main` entry fails the build. See [deploy.md](deploy.md) for Pages deployment.

`vite-plugin-pwa` runs Workbox `generateSW` after the HTML is emitted. It reuses the manifest/icons and
precaches the shell and hashed chunks, excluding the DB worker. `src/services/pwa.ts` gates initial dataset
fetches on SW control (bounded to five seconds), then offers updates without forced reloads. Data runtime
caches survive code deployments: NetworkFirst for the manifest, StaleWhileRevalidate for full hash-query
dataset URLs, CacheFirst with expiry/size limits for Scryfall card art only. No cloud/Worker API is cached.
Offline DB boot uses the existing main-thread codec because its web worker is deliberately uncached.
Only previously requested lazy datasets are available offline. See [recovery and budget](deploy.md#emergency-kill-switch);
since `119` (ADR 0011) the first load (code, card core and small datasets) meets the plan's 1.5 MB target; the
card text and Spellbook follow before the first chart, within 3.5 MB in all.

### Accessibility

`tests/e2e/accessibility.spec.ts` runs axe on the deck form, Try-a-Deck home/archetype list, chart
(with result disclosures expanded), info dialog, sign-up and log-in. Full axe results are attached to the
Playwright report. Serious/critical findings fail e2e, with one design-deferred exception below.
No authenticated pod view is covered by the offline suite; this is not a full-app accessibility audit.

The shared modal derives its accessible name from the current heading unless an explicit label was supplied.
Replacing legacy dialog content updates that name and restores focus inside if the focused control was removed.
Existing Escape, Tab trap, close and focus-return behavior remains covered. Auth inputs now have explicit
accessible names and autocomplete hints; toasts use a polite live region.

**Design-deferred:** teal `comboTag(..., 'warp')` badges have hardcoded `#06201f` text on `#3d8f8a`
(4.45:1 at 10px bold, required 4.5:1). These colours are not theme tokens; changing them would be a visual
design decision outside this pass. The test only waives `color-contrast` nodes marked
`data-contrast-review="combo-warp"` with that exact colour pair and ratio; all other rules on those nodes
still fail. The unfiltered findings remain in the report. Remove the marker and waiver once design approves
an accessible colour pairing. Other themes and signed-in pod flows need a later audit.

### Error reporting

`src/services/report-error.ts` owns the consistent redacted console line and the single future remote-reporter
extension point. Only a fixed operation, safe error category and severity reach the sink, never raw messages,
stacks, deck links, document paths or credentials. User-triggered failures also show a generic plain-text toast.
Reporting preserves rejection objects and the existing result shapes; an error crossing several boundaries is
deduplicated. `src/main.ts` installs `error` and `unhandledrejection` listeners once without suppressing browser
defaults. Background/best-effort cloud failures remain non-blocking but no longer disappear silently.
Optional offline-cache registration failures remain warnings so online use is unaffected.

`src/services/scryfall.ts` handles JSON/network/HTTP failures for card art (`src/services/card-art.ts`)
and Spoiler Bait, both through direct imports. Expected no-match 404s remain normal results for named/search lookups;
other failures report before the existing fallback UI runs. Card-DB worker errors report on the main thread
and still reject into the boot error UI.

Everything renders through lit templates, which escape interpolated text; there is no HTML sanitizer any
more (the DOMPurify bundle and its `sanitizeHtml` boundary left with the last inline script).
`scripts/rendering-lint.mjs` rejects every nonliteral HTML sink (`innerHTML`, `outerHTML`,
`insertAdjacentHTML`, …), bans `document.write`/`writeln`, and requires a reviewed `Trusted:` rationale
for every `trustedHtml` call. SVG, styles, IDs and data attributes remain supported;
executable attributes and unsafe URL schemes are removed. Former inline click handlers use delegated events.

The CSP meta defaults to no resources, then allows only the app's required origins and resource types.
`scripts/content-security-policy.mjs` computes the hash of the one inline script (the theme pre-paint, inlined
at build/serve time) after production URL substitution and Vite's development transforms; do not hardcode or
hand-update hashes. Inline styles remain allowed for legacy layout; inline executable handlers and arbitrary
scripts do not. Browser fixtures fail on CSP violations.

Invite URLs now show a sharing warning and require explicit consent before joining a pod. The public
deck-sync source is currently `deck-link-sync-worker.js`, not `workers/deck-sync/`: it accepts only GET/OPTIONS,
known app/development origins, and bounded HTTPS deck paths. Fixed upstream endpoints disallow redirects,
time out after ten seconds and cap streamed responses at 2 MiB. The owner confirmed on 2026-11-13 that the
deployed Worker matches this file. Deploying that Worker remains separate from the Pages deployment (by hand,
in Cloudflare); after changing the file, paste it into the Cloudflare editor or the two drift apart.
For Moxfield decks the Worker returns the commander only in `commander`, not in `decklistText`;
`fetchDeckByLink` (`src/services/cloud/linked-decks.ts`) adds any commander missing from the list (`121`).
For Archidekt decks the Worker skips cards whose first category is not part of the deck, such as the Maybeboard
(`123`). Upstream requests use `redirect: "manual"` and refuse a 3xx: Cloudflare rejects `"error"`, which Node
accepts, so the repo file failed when it was first pasted on 2026-12-26 (`124`; the corrected file was
deployed and checked live the same day).

## Layers

| Folder                 | Owns                                                                                             | May import                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| `src/engine/`          | Pure deck analysis and scoring ([rules](../src/engine/CLAUDE.md))                                | own files, `cards`, `data` (not the loader), `shared`                        |
| `src/cards/`           | Card tuples, DB worker/codec, lookup, decklist parser                                            | own files, `shared`, `data/load-dataset` (until p5-3)                        |
| `src/data/`            | Curated tables and the dataset loader                                                            | not `engine` or `features`                                                   |
| `src/services/cloud/`  | Firebase Auth/Firestore, one repository per area                                                 | the Firebase SDK (only here)                                                 |
| `src/ui/`              | Shared primitives: `html`, modal, toast, status, tooltip, tabs, radar, mana symbols, card names  | own files, `shared`                                                          |
| `src/styles/`          | `tokens.css` (custom properties) and `base.css`                                                  | —                                                                            |
| `src/services/`        | Shared state and behaviour: card data, boot status, deck form, current chart, events, …          | `ui`, `engine`, `cards`, `data` — never `features` or `app`                  |
| `src/features/<name>/` | One user-facing area each                                                                        | `ui`, `engine`, `cards`, `services`, `data` — never another feature or `app` |
| `src/app/`             | Composition root: one wiring module per feature, plus cross-feature battle/mode/active-pod state | anything                                                                     |
| `src/main.ts`          | Page boot entry                                                                                  | `app/` (in order), error handlers, notifications                             |

`src/shared/` holds code run by both the app and the pipelines (PriceScry name key/shard hash/consensus,
`planTrade`, mana production). It imports nothing from other `src/` folders, no Node built-ins and no browser
globals (lint). The pipelines import its `.ts` files by their real name and Node runs them with built-in type
stripping (Node 22.18+; the workflows' `node-version: 22` resolves to a newer 22.x), so no build step or `tsx`
install is needed and the files must stay erasable TypeScript. `pipelines/lib/shared-runtime.test.mjs` runs the
pipelines in a plain `node` child process to catch syntax Node cannot strip.

### Pipelines (`pipelines/`)

Node `.mjs` builders are grouped into `card-db/`, `winrates/`, `spellbook/`, `pricescry/` and
`reference-corpus/` (the precon benchmarks: Closest Match fingerprints and the staples and mana-base
baselines, built from the engine over the sample decks, and the committed tuned and cEDH reference
decklists in `reference-decks.json` and `decks/`, fetched by `fetch-reference-decks.mjs`, from which
`impact-cards.mjs` fits the default impact cards) and `precons/` (the MTGJSON precon importer behind
`precon-import.yml`, with `snapshot-guard.mjs`, which fails if an import changes any existing golden snapshot).
Shared HTTP, gzip/file I/O, manifest, publication and assembly helpers live in `lib/`.
Their separate `tsconfig.json` enables JSDoc `checkJs` through `npm run typecheck`; Vitest
builder fixtures and the former PriceScry self-tests run in `npm run check`. Inputs,
outputs, schedules, named secrets and production-write cautions are in
[`pipelines/README.md`](../pipelines/README.md). Builders write data, never application source.
The knowledge, Impact-candidate and reference-score builders are still unrecovered and have not been fabricated.
All Scryfall bulk workflows use the shared composite action in
`.github/actions/scryfall-bulk/` and its streaming `pipelines/lib/scryfall-bulk.mjs`
helper. Current upstream revisions are cached without stale fallback; consumers
retain plain/gzip magic-byte handling. Weekly schedules stay separate from deployment:
Deploy Pages publishes only a commit on `main` whose CI passed, chosen by `scripts/resolve-deploy-commit.mjs`
(after CI, after each rebuild, Auto-merge or a manual rollback; see `docs/deploy.md`). `scripts/auto-merge.sh`
merges green session branches (`ccr-…`, `claude/…`), `scripts/ci-summary.mjs` writes each CI job's Summary page and
`scripts/ci-status.mjs` lets a session follow its branch without `gh`. One-off PriceScry workflow definitions are archived
by commit in the pipeline README; the manual Spellbook artifact builder remains.

### Engine (`src/engine`)

`analyzeDeck` and everything it calls are strictly typed modules; curated tables (`HARD_COMBOS`,
`CREATURE_LOOPS`, `SOFT_SYNERGIES`, `GAME_CHANGER_REASONS`, `DEFAULT_IMPACT_CARDS`) are in `src/data/*.ts`. Inputs come
through an explicit `EngineContext`. The page's context is `pageContext()` in `src/services/card-data.ts`,
memoised on the loaded card DB, Spellbook index and commander win-rates. `reference.ts` computes percentiles and tier
placement against the reference set (`REFERENCE_SCORES` / `REFERENCE_TIERS`; each row's Spark is computed
from its scores by `referenceSparks()`), and `benchmarks.ts` the closest-precon match, staples check and mana-base
benchmark; `src/services/reference-data.ts` holds their datasets. `opening-hand/` is the seeded Monte Carlo
opening-hand simulator (`simulateOpeningHands`: card model, standard keep rule, six goldfished turns,
summary rates; 056). `matchup/` builds on it: `buildMatchDeck` adds each card's role in a fight (creature
stats and evasion, removal, wipe, counter), what its text does to the race (`powers.ts`, 129) and its win combos, and `simulateMatchup` plays
two decks heads-up at 40 life for up to 15 rounds (059). `analyzeDeck` stores its result as `agg.openingHand`; Speed's early-spending term and
Consistency's mana-base reliability term read it (057), and the Speed and Consistency explainers show the
deck's own figures (`deck-chart/explainers/opening-hand.ts`). `matchup/win-speed.ts` plays a deck
against an idle opponent; `analyzeDeck` stores the result as `winSpeed`, which Speed scores (129). Versatility's win-path and combo-group inputs are
`axes/versatility-paths.ts`: each card counts toward one win path (from `agg.winPathCards`), an alternate win
is half a path, a plan's credit rises on a slope up to its card count, and combos sharing a
non-commander card are one group (076). `combo-payoffs.ts` adds a scored three-card line when an infinite
creature loop (Spellbook two-card loops, detected lines and the curated `CREATURE_LOOPS`, e.g. Kiki-Jiki + Felidar
Guardian) meets a "whenever a creature enters / dies" damage or drain payoff in the same deck (085). A Spellbook line that
swaps one card of a chosen line is kept as that slot's backup and credited in reliability (088), and `combo-fold.ts` folds
any line whose slots all pair with a stronger line's (curated or Spellbook, same result) into it: one plan, one line (092); so does a line keeping all but one of its pieces, the other card joining the swapped slot (095). `buildSpellbookIndex` leaves out Spellbook rows listed in `SPELLBOOK_INCOMPLETE` (named cards that are not the whole combo, 096). A Spellbook row with a fill-in piece ("any Persist creature") matches when `fillInCards()` finds distinct deck cards for every piece from the snapshot's resolved card lists; one unfilled piece is a "needs any X" near miss with examples (097). `combo-mana-sinks.ts`
adds a win line when an infinite-mana line meets a repeatable mana-only damage or drain ability in the deck (090),
an opponent-draw ability such as Kenrith's, or Walking Ballista-style counters (094). An infinite-mana line no sink turns into a win is marked `stranded` and counts for half (`markStrandedMana`, 098); Versatility keeps its one-path attack floor unless a combo wins by itself. `combo-setup-needs.ts` checks a Spellbook line's setup needs ("a way to gain life") against the deck's other cards with the rules in `src/data/setup-needs.ts`; a checked need nothing meets halves the line's reliability, an unknown one is only shown (099). ESLint keeps the engine pure: no page globals, no module-level `let`.

### Cards (`src/cards`)

`tuple.ts` owns the published tuple layout: a `CardTuple` type, a named accessor per position and
`cardFromTuple`, which `db-codec.js` uses instead of indexing a tuple. `lookup.ts` holds name normalisation,
`buildLookupIndexes`, `levenshtein`, `fuzzyFindCard`, `getCard` and `matchDecklist`; `parse-decklist.ts`
holds the decklist parser.

`load-db.ts` starts `db.worker.ts`: the worker fetches the manifest-versioned `cards-core.json` URL (or
`cards.json` when the manifest lists no split files, `119`) resolved on the main thread (unchanged gzip/base64 string), decodes it and builds name indexes with the shared, type-checked
`db-codec.js`. Its `cardTuples()` reads either payload layout: rows (`cards`, one tuple per card) or columns
(`v: 2`, `cols`, one array per tuple position, `105`); the builder and dataset validator use the same helpers. Plain card objects and index-entry arrays are cloned once; main-thread `Map` hydration
preserves card identity. Without Worker / worker-side decompression support the same codec runs
on the main thread; without a main-thread `DecompressionStream` the existing unsupported-browser error shows.
Real fetch/decode/index progress advances the bar and resets a 30-second stall deadline; there is no total-load
timeout. Worker errors and stalls terminate the worker and use the boot error UI.
`load-db.ts` alone may import `services/report-error` to report that failure boundary; the worker, codec
and engine-facing card modules keep their existing service-free import restrictions.

`src/services/card-db-boot.ts` owns required dataset loading, freshness, DB orchestration and the optional
Spellbook gzip/base64 decode/index with its 15-second deadline. With the split card files it fetches
`cards-text.json` beside the Spellbook (`loadCardText`) and merges the Oracle text into the same card objects
(`applyCardText` checks count and names) before Ready; that text is required data. `src/services/card-data.ts` calls it once
(`bootCardData`) and owns the results: the card DB and lookup indexes, Spellbook index, win-rates, Tagger tag
sets, the lazy deck library and card knowledge, the ranked card search and `pageContext()`. Features receive
them through ports from `src/app/`. `src/services/boot-status.ts` owns the loading bar (`#dbStatus`,
`#dbLoadFill`): progress, the 30-second stall watchdog and the ready/error states, rendered with lit. Required
failures reject through the redacted error sink into the unchanged boot error UI; optional snapshot failures keep the
curated-combo fallback and its status/diagnostic message. Worker/fallback identity, progress and stall
handling stay in `cards/load-db.ts`.

### Data (`src/data`, `public/data`)

`public/data/<CONSTANT>.json` holds `SPELLBOOK_SNAPSHOT_B64`, `KNOW_JSON`, `IMPACT_CANDS`,
`REFERENCE_SCORES`, `REFERENCE_TIERS`, `PRECON_FINGERPRINTS`, `STAPLES_BASELINE`, `MANABASE_BASELINE`
and `TRY_A_DECK_OPTIONS` (178 decklists). Spellbook keeps its exact gzip/base64 encoding inside a JSON
string; the other files contain their original runtime values. `scripts/extract-static-datasets.mjs` reproduces
these files from pre-extraction HTML.

`src/data/load-dataset.ts` revalidates `data/manifest.json` first, then fetches relative to Vite's `BASE_URL`
with `?v=<sha256>`, caching promises and reporting each fetch's start and finish to `onDatasetProgress`, which
the boot bar subscribes to. Each manifest entry has `version` (content hash prefix), ISO `generatedAt`, `sha256`, `bytes` and
`source`. The footer shows card/win-rate dates and quietly warns (text + console) when cards are over 14 days
old. Extraction scripts and refresh pipelines write metadata; deployment merges bot entries with static entries
without resetting sibling dates.

- **Eager** (`services/card-db-boot.ts`): reference scores/tiers, staples/manabase baselines, tags and win-rates,
  because every complete analysis uses them; cards and Spellbook (Spellbook keeps its optional fallback). Required
  boot failures use the boot error UI. The reference datasets go to `services/reference-data.ts`;
  `tags.json` / `winrates.json` fill the tag sets and win-rates in `services/card-data.ts` before DB-ready.
- **Lazy:** `loadDeckLibrary()` loads/filter-checks Try-a-Deck lists for the library, sample table and card-search
  rankings. First chart/pod-detail requests use `loadAnalysisDatasets()` (`services/reference-data.ts`) for
  fingerprints plus derived `TRY_A_DECK_METADATA` (validation lists kept only for announced decks). `loadKnowledge()` builds
  the knowledge map when "Cards you could add" opens; Impact loads its candidates when its modal opens. Loading UI stays
  visible while waiting; dismissed overlays cannot reappear; card searches discard superseded queries.

Weekly workflows publish validated `cards.json`, `tags.json` and `winrates.json` on the `data` branch;
deploy copies them into `dist/data/` and records exact revision/hashes in `build-manifest.json`.
Branch-dispatched rebuilds use `data-<source-branch>`. Publish/assemble helpers in `pipelines/lib/` validate
shapes/counts and SHA-256 manifests; publication is lease-protected and serialized. Legacy hash-only publications
use their stable Git publication time until refreshed, never deploy time. `scripts/extract-bot-datasets.mjs`
reproduces the fallback snapshots and pins win-rates for golden tests. `node scripts/generate-data-manifest.mjs`
reproduces derived metadata; byte-identical entries keep their dates. Never use it to hide a stale-data warning.

### Cloud (`src/services/cloud`)

One typed repository per Firestore area (decks, deck log, linked decks, users, profile, pods, members, gatherings,
table formations, chronicles (and `chronicle-clear.ts`, the two-Steward Clear Chronicles request), trades, impact, spoiler votes, activity) mirroring the existing paths and field names exactly. Only `firebase.ts` imports the SDK
(bundled from npm). Callers import the repositories directly; `operations.ts` wraps user-triggered and
background calls with the redacted error reporting. `limits.ts` holds `PM_LIMITS` (used by the input limits in
`src/app/input-limits.ts`, the friendly decklist check and the repositories). Tests mock `./firebase` with `testing/fake-firebase.ts`.
The unchanged rules file is `firebase/firestore.rules`. `firebase/firebase.json` is emulator-only;
the indexes file matches the console (no composite indexes; `tests/firestore-indexes.test.ts` keeps queries single-field). Sessions never deploy rules.
`npm run test:rules` (Java 21+) runs a separate CI job against `demo-podmates-rules`.
See [rule-branch coverage and known security gaps](../firebase/coverage.md); expected-failure
tests record unresolved policy/limit gaps rather than changing the deployed behavior.

### UI primitives (`src/ui`) and global styles (`src/styles`)

Modules import the primitives directly (`modal.ts`, `tabs.ts`, `toast.ts`, `status.ts`, `tooltip.ts`).
`confirm.ts` holds the Delete and action confirms,
`sticky-close.ts` the pinned-Close safety net that `main.ts` installs, `collapse-footer.ts`/`.css` the
"Collapse −" button `main.ts` adds to the bottom of any open `details.panel-collapsible` taller than the screen, and `decks-table.ts`/`.css` the
sortable saved-decks table shared by Build Table and My Profile. The page-wide tooltip wiring waits for
`DOMContentLoaded`. `html.ts` re-exports lit-html; its `trustedHtml()` is the only raw-markup path, and ESLint
forbids importing lit-html anywhere else. `tokens.css` and `base.css` are linked before the first
`<style>`, so the cascade is unchanged.

`mana-symbol.ts` owns `MANA_COLOR_STYLE` and the W/U/B/R/G/C pip artwork (`manaSymbolHtml` for legacy
string builders, `manaSymbol` for lit callers); `card-name.ts` owns the clickable card name. The lit variants
return raw markup on purpose: a list of names joined by `", "` must stay one text node, or Chrome's sub-pixel
text layout shifts by a hundredth of a pixel.

Overlays open through `modal.ts`, which owns Escape, the Tab trap, focus restore, body scroll lock and
stacking; looks come from the overlay's own classes. `back-close.ts` gives each open layer a history entry, so Back closes it (150). `src/ui/tad-modal.ts`'s `openTadOverlay(opts)` wraps it for every
`.tad-overlay`/`.tad-modal` dialog: a base layer (`#tadOverlay`) replaces the open one, `{ stacked: true, id }`
layers on top, and `onDismiss` keeps the backdrop/Escape behaviour. Close with `closeTryADeckModal()` or
`closeModal(el)`, not `el.remove()`. Set dialog width through `modalStyle`; assigning `style.cssText`
afterwards drops `outline:none`.

### Features (`src/features`)

A feature owns one user-facing area: `state.ts` (pure rules), `view.ts` / `panels/*.ts` (lit templates), a
CSS file with a feature-scoped class prefix and tests. Its wiring lives in `src/app/<name>.ts`, which supplies
the feature's ports; features never import each other or `src/app`.
Feature CSS is a `<link>` in `index.html` plus an entry in `vite.config.js`'s stylesheet loop, and is never
imported from TypeScript (an import builds a second, unlinked copy into `main.css`; `102`). Port legacy
string templates with each rendered text run as a **single interpolation**: `` html`${pct}%` `` makes two text
nodes, which Chrome lays out differently from the original one-string markup.

Moved so far: `deck-chart` (prefix `dc-`) — Structure & Legality, Mana Curve, Mana Base, Stress Test (126) and Card Type
Frequency & Curve, plus `deck-chart/interactions/` (prefix `ix-`): the Synergy panel's interaction reading
(trigger/rule packages, deck and theme plans, Super Friends, the stat-axis rule, conditional and idle cards),
its package markup and the "Cards you could add" sheet (repeaters/multipliers, plan helpers, thin spots,
best-of themes and New dimension). The reading is display only and receives the card DB, Scryfall Tagger tags
and `KNOW_JSON` knowledge explicitly through its ports (`src/app/deck-chart.ts`). `deck-chart/report.ts` (`report.css`, prefixes `kp-`,
`syn-`, `tr-`, `cc-`, `ex-`) renders Key Pieces & Combos (`key-pieces/`), Synergy and Commander Track Record
(`synergy/`), Commander Centrality (`centrality/`) and every "How was this built?" dialog (`explainers/`).
Package text from `ixDescribePackage` is still app-built string markup (card text escaped, names linked); the
Synergy panel inserts it with a commented `trustedHtml`. The explainers own the delegated
`[data-go-key-pieces]`, `[data-explain]` and `[data-gc-card]` clicks; the page-wide card/type delegate
(`src/app/card-clicks.ts`, registered first) skips them so the old precedence holds. `deck-chart/index.ts` binds Chart Deck; `run-analysis.ts` reads the form, analyses the list
and paints every panel, and `results/` (`results.css`, prefix `rs-`, scoped to each panel's id) renders Win
Condition, Closest Match, Table Vibe, the radar area, Bracket, the not-found box and the legality dialog.
`results/chart-vfx.css` (`072`) dresses the radar, Spark seal and score bars in a tier from the Spark percentile
(`tierOf()`: verdant, gilded, storm); `renderChart()` replays the entrance and count-ups (`src/ui/count-up.ts`) only
for a new chart, not a redraw. On phones `src/ui/radar-chart.ts` uses short axis names, leaves percentiles to the
score list and grows the shape into the freed room.
`story/` (`131`; `story.css`, `finale.css`, prefixes `tc-`, `pv-`, `rv-`, `fn-`) holds what ties the results together:
`title-card.ts` (card art, names, Spark, bracket and win condition in a four-corner grid, chapter jumps), `previews.ts` (the answer in each closed
panel's heading, in the `pv…` slots of `index.html`), `reveal.ts` (the 2-second charting moment, once per commander)
and `finale.ts` / `share-image.ts` (the deck card, drawn on a canvas on the device). `results-bar.ts`
runs the bar at the bottom of the results (chapters, Share, Save; `152`). The three chapters are static
markup in `index.html`. `src/ui/deck-colors.ts` sets `--deck-1..3` and `--deck-gradient` on the results. The
deck being charted lives in `src/services/current-chart.ts` for Impact, export, the type galleries and the
explainers; the commander portraits and Impact caption follow the typed `chart:commanders` / `chart:radar`
events. The shared read-only dialog is `src/ui/info-modal.ts`; `try-a-deck` (`tad-`) — all library browsing/navigation (a **Showcase Decks** card lists samples marked `showcase`, 093); `export` (`export-`) —
Commander/Deck text and clipboard dialog; `scan-cards` (`scan-`) — local Tesseract loading, bounded
preprocessing with name-colour filter passes (`enhance.ts`), longest-name-first matching, selection and rescan lifecycle; and `deck-crafter` (`db-`
inside `.deck-crafter`) — drafts, commander/partner selection, identity filtering, card search, quantities,
removal and save/chart handoff; and `card-viewer` (`cv-`) — View Deck, Card Type Frequency galleries,
single-card art and the commander portraits, over the in-memory Scryfall art cache in `src/services/card-art.ts`.

The shared overlay and its former injected styles live in `src/ui/tad-modal.ts` / `tad-modal.css`. Feature
`mount()` APIs take explicit callbacks; `src/app/` binds them to the deck form (`services/deck-form.ts`), the
lazy deck-library gate and card data (`services/card-data.ts`) and the current analysis.
`src/services/deck-editing.ts` connects scan and Deck Crafter through explicitly registered typed callbacks.
No feature imports another feature or talks directly to Firebase.

The deck form's own controls (Clear, which asks first when the form holds an unsaved deck, Deck Name
auto-naming, the Archidekt/Moxfield link import) are `src/features/deck-form`; its shared state (whether Deck Name
was typed by hand, the last imported link, the saved deck held, an untouched precon) is
`src/services/deck-form.ts`, which Try-a-Deck, profiles, Deck Crafter and Saved Decks use through their ports.
`steps.ts` sets `data-step` on `#deckPanel` (`start`, `ready`, `edit`), which decides the parts on screen; `link.ts`
turns a pasted deck link into its deck; the `form:edit` event opens a field (152). No player is asked for:
`playerName()` is the deck's own player, otherwise the signed-in account's name.
`draft.ts` keeps the form on this device across reloads until Clear or signing out (150).
`preview.ts` draws the strip above Chart Deck (art, colours, count to 100, small curve); it redraws on typing, on
`form:filled` (code changed the form) and on `chart:commanders`.

Scanner files persist across dialog sessions, results reset on open, and obsolete asynchronous runs cannot
write into a replacement dialog. OCR failures remain visible even when another photo succeeds (the legacy
loop overwrote failures with “Done”). The shared error sink reports library/export/scan failures; preprocessing
fallbacks are warnings and still pass the original or scaled image to OCR. All successful-flow copy, limits,
colour filtering, full double-faced names and deck-form loading remain unchanged.

Deck Crafter's pure state is
independent of the DOM; lit templates preserve the existing markup and scoped CSS preserves the inline
dimensions. The localStorage key `podmates-deck-builder-draft` and its `cards`, `commander`, `player` fields
are unchanged. Storage failures report redacted warnings but do not prevent editing.

`src/app/deck-crafter.ts` supplies the page's card DB, ranked search (`src/cards/search.ts`), Save
(`decks:save`), the mode switch and `runChart()`. Deck Crafter keeps its own typed picker
(scoped `.deck-crafter .pm-sr*` styles); PriceScry and trades use the shared `src/ui/card-search.ts`
picker with the same ranking, touch selection, debounce and input scroll anchoring. It makes no
Firebase calls itself. `tests/e2e/deck-crafter.spec.ts` covers partner selection, quantity edits, persisted
draft restoration, draft/current-deck choices, signed-out save handoff and chart handoff.
Also moved: `auth` (prefix `auth-`) — sign-up/log-in, provider and password-reset flows, the
account bar and save guard; `profile` (prefix `profile-`, `pp-`) — My Profile/onboarding, saved/linked deck
merging and mirror repair, display-name/profile-link edits, sign-in details, quick deck summaries, and
public player profiles, the pod profile (`pod/`, `139`: `stats.ts` and `battles.ts` are pure statistics over the
pod's decks and Chronicles, the rest draws them; it opens at once and fills in), and the deck preview
(`deck-preview.ts`, event `decks:preview`): a podmate's shared deck from a deck notice, with its stats and
"Chart this deck".

Auth, profile and pods communicate through the typed `src/services/events.ts` bus,
never through feature imports. Both mount from `src/app/`. Cloud operations
import repositories directly; failures retain their status/toast behavior and report through the
redacted sink. Browser-only last-sign-in hints remain optional and never reach that sink.

The profile runtime ports adapt the deck chart, comparison table, themes, backup and
PriceScry entry points.

Also moved: `themes` (prefix `pm-theme-`, `pm-size-`, `pm-display-`) — the 27 colour themes, the text-size
setting and the Display settings tray in My Profile. `palette.ts` holds the theme list and pure colour maths
(`buildTheme`, `auditThemes`; the unit test requires the audit to stay empty and snapshots every theme's values).
`apply.ts` writes the CSS variables, `data-pm-theme` / `data-pm-text`, `zoom`/`--pm-zoom` and the `theme-color`
meta, and saves to `localStorage` (`podmates-theme`, `pm-text-scale`); the root attributes are the single record of
what is applied. Because module scripts are deferred, `prepaint.ts` cannot be a module: `index.html` keeps
`<script id="theme-script" src="./src/features/themes/prepaint.ts">`, and `scripts/theme-prepaint.mjs` bundles that
file to a classic IIFE and inlines it (Vite `transformIndexHtml` in dev, `generateBundle` in the build) before the
CSP hashes are computed. The radar reads `data-pm-text`; `src/app/profile.ts` passes the themes `mount` to My
Profile as its Display settings port. The shared modal is imported from `src/ui/tad-modal.ts`. Pods uses
typed auth/public-profile navigation events; the save guard reaches Chronicles, profiles and Saved Decks
through their ports. The account screens keep their DOM/classes and token colours; the
signup, login and My Profile screenshots are byte-identical to the pre-extraction views.

Also moved: `pods` (prefix `pods-`) — MyPods landing/create/join, active-pod selection,
URL-invite consent, membership, steward settings and live Gathering invitations. `people.ts` lists
podmates and members, each opening a profile (`161`).
`state.ts` owns pure selection, invite and permission helpers; `index.ts` owns the mount lifecycle.
`detail.ts`, `members.ts` and `live-invites.ts` split settings, member actions and subscription cleanup.
Cloud calls import repositories directly; no Firestore paths, fields or stored roles changed.
`view.ts` uses escaped lit templates, and `pods.css` replaces the inventoried inline styles.

`src/app/pods.ts` supplies the shared modal and confirms, refreshes Chronicles on `pods:active`, re-renders on
`pods:refresh` and provides the active pod (`src/app/active-pod.ts`) to Chronicles, profiles and PriceScry.
Typed navigation events connect Gatherings and Spoiler Bait without feature-to-feature imports. Repeated renders dispose old subscriptions; unmount also invalidates pending
loads and removes the active overlay. Pending URL invitations require explicit consent after sign-in,
and declined invitations cannot be retried by later auth events.

Also moved: `gatherings` (prefix `g-`) — hosting and saved lineups, guests, invite delivery
confirmation, RSVP and landing cards, waiting/live seats, end warnings and sample tables.
`state.ts` owns pure seating, stale-invite and reply rules. `host.ts`, `waiting.ts` and `view.ts`
split the dialogs; `tray.ts` shares seat controls; `watch.ts` owns one listener with an
eight-second polling fallback. Closing or replacing a tray stops its listener/timer, and
obsolete loads cannot paint a newer tray. Live updates never overwrite an end confirmation.
No Firestore paths or fields changed, and missing legacy RSVP fields still mean accepted.

Pods emits typed `gatherings:host`, `gatherings:sample` and `gatherings:paint` events; gatherings
requests a pod refresh through `pods:refresh`. Neither imports the other feature.
`src/app/gatherings.ts` supplies the library/analysis gate, comparison results, battle context/controls
and the saved-deck picker. Battle logging, feedback and results polling are owned by Chronicles; the current
battle and its decks live in `src/app/battle.ts`, shared with Chronicles, comparison and the mode switch.
Repository-mocked interaction tests cover authenticated host/RSVP/chart/end flows;
`gatherings.modules.spec.ts` covers sample loading/cancellation and the six-deck handoff without
authentication.

`maelstrom` (prefix `mm-`, `065`) is Mana Maelstrom: Boons at each upkeep for the host of a charted Gathering
battle. `tiers.ts`, `draw.ts`, `dice.ts` and `state.ts` are pure (an injectable random source; the game is saved
on this device in `localStorage`, listed by `services/saved-games.ts` for the Resume bars of `app/resume-game.ts`, 150). `index.ts` renders only the launch button; `maelstrom-screen.ts`/`view.ts` and the Boon
catalogue (`src/data/maelstrom-boons.ts`) are a lazy chunk. `src/app/maelstrom.ts` supplies the battle and the
charted decks from `src/app/battle.ts`, whose `onBattleChange()` re-renders the button into the Comparison
shell's `#maelstromLaunchArea`. A Sample a Gathering table (`showPodResults(decks, { sample: true })`,
`isSampleBattle()`) offers it too, with the battle key `sample` (`100`). No Firestore, no engine changes. `boon-frames.css` draws a distinct frame and entrance per tier
(verdant, gilded, storm; `068`), still under `prefers-reduced-motion`.
`turn-tracker.ts` (`070`; the shared tracker in `src/ui` since `130`) shows the game turn (`gameTurn()`, up by one once every player still in has
ended their turn) and a pip per player (`turnProgress()`), each with its turn clock (`turnTime()`: turns' `startedAt`
to `endedAt`, `101`); `tickClocks()` writes the clock text every second without a re-render. A Boon is dealt straight into the `turn` phase (the
table plays the stack and any counter itself, `079`; only Eye of the Storm waits in `stack` for its d100) until the
player ends it. Ending a turn takes the next player's mana (`nextSeat()`) and summons their Boon in one
tap (`passTurn()`, `078`); only the first upkeep (or one after a take-back) has its own screen. `lasting.ts` (`080`) finds
Boons from earlier turns still in effect (`lastingEnd()` reads "until your next turn" / "end of your next turn" from
the text); `game-log.ts` holds that "Still in effect" strip, the player list and the Storm log, whose entries open the
old Boon card in a native `popover` that fills the screen (so a tap beside the card or Escape closes only the
card, not the dialog; `081`).

`guilds` (prefix `wg-`, `130`) is War of the Guilds, launched beside Mana Maelstrom for the same tables. Each deck pledges to a
guild (`traits.ts`: `guildsFor()`, `suggestGuild()`, and `deckTraits()`, which reads what a deck can do from its analysis
and card texts). `deal.ts` picks tasks (deck traits, players left, unseen first, Spark leaning), rivals and Boons;
`state.ts` holds the pure turn rules and `storage.ts` the saves: the game per tab (`pm-guilds:<key>`) and the tasks this
device has seen (`pm-guilds-seen` in `localStorage`). `seal.ts` holds the press-and-hold secrets, a wax-sealed scroll for a task and a gemmed casket for a Boon: a secret is never in the
page while it is closed. `view.ts`, `turn-view.ts` and `panels.ts` render, `emblems.ts` holds our own emblems and `art.ts` turns them into badges, crests and wax seals (its `artDefs()` must be on the page once), `icons.ts` the turn buttons' icons (the same for every guild), and
`scenes.ts`, `finale.css` and `finale-scenes.css` stage each guild's win. The content is `src/data/guilds/`: `guilds.ts` (each guild's words and ranks),
`tasks.ts` + `tasks-shared-later.ts` + `tasks-guilds-later.ts` (each fifth-rank row holds its own Rumour), `boons.ts` and `endings.ts`; `tasks.test.ts` keeps the guilds' difficulty equal
and `tests/golden/guild-tasks.test.ts` checks every sample deck has enough tasks. `src/app/guilds.ts` wires it. No Firestore.
Both games share `src/services/table-turns.ts` (turn order and clocks) and `src/ui/turn-tracker.ts`/`.css`.

`table-mode` (prefix `tm-`, `156`) runs a table on one phone: turn order, whose turn it is and the clocks, on the same
`table-turns.ts`. `state.ts` is pure and saves the game on this device (`pm-table:<key>`), with what Chronicles needs to log
the battle. `src/app/table-mode.ts` offers it in the Comparison shell's `#tableModeLaunchArea` and hands a finished game to
`finishBattle()` in Chronicles, whose `finish.ts` asks who won and how fun it was.

### Lands behind the page

`home-lands` (prefix `hl-`, `160`) is the Background lands section of My profile. `services/home-lands.ts` keeps the choice and
picks the colours, `<pm-lands>` in `src/ui/land-backdrop.ts` draws them, and `src/app/home-lands.ts` connects them to the
open deck, the tabs and the theme. `#pageLands` sits behind the page; Table mode has its own.

### Decks shown by their art

`src/ui/deck-art.ts` shows a deck by its commander: `deckFace()` inside a `.deck-tile`, `artReel()` inside an
`.art-banner`, `deckArt()` alone, and `deckVars()` for a frame in the deck's colours. Pictures load once they are on
screen. Put `artCredits()` at the end of any dialog or panel that shows them (Scryfall asks for the artist's name).
`src/services/deck-art.ts` supplies colours and artists, `src/services/pod-crowd.ts` a pod's members and recent
commanders. `deckThumb()` is the small framed square for lists, `versusSplit()` two sides facing off (pod profile,
Matchup lab) and `emptyNote()` a screen with nothing in it yet. See
[143](changes/143_change_deck-art-and-game-night-visuals.md) and
[145](changes/145_change_storybook-lab-and-finishing-pass.md).

### Player avatars

Any screen shows a player with `playerAvatar(uid, name)` (`src/ui/avatar.ts`), a `<pm-avatar>` element that draws
itself from the register in `src/ui/avatar-model.ts` and redraws when a choice or its card art arrives.
`loadPodMembers()` fills the register; `src/services/avatars.ts` supplies card art and a pod's members where no screen
has read them. The picker is `src/features/profile/avatar-picker.ts`. The choice is saved on `users/{uid}` and copied to
each `pods/{podId}/members/{uid}` (`updateMyAvatar()`, `createPod()`, `joinPodByInviteCode()`); see
[142](changes/142_feature_player-avatars.md).

### Badges

Each player's own app works out their badges: `src/services/badges.ts` reads the facts the missing ones need,
`badge-rules.ts` (pure) decides, and `src/services/cloud/badges.ts` saves them on `users/{uid}` with a copy in each
`pods/{podId}/members/{uid}`. Podmates read only that copy. Stewards write `awards` on the same member document.
`src/app/badges.ts` starts the background checks and shows the message; `src/ui/badge-shelf.ts` draws the shelf for My
profile, player profiles and MyPods. A badge used as an avatar goes through the avatar code as the picture
`badge:<id>`. `src/ui/badge-tiers.ts` gives each badge its tier (frame) and series. See
[147](changes/147_feature_badges.md) and [166](changes/166_feature_badge-tiers.md).

`chronicles` (prefix `chronicles-`) owns the shared pod journal, newest-first Gathering-title grouping,
historical entries, participant/leader edit visibility, notes, deletion, two-Steward clearing (`clear.ts`, 091) and optional
post-battle ratings/highlights. It uses cloud repositories directly and preserves document paths/fields.
Modal confirmation, account guards, comparison analysis and the current battle are runtime ports, not
cross-feature imports. Chronicle snapshots, Log/Repeat/New Battle and End Gathering result controls
use the Gathering repository directly. The result watcher ignores pending writes and previous-battle IDs,
disposes subscriptions/timers and rejects stale completions; the eight-second read fallback is unchanged.
Concurrent journal reads are scoped to the current account/pod so stale
responses cannot overwrite a newer selection; read failures retain the empty-list fallback and report to
the redacted error sink. Unit tests cover scope/permissions, notes and feedback writes and failures; the
offline browser suite covers guest journal access/sign-in handoff, and `chronicles.modules.spec.ts` Log Battle
confirmation and host-only post-battle controls. Repository-mocked tests also cover independent ratings/skip, guest-safe repeat,
new/end writes and realtime/fallback teardown.
The after-battle survey never opens mid-game: `surveys.ts` renders **Battles to rate** above the journal (battles
the player played in the last 30 days without a response or a device-local skip, `pm_survey_skipped_<uid>`;
`pendingSurveys()` in `state.ts`) and answers the `chronicles:surveys` event with the same list as a dialog for
the notice's pod (also opened after End Gathering, with `onlyIfPending`). The list renders in
`#chroniclesSurveysArea`, above the collapsed journal, and each render emits `chronicles:pending` so the bell can
keep a device-built `toRate` reminder for the active pod. `endGathering()` in `services/cloud/gatherings.ts` posts the survey notice in the background
(`surveyRecipients()`; stored as a `gathering` activity with `ref: "survey"`, at most 12 uids per record).

`impact` (prefix `impact-`) owns the default/proposed list, reasons, candidate queue, nominations,
search, reset and the separate Pod view below the radar. Its state helpers compute proposed Power/Spark
without mutating the standard analysis. Cloud calls import the Impact/pod/session repositories directly;
the `pm_impact_pod` preference and all Firestore paths/fields are unchanged. Candidate data stays lazy,
and dismissed loading dialogs cannot reappear. Repository loads are account-scoped and ignore superseded
pod requests. Expected nomination-permission failures keep the existing read-only fallback and report
through the redacted error sink.

Impact has no globals: it mounts its radar caption on the typed `chart:radar` event.
`src/app/impact.ts` supplies the current analysis (`services/current-chart.ts`), library gate and ranked search;
scroll anchoring comes from `ui/card-search`; no feature imports another feature. Tests cover Steward/Co-Steward edits, member nominations,
reason escaping, undo/reset, stale loads and score isolation; Chromium covers the chart entry point,
lazy loading, ideas, focus return and dismissal during loading.

`spoiler-bait` (prefix `sb-`) owns the shared ten-day swipe queue, rarity filters, optimistic
Bang/Bin votes, undo, Bangers/Binned lists and pod-board aggregation. `state.ts` is pure;
`data.ts` retains the three-page Scryfall search, thirty-minute cache and optional 75-card rarity
enrichment. Device key `pm-sb-rarities`, vote keys, Firestore paths and fields are unchanged.
Cloud access imports the existing session/spoiler-vote repositories directly.

The feature subscribes to typed `spoilers:open` and `pods:active` events. PriceScry's Bait tab mounts it
(`src/app/pricescry.ts`) with the recorded signals, day, pod and card-navigation callback explicitly.
Lit templates preserve the old DOM/classes and styles use tokens with the original colours.
Replacing/dismissing a host retires pending renders, animation timers and global pointer listeners.
Tests cover authenticated votes/undo/move/unsort, source selection, filters, board ordering,
account boundaries and teardown; offline Chromium covers the PriceScry sign-in gate.

`trades` owns purchase/edit, local price checks, sale entry/edit/preview/removal, trade deletion and
CSV export. Templates retain the existing dialog controls and PriceScry classes; form-only layout
is in `trades.css`. The pure state helpers retain yen rounding, the sold-quantity floor, Mercari
fees/shipping, cost basis and partial/closed-position accounting. Repository writes import
`services/cloud/trades` directly without changing `users/{uid}/trades` fields or paths.

`src/app/trades.ts` supplies PriceScry price/name lookup, Ledger refresh and the shared ranked
picker (`ui/card-search` over the page card DB). Ledger requests trade actions through typed `trades:*` events, never another feature's
imports or globals. `services/trade-ledger.ts` owns the shared accounting and current lot/mark
snapshot (and `toInt`/`TradeDraft`); `trades/state.ts` re-exports its existing API for the dialogs.
Price/name lookup comes from `services/price-data.ts`, and PriceScry opens purchases through the
`trades:purchase` event. Async lookup/save
completions cannot alter or dismiss a replacement dialog, and write errors report through the
redacted sink while preserving the original form/toast messages. Repository-mocked tests cover
purchase/edit, sale/edit/removal, mark removal, deletion, failure/retry and stale completions.
`trades.modules.spec.ts` covers dialog validation, preview and cancellation without authenticated writes;
the purchase, sale and price-check screenshots are byte-identical to their pre-extraction views.

Each battle is a story card (`story-view.ts`), six at a time, and `battle-picture.ts` draws one to share.

MyPods announces its pods (`pods:listed`) and the active one (`pods:active`); Chronicles shows the active pod's journal
and, with several pods, lets the player pick (`pods:choose`, 153).

`saved-decks/shelf.ts` (redrawn on `decks:changed`) shows the newest saved decks under the start buttons and behind the header's logo.

`deck-log` (prefix `dlog-`) is the Deck Log panel under Structure & Legality. On each `chart:done` it reads
`chartedDeck()` from `services/deck-form.ts` (the saved deck the form holds: set by Load a Deck, Save, pod
profiles and deck-notice previews; cleared by refilling, clearing or typing), counts the chart with
`recordDeckChart()` (the owner's `chartCount` or a podmate's `podViewCount`), then shows `loadDeckLog()`: first
save, counts, last chart, battles (Chronicles entries whose deck carries this `deckRef`, plus older ones matched
by player and commander as approximate), owner-only wins and losses, and the change log (`users/{uid}/decks/{id}/changes`,
newest 50, written by `saveDeck` when cards change, with Spark before/after from the page via
`configureDeckLog` in `src/app/deck-log.ts`). Change entries reuse the combo card and chip styles.

`matchups` (prefix `mu-`) is Matchup Lab, a collapsed panel on the MyPods tab (`#matchupsPanel`). Signed-in
only. Opening it loads the player's saved decks and, as opponents, podmates' shared decks and the Try-a-Deck
precons and curated decks (`src/app/matchups.ts` supplies them from `services/saved-decks.ts` and
`services/card-data.ts`, with each deck's colours, Spark and bracket, and closest-precon suggestions from
`archetypeMatch`). The panel is a "versus" card of two deck tiles, a deck picker dialog (`picker.ts`: search,
source and colour filters, suggestions), Run matchup and a six-opponent Gauntlet. Runs turn both decks into
`MatchDeck`s (`services/matchup-decks.ts`) and step the engine's `createMatchupRun` 40 games at a time between
paints for the progress bar; results show as a verdict, a split win bar and per-deck cards
(`results-view.ts`), with this visit's recent runs. Nothing is stored (059, 060).
Deck Chart's Test it in Matchup Lab sends the charted deck with `matchups:test`; the saved deck with the same cards
(`findSameDeck`), or the charted deck itself, becomes your deck (135).

`deck-notes` (prefix `dn-`) is the Deck Primer and card notes in View Deck. `src/app/card-viewer.ts` builds
`deckNotesExtras()` from `chartedDeck()` and the signed-in user and passes it to `showDeckViewer()` as its
`DeckViewExtras` slot (a header above the cards, a note button on each card, and View Deck's redraw). Notes are
`users/{uid}/decks/{id}/notes/current` (`services/cloud/deck-notes.ts`): the owner edits them in stacked dialogs,
podmates read them, and the owner can copy the decklist, primer, notes and Spark checks as one text. A new
note's chips start from PodMates' read (`cardRoles()` in the app wiring: engine tags via `rolesFromTraits()`, plus
combos found in the deck), saved alongside as `app` so the copied text shows where the crafter disagreed. Notes and the primer save
automatically (`autosave.ts`: after a pause, one write at a time, flushed on close). Spark checks
(`users/{uid}/decks/{id}/sparkChecks/{chronicleId}`) are asked in the Chronicles battle survey for the player's own
deck (`myBattleDeck()`) and tallied in the Deck Log.

`tutorials` (prefix `tut-`) owns first-use help: a welcome card on a device's first visit (Show me / Later /
No thanks), the first-chart tour and the **?** Help and tips button in the account bar (replay the tour, tips
on/off, show all tips again). `main.ts` mounts it after notifications. The tour never opens or closes dialogs:
each step highlights its target (`.tut-target`) and waits for `samples:chosen` (emitted by `app/try-a-deck.ts`),
`chart:done` or **Next**; steps whose panel isn't on the page are skipped, and the card hides while a
`#tadOverlay` dialog is open. Buttons are outlined themselves (a step can outline its row), result targets their
panel. `place.ts` scrolls the outlined control to the middle of the screen and again after the page's own
scrolling settles (the jump to new chart results), moves the card to the top (`.tut-top`) when the control is in
the lower half, and copies real button icons into the card (`icons` on steps and tips) for phone users. First-use tips (`tips.ts`) show once each: a tip triggers when its dialog
heading is on screen (`when`), its field gets focus (`focus`) or on an app event (`decks:saved`, emitted by
`saved-decks/save.ts`). A dialog's tip sits on top of it (`.tut-over`) and closes, as seen, when the dialog
closes. Tips cover the deck tools (paste, import, Deck Crafter, Scan, Export, View Deck, card view, Load a Deck,
sign-in, after saving) and the social features (My Profile, MyPods, a pod, hosting and running a Gathering, Pod
Comparison, Chronicles, Impact cards, Spoiler Bait, the bell, player and pod profiles, the deck preview); a test
checks that every class and id they key on still exists in the markup. Tips never show during the welcome or the
tour, and "No more tips" switches them all off. Device-only
state: local storage `pm_tips` (`{ seen, off }`) and session storage `pm_tips_later`.

`notifications` (prefix `pm-notif-`) owns the in-app bell, merged pod activity feeds, unread cutoff,
thirty-day filter, per-type preferences and pod muting. Existing `pm_notif_seen_<uid>` and
`pm_notif_prefs_<uid>` device keys, activity text/colours and Firestore paths/fields are unchanged.
First use starts the unread cutoff at the current time; opening marks seen without removing fresh-row
highlights. Lit templates escape names and subjects; styles replace the inventoried inline declarations.
Decks added to Try a Deck in the last 30 days (`addedAt` in the deck metadata, read by
`loadNewSampleDecks()` in `services/card-data.ts`) appear for signed-in accounts as `tryADeck` items built on the
device, with their own switch; tapping one emits `samples:preview`, which the profile feature's deck preview
answers with "Chart this deck". A "deck" activity with `ref: "updated"` is shown as its own kind, `deckUpdated` (`kindOf()` in `state.ts`), with
its own switch; `services/cloud/deck-update-notice.ts` decides when `saveDeck` posts one (card list changed;
linked-deck syncs at most daily per device via `pm_deck_update_notice_<uid>`; restores and repairs never).
A "gathering" activity with `ref: "survey"` (`SURVEY_NOTICE_REF`) is the `survey` kind: addressed to the players of
a Gathering that just ended; tapping it emits `chronicles:surveys`, which Chronicles answers with Battles to rate.
Auth changes clear old-account state immediately, and generation guards ignore obsolete pod loads/feed
callbacks. Membership writes emit `pods:membership` after success, so direct repository callers refresh
subscriptions too. Navigation uses `gatherings:open` and `pods:open`
events, not cross-feature imports. Storage and feed failures report through the redacted sink while remaining non-blocking.
Repository-mocked tests cover authenticated badges, seen state, settings, routing, account isolation and
teardown; offline Chromium covers the real dialog/settings/Escape lifecycle without cloud writes.

`ledger` owns the PriceScry Ledger tab: All/Real/Paper filters, realised and unrealised totals,
closed-trade expectancy/reason summaries, open/closed positions and sale/action buttons.
It reads `cloud/session` and `cloud/trades` directly, and prices open lots through `services/price-data.ts`.
PriceScry's Ledger tab mounts it through `src/app/pricescry.ts`.
An owned display-contents root prevents a delayed repository/price response from replacing another tab.
Generation/account checks also prevent publishing stale lots or marks into the shared snapshot.
Tests cover partial-sale accounting, missing prices, filter/export/edit wiring, escaping, signed-out
and repository-error states, account changes and tab replacement.

`comparison` mounts the battle-result shell and owns Rule Zero, alignment, mismatches and optional
nudges, seat rankings, axis tables, pace/interaction risks, mini radars and lazy deck-detail dialogs.
`services/deck-analysis.ts` holds the unchanged decklist-to-analysis pipeline shared with profiles
and saved-deck tables; it takes engine context, lookup indexes and commander detection explicitly.
`src/app/comparison.ts` mounts it and registers it as the battle results view (`src/app/battle.ts`), which
sorts the decks and refreshes the journal; it also supplies the lazy analysis datasets. Templates auto-escape text;
fixed tier colours are tokens and only dynamic seat colours remain inline styles. SVG templates
retain the original geometry, including the mini radar's containing-block height, without the
invalid legacy `height="auto"` attribute. Dismissed/replaced details ignore late dataset completions.
`vfx.ts` and `comparison-vfx.css` (`069`) add the storm effects: a Table Alignment frame per balance
(calm, gilded, storm), number count-ups (`src/ui/count-up.ts`, drawn from `data-shown`, never touching lit's text), the Archmage badge on
the top deck, dealt-in mini cards and traced radars; `reveal()` replays them per battle and reduced motion stops them.
`comparison.modules.spec.ts` exercises the real six-deck sample renderer, all panels, deck detail and mode
restoration; Ledger's real tab/sign-in/reopen flow runs without authenticated RPCs. Authenticated
Ledger behavior is repository-mocked in unit tests, not a live-account browser test.

`pricescry` owns the full-screen price tool: the soft password gate, Search and the card page (printing/
finish pickers, SVG chart and readout, current prices, trade planner, facts), Movers, Signals (spoiler
strip, prediction scoreboard, cheap-pick watch) and Radar. Only `index.ts`, `runtime.ts` and the CSS load with
the page; `access.ts`, `screen.ts` and the views are one `pricescry-screen` chunk, loaded on first open through
`import("./pricescry-screen")`. A code update re-downloads it with main, whose shared chunk it imports.
`services/price-data.ts` owns the published-data fetch/cache, change-point series, yen conversion, consensus
price and `currentYen`, shared with Trades and Ledger; the name key, shard hash, consensus rules and `planTrade`
come from `src/shared/`, the same code the pipelines run. Profile opens
the screen with `pricescry:open`, Trades returns to the Ledger tab with `pricescry:tab`, and `src/app/pricescry.ts`
supplies the Ledger/Spoiler Bait mounts, the shared card picker and card-DB badges through ports. Views
replace `#psBody` wholesale like the inline screen did (the Ledger and Spoiler Bait ports replace its children
too), and cached tabs re-render synchronously so the modal focus trap cannot run during "Loading…" and
reset the scroll. `pricescry.css` loads before the main stylesheet, so the tab/range buttons restate their
background/cursor for `:hover`/`:disabled`. A temporary harness compared the normalized DOM, computed styles and
boxes of 22 views (desktop and 390 px) against the inline build: only intended attribute changes and
transition-timing noise differ. Unit tests cover the helpers, planner, chart/signal logic and lazy
lifecycle; offline Chromium covers the gate, search → card → back and every data tab with fixture data.

## Lint-enforced boundaries

`eslint.config.js` makes every rule an error (no warn-only rules remain):

- Layer imports as in the table above: features never import each other or `src/app`; services never
  import features or `src/app`; Firebase only in `services/cloud` and the isolated `firebase/` rules-test
  tooling; lit-html only through `src/ui/html.ts`; `no-unsanitized` everywhere, with no sanitizer exception.
- **No globals:** in `src/`, assigning to `window`/`globalThis`/`self` or `Object.assign(window, …)` is an
  error everywhere (event-handler properties such as `self.onmessage` are fine). There are no exceptions.
- **`max-lines` 500** (blank lines and comments excluded) for `src/` and `tests/`; curated `src/data` tables are
  exempt. Aim for about 400.
- Pipelines (`pipelines/`) and the deck-sync Worker use the recommended rules
  as errors, allowing unused parameters, ignored catch bindings and `cond ? a++ : b++`.

`index.html` has no inline scripts to lint; `tests/static-shell.test.ts` fails if one (or an inline event
handler) comes back. TypeScript is strict; `allowJs` stays on (with `checkJs: false`) because `db-codec.js`,
the pipelines and the Worker are still JavaScript.

## Tests

- **Golden** (`tests/golden`): `harness.ts` imports `src/engine` directly and builds an `EngineContext` from pinned
  card, Spellbook and win-rate fixtures (9,377 cards, 6,989 Spellbook rows including one-card-away candidates and the cards that fill their fill-in pieces,
  covering the samples and the 50 tuned/cEDH reference decks, which the reference-set builder scores from them;
  the first 7,621 cards are the original pin; `fixtures/winrates.json`, never the weekly publication). It analyses all 178 Try-a-Deck samples and snapshots
  the full analysis plus all five axes; JSON keys are sorted recursively, array order and floats preserved.
  `harness.test.ts` re-runs every sample with deep-frozen inputs in reverse order and requires identical results.
  No app start-up, DOM or network runs. Regenerate fixtures only deliberately; weekly data refreshes must not move
  this baseline.
- **Unit** (Vitest): next to the code as `*.test.ts`.
- **e2e** (`tests/e2e`, Playwright, Chromium): the smoke test waits for the real DB-ready message, charts a
  Try-a-Deck sample, checks the radar and the moved Deck Chart panels, then analyses a pasted list. The bundled
  Firebase SDK runs signed out; `offline.ts` fulfils Scryfall and Google Fonts locally and
  fails any other external request. Console errors and page errors always fail. Other specs cover the modal system,
  lazy data and the DB worker. The opt-in `db-boot.perf.spec.ts` (`PM_BOOT_BENCHMARK=1`, `--workers=1`) reports
  mobile boot blocking time under Pixel 5 emulation, 6x CPU slowdown, 150 ms latency and 200,000 bytes/s.
  `r1-features.spec.ts` covers release/style/archetype navigation, clipboard export and mocked client-side OCR
  through the real file input, checkboxes, rescan and Deck Crafter handoff. Set `PM_R1_SCREENSHOTS` to an
  artifact directory to capture the six main dialog views without committing screenshot baselines.
  Flows with no signed-out UI entry (the sample Gathering, battle controls, trade dialogs, the loaded
  win-rates and tags) are `*.modules.spec.ts` files in a second Playwright project that runs on the Vite dev
  server: there `withModules()` (`tests/e2e/modules.ts`) imports the page's own source modules by path,
  which are the same instances the page uses, so tests need no globals.
  `playwright.config.ts` starts every test browser with tips switched off (`pm_tips` in `storageState`), so the
  welcome card never covers controls; `tutorials.spec.ts` opts back in to test the welcome card and tour.

## What is not done yet

R14 (p3-6) finished: every strangler shim and inline script is gone, `index.html` is static markup, nothing
is published on `window`, and lint has no shim exceptions. Phase 3's exit criteria hold: no hand-written source
file over ~500 lines, no globals, all Firestore access through `services/cloud`, and no `innerHTML` with
interpolated data (`grep -rn innerHTML src` finds only comments).

Still open, outside p3-6:

- Some `src/app/` ports cast between structurally different feature types (Try-a-Deck and Gathering library
  rows, comparison and Gathering decks) where the old untyped globals hid the difference; a shared typed model
  would remove the casts.
- Plan §10's boot-size target is unmet; see [deploy.md](deploy.md).
