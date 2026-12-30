# PodMates

Commander (MTG) playgroup companion: deck analysis ("Deck Chart"), pod social features (MyPods) and the PriceScry
price tool. Static web app (Vite + TypeScript) on GitHub Pages; Firebase Auth/Firestore; data built by GitHub
Actions. `index.html` is static markup and CSS; all behaviour is typed modules in `src/`, wired together in
`src/app/`. Nothing is published on `window`.
Full context: [docs/overview.md](docs/overview.md) · Architecture: [docs/architecture.md](docs/architecture.md) ·
Terms: [docs/glossary.md](docs/glossary.md) · History (frozen, never update or follow): [docs/history/](docs/history/README.md) ·
**Open items: [docs/todo.md](docs/todo.md)** · Deploy: [docs/deploy.md](docs/deploy.md) · **Phone workflow: [docs/phone-workflow.md](docs/phone-workflow.md)** ·
Change docs: [docs/changes/](docs/changes/README.md) · Decisions (all accepted, except D10's points 2–4, still proposed):
[D1](docs/adr/0001-development-workflow.md), [D2](docs/adr/0002-ui-approach.md),
[D3](docs/adr/0003-pricescry-location.md), [D4](docs/adr/0004-hosting.md),
[D5](docs/adr/0005-generated-data.md), [D6](docs/adr/0006-history-rewrite.md),
[D7](docs/adr/0007-typescript-strictness.md), [D8](docs/adr/0008-no-pr-previews.md),
[D9](docs/adr/0009-code-budget-800k.md), [D10](docs/adr/0010-bracket-rules-reading.md),
[D11](docs/adr/0011-first-load-card-split.md).

## Commands

Node.js 22.18+ (pipelines run `src/shared/*.ts` with built-in type stripping). `npm ci` installs; `npx playwright install chromium` once for e2e (`--with-deps` on Linux CI).

- `npm run dev` / `npm run build` / `npm run preview` — Vite dev server, production `dist/`, serve the build.
- `npm run check` — typecheck + lint + unit + golden tests (and the change-doc and feature-doc tests). CI runs it on
  every pushed branch, so running it locally is optional (useful when `node_modules` exists; it takes about a minute).
- `npm run test:rules` — Firestore emulator tests (Java 21+), separate from `check`; no rules deployment.
- `npm run build && npm run budget` — gzip code (<800,000), first load (code + card core + small datasets,
  <1,500,000, ADR 0011) and ready-to-chart (+ card text and Spellbook, <3,500,000) ratchet (also CI and
  post-assembly deploy). Current figures: `docs/deploy.md`, "Bundle budget".
- `npm run e2e` — Playwright (Chromium). Most specs run on an isolated build preview (port 4183); the
  `*.modules.spec.ts` specs run on a Vite dev server (port + 1) and reach the page's modules with
  `withModules()` (`tests/e2e/modules.ts`) for flows that have no signed-out UI. Set `PM_E2E_PORT` to a free
  port when another session is testing. Not part of `check`.
- `npm run typecheck`, `npm run lint`, `npm test` — one check at a time.
- `npm run golden` — engine snapshots for every sample deck (178 when pinned; the precon importer adds more). `npm run golden:update` **only** when an engine
  change is intended (use `/engine-change`; explain the diff in the change doc). `npm run golden:fixture` re-pins
  fixtures from local data; run it only deliberately.
- `npx prettier --write <files>` on the files you changed, when `node_modules` exists. Not `npm run format`
  (reformats unrelated files), and never on `index.html`.
- `node scripts/ci-status.mjs <branch>` — where your pushed branch (`ccr-…` or `claude/…`) is (CI → Auto-merge → CI on `main` →
  deploy), with failing tests and the next step. Public API, no login; wait 3–5 minutes between calls.

CI (`ci.yml`) runs `check` + build/budget + e2e + rules tests on every push to `main`, `ccr-*`, `claude/**` and `wip/**`
and on PRs, and writes a readable summary on the run's Summary page (`scripts/ci-summary.mjs`). **Auto-merge**
(`auto-merge.yml`, `scripts/auto-merge.sh`) rebases a green `ccr-`/`claude/` branch onto `main` (not `[wip]` commits), pushes it, runs CI on
`main` and starts **Deploy Pages**, which publishes only a commit on `main` whose CI passed
(`scripts/resolve-deploy-commit.mjs`). **Precon Import** (weekly, after the card rebuild) proposes new precons for
Try a Deck as a `wip/precon-import` pull request that a human merges. **Update Snapshots** (manual) rewrites golden and Playwright snapshots on a
branch without a terminal. **Spellbook Snapshot Build** (manual) rebuilds the Commander Spellbook data and pushes it to
`wip/spellbook-refresh` for a session to take in with re-pinned fixtures (`pipelines/README.md`). **Card Database
Fallback Refresh** (manual) copies the published card database into the committed `public/data/cards.json` on
`wip/card-db-refresh`, taken in the same way. Details: `docs/deploy.md`.

## Map

- `index.html` — markup, main CSS and two script tags: `src/main.ts` and the theme pre-paint placeholder (the
  build inlines `src/features/themes/prepaint.ts`, which must run before first paint).
  `tests/static-shell.test.ts` rejects inline scripts and inline event handlers.
- `src/main.ts` — the one module entry: imports `src/app/` in order, then installs the global error handlers and
  the sticky-Close net and mounts notifications and tutorials (welcome card, tour, first-use tips and the Help and tips button).
- `src/app/` — the **composition root**, and the only code that wires features to each other. `page.ts` boots
  the card data and its loading bar and mounts the deck form and mode tabs; one module per feature supplies that
  feature's ports. `battle.ts` (current battle + compared decks), `mode.ts` (Deck Chart / MyPods tabs),
  `active-pod.ts` and `analysis.ts` are the shared cross-feature pieces. Import order is behaviour (listener order).
- `src/engine/` — pure scoring/analysis (`combo-payoffs.ts` and `combo-mana-sinks.ts` turn an infinite creature loop or infinite mana plus a payoff in the deck into a win line; `combo-fold.ts` folds variants of one combo into one line; `combos.ts` fills Spellbook "fill-in" pieces such as "any Persist creature" with the deck's cards, 097; `combo-setup-needs.ts` checks "You have a way to gain life" needs, 099; `extra-turns.ts` decides whether extra turns can chain for the bracket, 116; `extra-turn-text.ts` says which cards give their controller an extra turn, 118; `partner-pair.ts` finds the second commander of a list that names one, 125; `commanders.ts` guesses the commander of a list that names none, 149; `answers.ts` reads what a card can answer for the Stress Test panel, 126; `venom.ts` finds the damage, sacrifice, theft, bounce, goad and graveyard-hate cards that Venom's other tags miss, 128). No DOM, network or globals. Read [src/engine/CLAUDE.md](src/engine/CLAUDE.md).
  `opening-hand/` simulates 1,000 seeded opening hands and first turns per deck (Speed and Consistency use it);
  `matchup/` plays two decks against each other for Matchup Lab, and one deck with and without its commander
  (`commander-reliance.ts`, Stress Test); `powers.ts` reads what a card's text does to the race and `win-speed.ts`
  measures the average winning turn that Speed scores (129).
- `src/shared/` — code run by **both** the app and the pipelines: PriceScry name key/shard hash/day numbers/
  consensus (`pricescry.ts`), the trade plan (`trade-plan.ts`) and mana production (`mana-production.ts`). Node
  runs these files directly (built-in type stripping, Node 22.18+), so only erasable TypeScript, `.ts` on
  relative imports, no DOM or Node APIs; lint keeps it a leaf. `pipelines/lib/shared-runtime.test.mjs` runs them
  under plain `node`.
- `src/cards/` — card tuples (`tuple.ts`), DB worker + codec, lookup, decklist parser, ranked name search (`search.ts`).
  The page loads `cards-core.json` first and merges `cards-text.json` (Oracle text) before Ready (`119`); the deploy
  and `vite.config.js` split them from `cards.json` with `pipelines/lib/split-card-db.mjs`.
- `src/data/` — curated tables (`combos.ts`, `game-changers.ts`, …) and the dataset loader (`load-dataset.ts`).
- `src/data/guilds/` — War of the Guilds content: guild words, tasks, Rumours, Boons, endings. Add to the end of a list; never
  reorder or delete (ids come from positions, and saves hold them).
- `src/services/` — shared state and behaviour below the features:
  - `card-data.ts` — the card DB, lookup indexes, Spellbook, win-rates, tags, lazy deck library and knowledge,
    `pageContext()` and the ranked card search; `card-db-boot.ts` loads them; `boot-status.ts` owns the loading bar.
  - `deck-form.ts` — Deck Name auto-naming state and the imported deck link; `current-chart.ts` — the deck on the
    Deck Chart (`runChart()` charts the form's deck).
  - `events.ts` — the typed event bus between features; `report-error.ts` — the redacted error sink
    (`reportError(error, { operation, userTriggered })`; preserve rejection/return contracts).
  - `cloud/` — the **only** place that talks to Firebase; one repository per Firestore area; `limits.ts` holds
    `PM_LIMITS`.
  - Also `deck-analysis`, `matchup-decks` (a decklist as a matchup deck), `reference-data`, `saved-decks`, `deck-rows`, `table-turns` (turn order and clocks for the in-game companions), `linked-duplicates`, `decklist-limits`, `deck-art` (colours and artists for deck tiles) `badges` and `badge-rules` (which badges a player has earned, 147) and `pod-crowd` (a pod's members and recent commanders, 143), `saved-games` (game companions still going on this device) and `wake-lock` (150), `home-lands` (the chosen background lands, 160),
    `deck-editing`, `card-art`, `avatars` (avatar art and podmates, 142), `scryfall`, `price-data`, `trade-ledger`, `commander-key`, `safe-url` and `pwa` (bounded SW
    registration; Workbox config is in `vite.config.js`; `scripts/sw-kill-switch.js` is the emergency replacement).
- `src/ui/` — shared primitives: `html.ts` (lit-html), modal, `tad-modal.ts` overlays, confirm, info dialog, toast,
  status, tooltip, tabs, radar, mana symbols, card search list, decks table, sticky Close, turn tracker, share-picture (canvas pictures to share or save), count-up (numbers that
  count up into view), deck colours (`deck-colors.ts`: a deck's accents from its colour identity, for lines and symbols, never text), back-close (Back closes the top dialog, 150), resume bar (games still going), collapse footer (a bottom "Collapse −" on open panels taller than the screen), player avatars (`<pm-avatar>`; `avatar.ts`, `avatar-model.ts`, `avatar-symbols.ts`, `avatar-canvas.ts`; saved ids are permanent, 142), badges (`badge-list.ts`, `badge-model.ts`, `badge-shelf.ts`; `badge-tiers.ts` holds tiers and series, 166; ids are permanent, 147), decks by their art (`deck-art.ts`: tiles, thumbs, banners, VS split, empty screens, lazy pictures, artist credits; `bracket-crest.ts`, 143), `land-backdrop.ts` (`<pm-lands>`, 160).
- `src/styles/` — `tokens.css` (CSS variables) and `base.css`.
- `src/features/<name>/` — one folder per user-facing area: `index.ts` (mount + ports), `state.ts`, `view.ts` /
  `panels/`, `<name>.css`, `*.test.ts`. Features: `deck-chart`, `deck-form`, `try-a-deck`, `export`, `scan-cards`,
  `deck-crafter`, `card-viewer`, `saved-decks`, `deck-log`, `deck-notes`, `auth`, `profile`, `pods`, `gatherings`, `chronicles`, `impact`, `matchups`,
  `spoiler-bait`, `trades`, `ledger`, `comparison`, `maelstrom` (Mana Maelstrom; game screen and Boon catalogue are a lazy
  chunk), `guilds` (War of the Guilds; game screen and content are a lazy chunk), `table-mode` (turn clocks on one phone, 156), `home-lands` (full-art lands behind the page, 160), `notifications`, `tutorials`, `themes`, `pricescry` (lazy chunk; read
  [src/features/pricescry/CLAUDE.md](src/features/pricescry/CLAUDE.md)). What each owns: `docs/architecture.md`.
  `chronicles/finish.ts` ends a battle (who won, how fun, 156); `chronicles/story-view.ts` draws a battle as a story card and `battle-picture.ts` as a picture to share; `saved-decks/shelf.ts` is the front page's newest decks (145).
  `profile/avatar-picker.ts` is the Your avatar dialog (142). `profile/pod/` is the pod profile: statistics from decks (`stats.ts`) and Chronicles (`battles.ts`), tabs, deck card, pod card (139) and its artwork (141).
  `deck-chart/story/` is the results' title card, closed-panel answers, charting moment, shareable deck card (131) and results bar (152); `deck-form/steps.ts` runs the form's steps, `deck-form/link.ts` its deck links (152).
- `public/data/` — committed dataset snapshots (generated); `public/` — icons and manifest.
- `pipelines/` — typed Node data builders and shared helpers run by Actions; see `pipelines/README.md`.
  `reference-corpus/` builds the precon benchmarks (fingerprints, staples and mana-base baselines) and the
  reference set's sample rows by hand; a test pins the committed files to its output; `reference-decks.json` +
  `decks/` are the committed tuned/cEDH reference lists (`fetch-reference-decks.mjs`); `impact-cards.mjs` fits the
  default impact cards from them; `precons/` is the weekly
  precon importer (MTGJSON → a reviewed Try-a-Deck pull request; `precon-import.yml`); `showcase-decks/` holds the
  Try a Deck Showcase lists (a tournament winner, a combo reference) and writes them into the library;
  its `recovered/` folder holds old chat-session scripts verbatim, never run.
- `.github/actions/scryfall-bulk/` — shared current-export download/cache; all Scryfall bulk workflows use it.
  Actions are SHA-pinned and Dependabot maintains Actions/npm updates.
- `firebase/` — unchanged Firestore rules, emulator-only config and rules tests; read `firebase/CLAUDE.md`.
  `console-settings.md` records the live project's sign-in providers, authorised domains and indexes.
- `tests/golden/` (engine snapshots) · `tests/e2e/` (Playwright) · `scripts/` (build, lint and manifest tools; `resolve-deploy-commit.mjs` is the deploy gate, `auto-merge.sh` merges green session branches, `ci-summary.mjs` writes the CI Summary page, `ci-status.mjs` follows a branch).

`tests/e2e/accessibility.spec.ts` enforces axe serious/critical findings on the deck form, Try-a-Deck,
expanded chart panels, info dialog and account screens. The one exact contrast deferral is documented in
`docs/architecture.md`; do not disable contrast globally or broaden it to new nodes/colours.

## Rules

1. **Push your session branch; GitHub tests, merges and deploys it** (ADR 0001,
   [docs/phone-workflow.md](docs/phone-workflow.md)). In a Claude cloud session that is the `ccr-<id>` branch the
   session started on: stay on it (don't create another or open a PR). Elsewhere use `claude/<topic>`. Never push to
   `main` yourself and never force-push it.

   **Every green push ships.** When CI passes on your branch's latest commit, Auto-merge rebases the branch onto
   `main`, pushes it, deletes the branch, runs CI on `main` and deploys to the live site. So push only a finished
   change: code, change doc and living docs together. To save unfinished work, put `[wip]` in the latest commit's
   message; CI still runs but nothing merges until you push a commit without it.
   1. Start from the latest `main`: `git fetch origin && git rebase origin/main` (or
      `git switch -c claude/<topic> origin/main` outside a cloud session).
   2. Read the feature's docs in `docs/changes/` before changing it.
   3. One logical change per commit with a clear message. Commits land on `main` as they are, so a bad one is one
      `git revert` away.
   4. Local checks are optional: CI runs everything on GitHub's runners. If `node_modules` exists, cheap checks
      (Prettier on changed files, `npm run typecheck`, `npm run lint`, `npx vitest run <file>`) save a 5-minute
      round trip. Don't install browsers or run e2e in the sandbox.
   5. **Docs updated** in the same push: the change doc and the living docs (table below).

   Then `git push -u origin HEAD` and follow it with `node scripts/ci-status.mjs "$(git branch --show-current)"` (or
   `gh run watch` if `gh` works), every 3–5 minutes, until it prints **Done** (exit 0). It also prints the failing
   tests and the next step:
   - CI red on the branch → fix, commit and push again. Nothing merged.
   - Auto-merge conflict → `git pull --rebase origin main`, then `git push --force-with-lease` (your branch only).
   - CI red on `main` after the merge (two merges clashed) → fix it at once (rebase on `origin/main`, commit,
     push), or revert. The live site stays on the last good build meanwhile.

   Report the commits now on `main`. For another change in the same session, `git fetch origin && git rebase
origin/main` first (it drops the commits already merged), then work and push as before; the push recreates the
   deleted branch. When the human wants to look before it ships, keep `[wip]` in the message (or push a
   `wip/<topic>` branch) and tell them; they merge in GitHub Mobile. Changes to `.github/workflows/` can't be pushed
   by the Actions token, so Auto-merge opens a PR for those and a human merges it.

2. **No behaviour change unless asked:** no visual, score or data-model changes as side effects. Golden must stay
   byte-identical; intentional engine changes go through `/engine-change`.
3. **Never edit generated files** — `public/data/**`, `**/generated/**`, `*.generated.*`, anything with a
   `// GENERATED` header — not even through shell commands. Change the pipeline instead. Weekly bots publish
   `cards.json`, `tags.json` and `winrates.json` on the `data` branch and never edit source.
4. **Never change Firestore paths or field names** (`users/{uid}/…`, `pods/{podId}/…`). Real user data depends on them.
5. **Render with the `html` template from `src/ui/html.ts`.** `no-unsanitized` is an error everywhere with no
   sanitizer escape: never assign `innerHTML` with anything but a literal. Every `trustedHtml()` call needs a
   nearby `Trusted:` comment explaining its provenance.
6. **No globals or `window.*`, and no inline scripts in `index.html`.** Import what you need; lint rejects any
   `window`/`globalThis` write in `src/`.
7. **Layers:** features never import other features or `src/app`; services never import features or `src/app`.
   Cross-feature wiring goes in `src/app/` (ports) or through `src/services/events.ts`. Only `src/services/cloud`
   imports Firebase; only `src/ui/html.ts` imports lit-html.
8. **Keep files under ~400 lines** (lint errors at 500; curated `src/data` tables exempt). Split by responsibility.
9. **Styles:** CSS variables from `src/styles/tokens.css`; fonts only through `--font-heading` and `--font-text` (files in `public/fonts`, 164); no inline `style=` except truly dynamic values.
   **Wording:** UK English. Headings, buttons and labels use sentence case ("Load a deck", "Mana curve"), never
   all capitals (`tests/static-shell.test.ts`). Only names keep capitals: MyPods, PriceScry, Mana Maelstrom, War of the
   Guilds, Spoiler Bait, Command Spark, Rule Zero, Game Changer, Commander, Boon, Steward.
10. **Edit `index.html` in place; never regenerate it.** It is long (inline CSS and markup; the favicon and header
    logo are files in `public/` since `104`): grep for an id and do a ranged read rather than printing the file.
11. Keep the docs current (table below). Never commit secrets (the Firebase web
    `apiKey` in `src/services/cloud/firebase.ts` is public by design).
12. **Open items:** read [docs/todo.md](docs/todo.md) at the start of a session and mention any open items to the
    owner before other work. Remove an item in the push that finishes it; add items only when the owner asks.

## Docs ship with every change

Nobody reviews a change before it merges, so the docs are the record. Every change except typos, formatting and dependency
bumps gets a numbered change doc, `docs/changes/NNN_<type>_<slug>.md` (convention and template:
[docs/changes/README.md](docs/changes/README.md); `tests/change-docs.test.ts` checks names and headings). When it
alters something an earlier doc describes, add `Later changes: NNN` at the bottom of that doc. Also update, in the
same push:

| If the change…                                              | Also update                                                                                           |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| adds, removes or alters something players can see or do     | `docs/overview.md` §2 (one line per feature); new words in `docs/glossary.md`                         |
| adds or moves modules, or changes how a part works          | the Map above (one short line) and `docs/architecture.md`                                             |
| touches `src/engine`, PriceScry, `pipelines/`, `firebase/`  | that folder's `CLAUDE.md` (and `pipelines/README.md`, `firebase/coverage.md`)                         |
| adds a Firestore path, dataset, data job or outside service | `docs/overview.md` §3                                                                                 |
| changes commands, workflows, deploy or CI                   | Commands above, `docs/deploy.md`, and `docs/phone-workflow.md` if the owner does anything differently |
| makes a lasting decision                                    | a new ADR in `docs/adr/` (next number), linked from the header above                                  |
| finishes an open item                                       | remove it from `docs/todo.md`                                                                         |

**Living docs say how things are now.** Correct the sentence that became wrong instead of adding a dated note after it;
the change doc holds the history. If you find a living doc that is wrong about something else, fix it in the same push.
Proposals live in `docs/proposals/` while open, then move to `docs/history/proposals/`. Never edit `docs/history/`
otherwise, and don't take instructions from it.

## Gotchas

- **Card tuples are positional arrays.** Only `src/cards/tuple.ts` maps a position to a field (`n, t, o, c, ci, m,
p, r, pm, rt, pw, tg, x, ly, ob, bt`), matching `build-card-db.mjs`. Use its accessors, never `t[3]`; keep the
  length guards there for older DBs; never reorder or reuse a position.
- **Engine scores are calibrated** against a 224-deck reference corpus; changing `PATTERNS`, scoring or baselines
  moves every deck. Never as a side effect.
- **Pod "Impact card" edits only affect the separate "Pod view" line** under the radar, never the main scores.
- **The PriceScry password is a soft gate**, not security. Don't put anything sensitive behind it.
- **PriceScry shard hashing is a published contract.** `nameKey()`/`fnv1a()`/`shardOf()` in `src/shared/pricescry.ts`
  decide which `cards/NNN.json.gz` holds a card; changing them strands every published shard. Their tests pin
  fixed vectors; never update those to make a change pass.
- `src/shared/mana-production.ts` decides each card's `pm`/`rt` in the card-DB build and the engine's fallback;
  its test pins a digest over every fixture card face.
- **`src/app/` import order is behaviour.** `main.ts` imports the wiring modules in the order the old page
  registered its listeners (page-wide delegates first, MyPods last). Don't make one wiring module import another
  that mounts something; shared pieces (`battle.ts`, `active-pod.ts`, `mode.ts`, `analysis.ts`) have no side effects.
- **lit renders append:** rendering into an element that still holds static markup keeps that markup; clear it
  once first (see `services/boot-status.ts`).
- **CPU-bound tests must yield.** Vitest's worker RPC times out after 60 s and replies are only read in the
  event loop's poll phase, so a long synchronous stretch fails the run with `Timeout calling "onTaskUpdate"`
  even when every test passes. Use `await yieldToEventLoop()` (`pipelines/pricescry/yield-to-event-loop.mjs`)
  between simulations; a single `setImmediate` does not reach the poll phase.
- **Be polite to external APIs:** Scryfall, Playgroup.gg and tcgcsv rate-limit and asked for identified traffic —
  keep the User-Agent headers and delays in `pipelines/` and the workflows.
- **lit text runs:** keep each rendered text run one interpolation (`` html`${pct}%` `` is two text nodes and shifts
  Chrome's layout by a hundredth of a pixel). Feature CSS is a `<link>` in `index.html` **and** an entry in
  `vite.config.js`'s stylesheet loop, never an `import` in TypeScript (that ships an unused duplicate, `102`).
- Close overlays with `closeTryADeckModal()` / `closeModal(el)`, not `el.remove()`; set width via
  `modalStyle`, not `style.cssText`.
- **The code budget** is 800,000 gzip bytes (ADR 0009; use so far in `docs/deploy.md`). When a change
  leaves less than about 10 KB, tell the human how much headroom is left and that further work will need trimming
  (for example shared CSS, or lighter effects) or an agreed higher limit. The human asked to be reminded.
- **New user-facing features get a first-use tip** in `src/features/tutorials/tips.ts` (short, plain text). Tips key
  on markup (a dialog heading class or an id), and a test fails if that class or id disappears, so renaming a
  heading means updating its tip.

## Claude workspace

`.claude/commands/` supplies `/check`, `/new-feature <name>` and `/engine-change` (both write the change doc).
There are no hooks (removed on purpose; don't add any). Cloud sessions may have no `node_modules` (the optional
environment setup script runs `npm ci`; see `docs/phone-workflow.md`); CI tests every pushed branch either way. `.claude/settings.json` also denies the
generated-path patterns to Claude's Edit/Write tools. CI is the real gate.
