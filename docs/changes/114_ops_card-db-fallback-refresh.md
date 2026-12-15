# 114: A workflow to refresh the committed card database

Date: 2026-12-15

## Summary

The live site loads the card database that is rebuilt every week, but PodMates' tests are pinned to an older copy
committed in the repository, and nothing refreshed that copy. After Wizards changed the Game Changers list, the
tests still saw the old list. A new on-demand workflow copies the current weekly build into the committed copy on a
side branch, so a session can bring the tests up to date, the same way the Spellbook refresh works. The owner asked
for it on 2026-12-15.

## What users see

Nothing. The workflow only prepares a branch; a later change ships the refreshed copy (`115`).

## How it works

- `.github/workflows/card-db-fallback-refresh.yml` (manual, `contents: write`, no secrets, no outside service):
  fetches the `data` branch, runs the new pipeline step and force-pushes `public/data/cards.json` and
  `public/data/manifest.json` to `wip/card-db-refresh`. It does nothing when the copy is already current.
- `pipelines/card-db/take-published-db.mjs`: checks the published `cards.json` against the SHA-256 and size in the
  `data` branch manifest and that it decodes to a full database with Game Changers, then copies it byte for byte
  and replaces only the `cards.json` manifest entry (with the published one). On any mismatch it throws and writes
  nothing.
- Docs: `CLAUDE.md` Commands, `docs/deploy.md`, `docs/phone-workflow.md`, `pipelines/README.md`.

## Testing

`pipelines/card-db/take-published-db.test.mjs` (temporary folders only): a valid build is copied byte for byte
and only its manifest entry changes; a file that does not match its manifest, or a database that is not a full
one, writes nothing. A dry run on the real 2026-12-14 build into a scratch folder copied it identically (35,984
cards, 59 Game Changers). `npm run check`. The workflow is run once it is on `main` (GitHub starts manual workflows only
from the default branch) to produce `115`.

## Risks and rollback

The workflow writes only its own `wip/card-db-refresh` branch. Workflow changes cannot be pushed by the Actions
token, so Auto-merge opens a pull request for this commit and the owner merges it. Revert the commit to remove it.

## Follow-ups

None.

## Related

`105`, `106` (card database layout), the Spellbook refresh workflow (`097`, `112`), ADR 0005.
