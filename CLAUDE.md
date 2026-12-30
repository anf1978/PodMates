# PodMates

Commander (MTG) playgroup companion: deck analysis ("Deck Chart"), pod social features (MyPods) and the PriceScry price
tool. Static web app (Vite + TypeScript) on GitHub Pages; Firebase Auth/Firestore; data built by GitHub Actions.

**Start of a session:** read **Next** in [docs/backlog.md](docs/backlog.md) and mention it to the owner in a line or two before
other work. Raise a Parked item only when its condition is met.

| For…                                       | Read                                                                                  |
| ------------------------------------------ | ------------------------------------------------------------------------------------- |
| What players can do; the data and services | [docs/overview.md](docs/overview.md), terms in [docs/glossary.md](docs/glossary.md)   |
| How each part works                        | [docs/architecture.md](docs/architecture.md)                                          |
| How each feature works                     | [docs/architecture-features.md](docs/architecture-features.md)                        |
| CI, Auto-merge, deploys, offline, budgets  | [docs/deploy.md](docs/deploy.md)                                                      |
| What the owner does from a phone           | [docs/phone-workflow.md](docs/phone-workflow.md)                                      |
| What changed and why                       | [docs/changes/](docs/changes/README.md), decisions in [docs/adr/](docs/adr/README.md) |
| Old plans: never update or follow          | [docs/history/](docs/history/README.md)                                               |

## Commands

Node.js 22.18+. `npm ci` installs. CI runs all of these on every pushed branch, so local runs are optional.

- `npm run check`: types, lint, unit, golden and doc tests (about a minute). One at a time: `npm run typecheck`,
  `npm run lint`, `npm test`, `npx vitest run <file>`.
- `npm run dev`, `npm run build`, `npm run preview`: dev server, production `dist/`, serve the build.
- `npm run build && npm run budget`: size limits. Tell the owner when less than about 10 KB of the code budget is left.
- `npm run e2e`: Playwright; needs `npx playwright install chromium` once. Not in a cloud sandbox.
- `npm run test:rules`: Firestore rules on the emulator (Java 21+).
- `npm run golden`: engine snapshots of every sample deck. `npm run golden:update` **only** for an intended engine change
  (`/engine-change`); `npm run golden:fixture` re-pins the fixtures, only deliberately.
- `npx prettier --write <files>` on the files you changed; never `npm run format`, and never on `index.html`.
- `node scripts/ci-status.mjs <branch>`: where a pushed branch is, failing tests and the next step.

Claude commands: `/backlog`, `/check`, `/new-feature <name>`, `/engine-change`. There are no hooks; don't add any.

## Map

A folder marked • has its own `CLAUDE.md`: read it before working there.

- `index.html`: static markup and main CSS. Long: grep for an id and read that range.
- `src/main.ts`: the one entry; imports `src/app/` in order, then mounts the page-wide helpers.
- `src/app/`: composition root, one wiring module per feature; the only code that connects features.
- `src/features/` •: one folder per user-facing area. Deck tools: `deck-form`, `deck-chart`, `deck-crafter`, `scan-cards`,
  `try-a-deck`, `saved-decks`, `deck-log`, `deck-notes`, `card-viewer`, `export`. Social: `auth`, `profile`, `pods`,
  `gatherings`, `chronicles`, `comparison`, `matchups`, `impact`, `spoiler-bait`, `notifications`. At the table:
  `table-mode`, `maelstrom`, `guilds`. Prices: `pricescry` •, `trades`, `ledger`. Look and help: `themes`,
  `home-lands`, `tutorials`.
- `src/services/` •: shared state and behaviour below the features; `cloud/` is the only code that talks to Firebase.
- `src/engine/` •: pure scoring and analysis. `src/cards/`: card database, lookup, decklist parser, search.
- `src/ui/` •: shared primitives (templates, dialogs, avatars, badges, deck art). `src/styles/`: CSS tokens and base.
- `src/data/`: curated tables, game content and the dataset loader. `src/shared/`: code the app and the pipelines both run.
- `public/data/`: generated datasets. `pipelines/` •: the Node jobs that build them.
- `firebase/` •: Firestore rules and their tests. `deck-link-sync-worker.js`: the Cloudflare Worker, deployed by hand.
- `tests/`: `golden/`, `e2e/` and repo checks; unit tests sit beside the code. `scripts/`: build, lint, CI and deploy tools.

## Rules

1. **Push your session branch; GitHub tests, merges and deploys it. Every green push ships to the live site**, and nobody
   reviews it, so push only a finished change: code, change doc and living docs together.
   1. Start from the latest `main`: `git fetch origin && git rebase origin/main`. In a cloud session stay on the `ccr-<id>`
      branch it started on; elsewhere `git switch -c claude/<topic> origin/main`. Don't open a pull request.
   2. Read the feature's docs in `docs/changes/` before changing it.
   3. One logical change per commit, so a bad one is one `git revert` away.
   4. `git push -u origin HEAD`, then `node scripts/ci-status.mjs "$(git branch --show-current)"` every 3–5 minutes (it is
      rate-limited) until it prints **Done**. Report the commits now on `main`.
   - CI red: fix, commit, push again. Auto-merge conflict: `git pull --rebase origin main`, then
     `git push --force-with-lease` (your branch only). CI red on `main` after the merge: fix or revert at once.
   - Not finished, or the owner wants to look first: put `[wip]` in the latest commit's message. CI runs, nothing merges.
   - Another change in the same session: repeat from step 1.
   - Never push to `main` or force-push it. Changes to `.github/workflows/` become a pull request that a human merges.
2. **No behaviour change unless asked:** no visual, score or data changes as side effects. Golden stays byte-identical.
3. **Never edit generated files**, not even with shell commands: `public/data/**`, `**/generated/**`, `*.generated.*`, anything
   with a `// GENERATED` header. Change the pipeline that writes them.
4. **Never change Firestore paths or field names** (`users/{uid}/…`, `pods/{podId}/…`), or publish the rules. Real user data
   depends on them.
5. **Saved ids are permanent:** badges, avatar symbols, colours and frames, War of the Guilds tasks and Boons (their ids come
   from list positions). Add at the end of a list; never rename, reorder, reuse or delete.
6. **Render with `html` from `src/ui/html.ts`.** Never assign `innerHTML`; every `trustedHtml()` needs a `Trusted:` comment
   saying where its markup comes from.
7. **Layers:** features never import another feature or `src/app`; services never import features or `src/app`. Connect
   features in `src/app/` (ports) or with `src/services/events.ts`. No globals, no `window.*`, no inline scripts.
8. **Files stay under about 400 lines** (lint errors at 500; `src/data` is exempt). Split by responsibility.
9. **Styles:** variables from `src/styles/tokens.css`; fonts only through `--font-heading` and `--font-text`; no inline `style=`
   except truly dynamic values.
10. **Wording:** UK English, sentence case ("Load a deck"), never all capitals. Only names keep capitals: MyPods, PriceScry,
    Mana Maelstrom, War of the Guilds, Spoiler Bait, Command Spark, Rule Zero, Game Changer, Commander, Boon, Steward.
11. **Edit `index.html` in place**; never regenerate it.
12. **Never commit secrets.** (The Firebase web `apiKey` in `src/services/cloud/firebase.ts` is public by design.)

## Docs ship with every change

The docs are the record. Every change except typos, formatting and minor dependency bumps gets a change doc,
`docs/changes/NNN_<type>_<slug>.md` ([template and rules](docs/changes/README.md)). In the same push, also update:

| If the change…                                              | Also update                                                                                      |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| adds, removes or alters something players can see or do     | `docs/overview.md` §2; new words in `docs/glossary.md`; a new feature's first-use tip            |
| changes how a feature works, or adds one                    | its section in `docs/architecture-features.md`; a new folder also in the Map above               |
| changes how a shared part works                             | `docs/architecture.md`                                                                           |
| touches a folder marked • in the Map                        | that folder's `CLAUDE.md` if it is now wrong (and `pipelines/README.md`, `firebase/coverage.md`) |
| adds a Firestore path, dataset, data job or outside service | `docs/overview.md` §3                                                                            |
| changes commands, workflows, deploy or CI                   | Commands above, `docs/deploy.md`; `docs/phone-workflow.md` if the owner's steps change           |
| makes a lasting decision                                    | a new ADR, listed in `docs/adr/README.md`                                                        |
| alters what an earlier change doc describes                 | `Later changes: NNN` at the bottom of that doc                                                   |
| finishes a backlog item                                     | take it out of `docs/backlog.md`; name its id in the change doc and commit                       |

**Future work goes only in `docs/backlog.md`,** never in a change doc. When you find something worth doing later, offer it to the
owner for the backlog in the same session; add it only if they say yes.

**Living docs say how things are now:** correct the wrong sentence in place, with no dated note after it. Fix anything else
you find wrong in the same push. Leave out facts that keep changing (how many decks, cards or tests there are, current
sizes): write "every sample deck", not a count. Limits and deliberate settings are fine. Open proposals live in
`docs/proposals/`, finished ones in `docs/history/proposals/`.

## Gotchas

- **`src/app/` import order is behaviour** (it sets listener order). Don't make one wiring module import another that mounts
  something; `battle.ts`, `active-pod.ts`, `mode.ts` and `analysis.ts` are the shared pieces.
- **Card tuples are positional arrays.** Only `src/cards/tuple.ts` maps positions to fields: use its accessors, never `t[3]`,
  and never reorder or reuse a position.
- **Engine scores are calibrated.** Changing patterns, scoring, baselines or curated tables moves every deck.
- **Published contracts:** `src/shared/pricescry.ts` decides which file holds a card's prices, and
  `src/shared/mana-production.ts` each card's mana. Never update their pinned test values to make a change pass.
- **Feature CSS** is a `<link>` in `index.html` **and** an entry in `vite.config.js`'s stylesheet list, never an `import`.
- **lit appends:** clear an element that holds static markup before the first render into it. Keep each text run one
  interpolation.
- **Long synchronous tests fail the run** (`Timeout calling "onTaskUpdate"`): `await yieldToEventLoop()` between simulations.
- **Be polite to outside services** (Scryfall, Playgroup.gg, tcgcsv): keep the User-Agents and delays.
- **The PriceScry password is not security.** Put nothing sensitive behind it.
