# 135: Test it in Matchup Lab chooses the charted deck

Date: 2026-12-28

## Summary

Test it in Matchup Lab, on the Deck Card, opened the panel but left the player's first saved deck chosen. It now chooses the
deck that was charted.

## What users see

- The charted deck is already in the Your deck tile, ready for an opponent.
- If a saved deck has exactly the same cards and commander, that saved deck is chosen. Otherwise (a sample, an
  unsaved deck or an edited one) the tile shows the charted deck, marked From your Deck Chart. It can be picked again until
  the page is reloaded, and isn't saved.
- A result on show for a different deck is cleared; it stays under recent matchups.
- Matchup Lab still needs a signed-in player. Someone who signs in after pressing the button finds the deck chosen when
  they next open the panel.

## How it works

- `story/finale.ts` passes the deck's name and commanders; `src/app/deck-chart.ts` adds the charted cards and emits
  `matchups:test`; `src/app/matchups.ts` hands it to the panel's new `test()`.
- `findSameDeck()` in `services/matchup-decks.ts` compares matched cards, so differently written lists still match.
- No scoring, simulation or data changes.

## Testing

`matchups.test.ts` (saved, unsaved, cleared, saved later, no saved decks) and `matchup-decks.test.ts`.

## Risks and rollback

Display only. `git revert` the commit.

## Follow-ups

None.

## Related

`059` and `063` (Matchup Lab), `131` (Deck Card).
