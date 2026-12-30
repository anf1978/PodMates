# 169: Docs tidy: refactor material archived, living docs corrected

Date: 2026-12-30

## Summary

The refactor finished in November, but its plan was still listed as the current one, and several docs described PodMates
as it was before it. The finished plans are now in one frozen folder and the living docs say how things are today. The
instructions every Claude session reads now say exactly which doc each kind of change must update, so work started from
a phone keeps them true.

## What users see

Nothing.

## How it works

- **Archive:** `docs/refactor-plan.md`, `docs/refactor-plan/` and the two finished proposals moved into `docs/history/`, with the
  original overview (its health check is what the plan answers) and an index, `docs/history/README.md`.
- **`docs/overview.md`** is rewritten as what the app does now: every current feature, the datasets, the Firestore paths and
  the data jobs that exist. Its pre-refactor development notes, health check and boot sequence are gone
  (`docs/architecture.md` covers how the app starts).
- **`docs/architecture.md`, `docs/deploy.md`, `docs/phone-workflow.md`, `README.md`:** removed the unmet first-load target
  (met in `119`), the one-off Pages switch, the rollback to branch publishing (which cannot work now that the site needs a
  build), first-run checks that have passed, and the list of dated budget notes, replaced by one table.
- **`CLAUDE.md`:** the docs table is by what a change does, and names `docs/overview.md`, which it never did before. It asks
  sessions to correct a sentence in place and to leave `docs/history/` alone. `/check` and `/new-feature` point at that
  table, and `/new-feature` no longer says to import CSS from TypeScript (`102`).
- **ADRs 0002–0008** are marked Accepted (agreed 2026-12-30), 0006 as deferred.
- Comments in `eslint.config.js`, `scripts/bundle-budget.mjs` and `src/data/maelstrom-boons.ts` point at the living docs. The
  budget script's last line names ADR 0011 instead of the plan. No app code or data changes.

## Testing

`npm run typecheck` and `npm run lint` pass. `npm test` on a Windows PC with Node 26 needs
`NODE_OPTIONS=--no-experimental-webstorage` (Node's own `localStorage` hides the test browser's), and then passes except
`template-report.test.mjs`, which builds a path that only works on Linux; neither comes from this change. Every relative link and heading link in the docs resolves (checked with a
one-off script). `npm run build && npm run budget` gave the figures in `docs/deploy.md`.

## Risks and rollback

Older change docs name the moved files by their old paths; `docs/history/README.md` says where they went. Undo with
`git revert`.

## Follow-ups

- The next stages (shorter `CLAUDE.md` and `docs/architecture.md`, the todo, then code, tests and workflow) are planned
  in `docs/proposals/repo-tidy.md`.
- Go through old change docs' follow-ups and split `docs/todo.md` into next and parked items.
- A test that fails on a broken link in the docs.
- Make `npm test` pass on Windows with a newer Node (see Testing).

## Related

`002`, `004`, `107`, `119`.

Later changes: 170
