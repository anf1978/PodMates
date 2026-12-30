# Repo tidy: plan

Status: **finished** 2026-12-30 (`169` to `172`). The work is on the `docs_tidy` branch and lands as one reviewed pull request.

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
| `docs/backlog.md`          | Work that is not done yet                                 |

- [x] `CLAUDE.md` is half its length; the details are in the docs above.
- [x] New `CLAUDE.md` files for `src/features`, `src/services` and `src/ui`; `src/engine/CLAUDE.md` rewritten.
- [x] `architecture.md` covers the shared parts, `architecture-features.md` has a section per feature. No migration wording.
- [x] What was said twice between the living docs is in one place, with links.
- [x] Counts and "as of" figures that keep changing are out of the living docs, and `CLAUDE.md` says to leave them out.
- [x] The glossary's first lines say what it is for.
- [x] `tests/doc-links.test.ts` fails on a broken file or heading link in any Markdown file.

### 4. Backlog and workflow: done (`171`)

- [x] `docs/todo.md` is now [docs/backlog.md](../../backlog.md), the only place for future work: Next, Parked (with what brings each
      item back) and Dropped, with permanent ids. The Firestore rules item is parked.
- [x] The follow-ups of every change doc were checked against the code. What is left is in the backlog, sorted by Claude's
      suggestions; the owner still has to look at it.
- [x] New change docs have no Follow-ups section. Something worth doing later is offered for the backlog in the same session.
- [x] `/backlog` shows what is open and what to do next.
- [x] Leftover branches are deleted. Only `main`, `data`, `pricescry-data`, `wip/spellbook-refresh` and `wip/card-db-refresh` stay.

### 5. Code, tests and workflow files: done (`172`)

- [x] The two weekly data jobs have a time limit.
- [x] `npm test` passes on a Windows PC with Node 26, with no flag to set.
- [x] The PriceScry scripts run on Windows, and a test starts each one.
- [x] Comments that described the refactor, a wrong number of simulated hands and the dated fit results are corrected.
- [x] Lint checks the imports of every feature and engine folder, and a test tries the forbidden ones.
- [x] Survey: unused scripts, CSS rules and test code removed; the test file at the line limit split. No export is unused. The
      slow tests check different things, so all of them stay.
- [x] For the owner, in the backlog: the casts between feature types (BL-24), workflows nobody seems to run (BL-25) and two files
      near the line limit (BL-26).

## Finishing

Rebase, run `npm run typecheck`, `npm run lint`, `npm test`, build and budget, then push `docs_tidy` and open one pull request that
summarises the stages. A change to `.github/workflows/` needs a human merge anyway. Merge it with a merge commit or a
rebase, not a squash, so each change stays revertible.
