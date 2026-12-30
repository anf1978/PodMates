# Repo tidy: plan

Status: **open**, agreed 2026-12-30. Work happens on the `docs_tidy` branch and lands as one reviewed pull request.
Update the checkboxes as stages finish. When the last one is done, move this file to `docs/history/proposals/`.

**Goal:** the owner keeps building PodMates by describing changes to Claude from a phone, with nobody reviewing. So what a
session loads must be short, true, and say where each fact lives and which doc to update.

## Ground rules

- `docs_tidy` is not matched by Auto-merge (`claude/**`, `ccr-*`), so nothing ships until a human merges the pull request.
  A push alone runs no CI; the pull request does.
- `main` moves while this is open: `git fetch origin && git rebase origin/main` at the start of each session. Change docs are
  numbered from the highest on `origin/main`: if another branch took ours, rename it and fix its links.
- No behaviour, score or data changes in stages 1–4. Golden stays byte-identical.
- Moving a warning is fine, losing one is not: before deleting a line from `CLAUDE.md`, check that the fact is in the doc
  that now owns it, or is no longer true.
- No facts that keep changing (counts, current sizes) in the living docs: limits and settings only.
- One commit per logical change. Stages 1 and 2 share change doc `169`; each later stage gets its own.

## Stages

### 1. Archive the refactor: done (`169`)

- [x] Refactor plan, session prompts, finished proposals and the old overview are in `docs/history/`, with an index.

### 2. Correct what was wrong: done (`169`)

- [x] `overview.md` rewritten; `architecture.md`, `deploy.md`, `phone-workflow.md`, `README.md` corrected.
- [x] `CLAUDE.md` says which doc each kind of change updates; `/check` and `/new-feature` follow it.
- [x] ADRs 0002–0008 accepted (0006 as deferred). ADR 0010's points 2–4 are still for the owner.

### 3. One job per doc: done (`170`)

| Doc                        | Its one job                                               |
| -------------------------- | --------------------------------------------------------- |
| `CLAUDE.md`                | Rules, commands, where things are, which doc to update    |
| `overview.md`              | What players can do; the data and services                |
| `architecture.md`          | How the shared parts work                                 |
| `architecture-features.md` | How each feature works: owns, files, events, traps        |
| `deploy.md`                | How CI, Auto-merge, deploys, offline use and budgets work |
| `phone-workflow.md`        | What the owner does, step by step                         |
| Folder `CLAUDE.md`s        | Rules and file list for that folder only                  |
| `pipelines/README.md`      | How each dataset is built and published                   |
| `docs/adr/README.md`       | The list of decisions                                     |
| `docs/changes/`            | History: what changed and why                             |

- [x] `CLAUDE.md` is half its length; the details are in the docs above.
- [x] New `CLAUDE.md` files for `src/features`, `src/services` and `src/ui`; `src/engine/CLAUDE.md` rewritten.
- [x] `architecture.md` covers the shared parts, `architecture-features.md` has a section per feature. No migration wording.
- [x] What was said twice between the living docs is in one place, with links.
- [x] Counts and "as of" figures that keep changing are out of the living docs, and `CLAUDE.md` says to leave them out.
- [x] The glossary's first lines say what it is for.
- [x] `tests/doc-links.test.ts` fails on a broken file or heading link in any Markdown file.

### 4. Todo and workflow

- [ ] Split `docs/todo.md` into **Next** (a session mentions these first) and **Parked** (with the condition that brings each
      one back). The Firestore rules item is parked. Update the "Start of a session" line in `CLAUDE.md` to match.
- [ ] Go through the Follow-ups of the change docs **with the human**: 81 docs list some, many since done or declined.
      Only the ones they choose go in the todo. Then add a rule: a follow-up worth doing is offered for the todo in the same
      session. Good candidates:
  - Deleting a pod leaves its battles, gatherings and activity in Firestore (`168`).
  - Major upgrades: Firebase 13, Vite 8, Vitest 5, Firebase tools 16 (`168`).
  - `ci-status.mjs` prints a stack trace when GitHub rate-limits it (`027`).
  - Auto-merge does not re-check change-doc numbers after rebasing (`027`).
  - The knowledge and Impact-candidate datasets cannot be refreshed (`020`).
- [ ] Leftover branches, for a human to delete in GitHub → Branches after a last look. Every commit is already on `main`:
      `wip/setup-needs` (content re-done in `099`), `claude/ccr-auto-merge`, `claude/todo-list`, and four merged
      `dependabot/npm_and_yarn/…` ones. Test output from the refactor, not yet inspected: `data-p2-2-cutover-bot-datasets`,
      `data-p5-1-pipelines-move`, `data-p5-2-workflows-tidy`. **Keep** `data`, `pricescry-data`, `wip/spellbook-refresh`
      and `wip/card-db-refresh`. Then drop item 1 from the todo.

### 5. Code, tests and workflow files

Look before planning: this stage has had only a first glance. Start with a read-only survey, then agree the list.

- [ ] `rebuild-winrate-database.yml` and `rebuild-card-database.yml` have no `timeout-minutes` (a win-rate run hung for
      six hours on 28 December, `168`).
- [ ] `npm test` on a Windows PC with Node 26: 67 failures because Node's own `localStorage` hides the test browser's
      (`NODE_OPTIONS=--no-experimental-webstorage` clears them), and `pipelines/spellbook/template-report.test.mjs` and
      `tests/firestore-indexes.test.ts` build a path with `.pathname` (use `fileURLToPath`).
- [ ] Twelve `pipelines/pricescry/*.mjs` scripts compare `import.meta.url` with `` `file://${process.argv[1]}` ``, which never
      matches on Windows, so they silently do nothing there. `scripts/ci-status.mjs` has the right form (`pathToFileURL`).
- [ ] Header comments that still describe the refactor: `src/features/comparison/index.ts`, `deck-crafter/index.ts`,
      `gatherings/view.ts`, `pods/integration.ts`, `pricescry/runtime.ts`, `saved-decks/ports.ts` (all under `src/features/`).
- [ ] Lint misses two layer rules the docs state (found in `170`; nothing breaks them today): a feature importing another as
      `../other/…`, and any import made in `src/engine/matchup/` or `src/engine/opening-hand/`. Then drop the notes about it in
      `architecture.md`, `src/features/CLAUDE.md` and `src/engine/CLAUDE.md`.
- [ ] Two leftovers found in `170`: a comment in `src/engine/axes/speed.ts` gives the wrong number of simulated hands, and
      `tests/e2e/offline.ts` still answers Google Fonts, which the app no longer uses.
- [ ] Dated fit results in engine comments (`spark.ts`, `brackets.ts`): keep how a number was chosen, drop the running log.
- [ ] The casts between feature types in `src/app/` (`architecture.md`, "What is not done yet").
- [ ] Survey: slow or overlapping tests, files near the 500-line limit, unused exports and CSS, and workflows nobody runs.

## Finishing

Rebase, run `npm run typecheck`, `npm run lint`, `npm test`, build and budget, then push `docs_tidy` and open one pull request that
summarises the stages. A change to `.github/workflows/` needs a human merge anyway. Merge it with a merge commit or a
rebase, not a squash, so each change stays revertible.
