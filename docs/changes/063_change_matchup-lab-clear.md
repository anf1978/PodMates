# 063: Matchup Lab can clear a deck or start over

Date: 2026-12-01

## Summary

Once a deck was chosen in Matchup Lab there was no way to empty its slot or reset the panel. Each deck tile
now has a **Clear** button beside Change, and a **Start over** button empties both tiles and removes the
results on show. A cleared choice stays cleared when the panel is closed and opened again.

## What users see

- **Clear** on each filled tile empties it ("Choose your deck" / "Choose an opponent"). Clearing your deck also
  drops its suggestions and its gauntlet.
- **Start over** (next to Run matchup and Gauntlet, shown once a deck is chosen or a result is on show) empties
  both tiles and removes the result and gauntlet. Recent matchups stay.
- Your first saved deck is still chosen for you the first time the panel loads, but not again after you clear
  it.

## How it works

- `src/features/matchups/view.ts`: `clear(side)` and `startOver()` actions; tiles get a Clear button
  (`.mu-clear`, labelled "Clear your deck" / "Clear the opponent"); the actions row gets `#muStartOverBtn`.
- `src/features/matchups/index.ts`: the two actions (ignored while a run is in progress).
- `src/features/matchups/state.ts`: `withDecks` preselects your first deck only on the first load.
- `matchups.css`: tile button row; Start over spans the width on phones.
- No data changes.

## Testing

`matchups.test.ts`: clearing each tile, the Gauntlet disabled without your deck, a cleared deck staying
cleared after reloading, and Start over removing the result and emptying both tiles. Screenshots by hand at
1100 px and 390 px. `npm run check`.

## Risks and rollback

Display only. `git revert` the commit.

## Follow-ups

None.

## Related

`059`, `060`, `061`.
