# 075: The Gauntlet brings six new opponents each time

Date: 2026-12-03

## Summary

Pressing the Gauntlet again in Matchup Lab replayed the same six opponents, because they were always picked
in the same order. Each press now takes the next six opponents your deck has not faced yet, still best
matches first, until every opponent has been used; then a new cycle begins that leaves out the six just
played.

## What users see

- After the first Gauntlet the button reads **Gauntlet: next 6**, and the results are headed "Gauntlet 2: …",
  "Gauntlet 3: …".
- Order of opponents across presses: the closest-plan suggestions, then podmates' shared decks (all of them,
  not just three), then precons sharing the most colours with your deck, then curated decks.
- Choosing another deck, or Start over, begins a fresh cycle. With fewer opponents than a cycle needs, the
  Gauntlet repeats rather than doing nothing.

## How it works

- `src/features/matchups/state.ts`: `gauntletOrder()` lists every possible opponent in that order (replacing
  `gauntletOpponents`); `nextGauntlet()` takes the next six unseen ones and returns an updated
  `GauntletHistory` (deck id, round, opponents faced this cycle, last round). New state field `gauntletHistory`.
- `index.ts` uses `nextGauntlet` and clears the history on Start over; `view.ts` and `results-view.ts` show
  "next 6" and the round.
- No data changes; nothing is stored.

## Testing

`matchups.test.ts`: the opponent order; three presses over 15 opponents give 6 + 6 new, then the last 3 new
plus 3 from earlier rounds but none of the six just played; a fourth press never repeats the previous round;
another deck starts its own cycle; the panel's button and round heading, and a second press with only two
opponents still running. `npm run check`.

## Risks and rollback

Display only. `git revert` the commit.

## Follow-ups

None.

## Related

`060` (the Gauntlet), `063`.
