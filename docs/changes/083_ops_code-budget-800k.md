# 083: Code budget raised to 800,000 gzip bytes

Date: 2026-12-05

## Summary

The owner asked to raise the code budget. Mana Maelstrom had filled it (749,559 of 750,000 gzip bytes after
`082`). The interim limit `npm run budget` enforces is now 800,000. The code + boot-data limit (3,500,000) is
unchanged. Decision: [ADR 0009](../adr/0009-code-budget-800k.md).

## What users see

Nothing. CI and the deploy gate accept builds with up to about 50 KB more code.

## How it works

- `scripts/bundle-budget.mjs`: the code gate is `code >= 800_000`, and the error message says so.
- `docs/deploy.md`, `docs/architecture.md` and `CLAUDE.md` give the new limit and headroom. The reminder now
  applies when under about 10 KB is left.
- New ADR 0009, linked from the `CLAUDE.md` header.

## Testing

`npm run build && npm run budget` passes at 749,559 bytes. CI runs it on the branch and again in the deploy.

## Risks and rollback

A larger allowance makes slow growth easier to miss; the reminder threshold covers that. Roll back with
`git revert` (any code added since must then fit under 750,000).

## Follow-ups

None.

## Related

`073` (the headroom reminder), `082` (the change that filled the budget).
