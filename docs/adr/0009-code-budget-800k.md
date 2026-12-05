# ADR 0009: Interim code budget of 800,000 gzip bytes

**Status:** Accepted (2026-12-05, the owner asked for it)

## Context

`npm run budget` fails the build when the gzip size of all code (every JS/CSS chunk, lazy ones included, the DB
worker and the full HTML with its inline artwork) reaches the interim limit. After the Mana Maelstrom work
(`078`–`082`) the code was 749,559 of 750,000 bytes, so any further visible feature needed trimming first. The
owner was reminded of the headroom with each change (`073`) and chose to raise the limit.

## Decision

Raise the interim code limit from 750,000 to **800,000** gzip bytes. The code + boot-data limit stays at
3,500,000. The plan §10 target (<1,500,000 for the first load) is still unmet and unchanged
([deploy.md](../deploy.md#bundle-budget-and-the-plan-target-gap)).

## Consequences

About 50 KB of room for features before the next decision. The total limit still caps code and the weekly data
together. Raising the limit again, or trimming instead, stays the owner's decision; Claude reminds them when less
than about 10 KB is left.
