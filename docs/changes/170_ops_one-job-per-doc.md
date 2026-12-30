# 170: Every doc has one job, and CLAUDE.md is half as long

Date: 2026-12-30

## Summary

Every Claude session reads `CLAUDE.md` before it does anything, and it had grown to 250 lines of rules mixed with details. It is
now half that: the rules, the commands, where things are and which doc to update. The details moved to the doc that owns them,
the architecture doc now has a short section per feature, and a new test stops links in the docs from breaking.

## What users see

Nothing.

## How it works

- **`CLAUDE.md`:** same rules, shorter. The Map is one entry per folder and marks the folders with their own `CLAUDE.md`. Saved
  ids being permanent is now a rule of its own, and rule 4 also says not to publish the Firestore rules.
- **Folder files:** new `src/features/CLAUDE.md`, `src/services/CLAUDE.md` and `src/ui/CLAUDE.md` (which file to use for what, rules,
  traps). `src/engine/CLAUDE.md` is rewritten with a file table. They load only when a session works in that folder.
- **Architecture:** `docs/architecture.md` covers the shared parts; the new `docs/architecture-features.md` has a section per feature:
  what it owns, how it connects and what to watch for. The "moved so far" wording from the refactor is gone.
- **`docs/adr/README.md`** lists the decisions, which `CLAUDE.md` used to do.
- **Said once:** how each dataset is built and published is in `pipelines/README.md`; `docs/deploy.md` keeps what triggers a deploy.
- **No facts that keep changing** (the owner asked): counts of decks, cards and tests, and the table of current bundle sizes, are
  out of the living docs, and `CLAUDE.md` says to leave them out. `npm run budget` prints the sizes.
- **`tests/doc-links.test.ts`** checks every relative link and heading link in every Markdown file.

Corrected on the way, against the code:

- War of the Guilds saves its game on the device, not per browser tab.
- `src/engine/CLAUDE.md` described a `mana.test.ts` and a copied block of code that no longer exist, and missed the last refit (`127`).
- The list of what `src/main.ts` starts was incomplete.
- The docs said lint enforces every layer rule. It misses two cases, which `docs/architecture.md` now names.

Calibration results taken out of `src/engine/CLAUDE.md`, kept here because no other doc had them all. Later ones are in `127` and in
the comments of `spark.ts` and `brackets.ts`:

| After       | Precons in Core | Tuned decks in Tuned | "cEDH level" note: cEDH, tuned, precons |
| ----------- | --------------- | -------------------- | --------------------------------------- |
| `057`       | 136 of 168      | 35 of 36             | 19 of 20, 11 of 36, 0 of 168            |
| `076`/`077` | 145 of 172      | 35 of 36             | 18 of 20, 11 of 36, 0 of 172            |
| `115`       | not measured    | not measured         | 18 of 20, 12 of 30, not measured        |

Versatility medians after `098`: precons 6.1, tuned 7.2, cEDH 7.5, with no deck at 10.

No app code, score or data changes.

## Testing

- New `tests/doc-links.test.ts`, which also checks that it spots a missing file and a missing heading.
- `npm run typecheck` and `npm run lint` pass; golden is unchanged. The unit tests ran on a Windows PC with Node 26 and
  `NODE_OPTIONS=--no-experimental-webstorage`. All pass except `template-report.test.mjs` and `firestore-indexes.test.ts`, which build
  file paths in a way that only works on Linux; neither file is touched here, and both are listed under stage 5.
- No browser or Firestore rules tests were run: no app code changed. CI runs them when the pull request opens.

## Risks and rollback

A session could miss a detail that used to be in `CLAUDE.md`. Every file, function, storage key and event the new docs name was
checked against the code with a one-off script, and names that dropped out of the docs were read through for lost warnings.
Undo with `git revert`.

## Follow-ups

- Stages 4 and 5 of `docs/proposals/repo-tidy.md`: the todo, then code, tests and workflows. The two lint gaps and three small
  leftovers found here are listed under stage 5.

## Related

`002`, `127`, `169`.
