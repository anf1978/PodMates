# ADR 0005: Publish generated datasets on a data branch (D5)

**Status:** Accepted (2026-12-30)

## Context

Weekly bots currently splice datasets into source on `main`, causing conflicts
and accidental data reversions. PriceScry already publishes to a data branch.

## Decision

Publish generated app datasets to a force-updated `data` branch and
assemble them with the app at deploy time. Keep `pricescry-data` separate.

## Consequences

Bots stop editing source after the coordinated Phase 2 cutover, not before.
Deploys must record the exact data revision and manifest hashes for reproducibility;
a moving branch name alone is insufficient. Generated files are never hand-edited.
See [plan D5](../history/refactor-plan.md#9-decisions-for-review).
