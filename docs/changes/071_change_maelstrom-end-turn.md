# 071: Mana Maelstrom End turn button

Date: 2026-12-03

## Summary

After a player's Boon resolves or is countered, Mana Maelstrom now waits for them to play their turn. The player
taps **End {name}'s turn** when they're done, and only then does the next player's upkeep come up. The game turn
goes up when the last player still in ends their turn, not when their Boon settles (`070`).

## What users see

- Once the Boon resolves or is countered, the screen keeps the Boon card on view and switches:
  - the heading changes from "Ana's upkeep · 5 mana" to "Ana's turn · 5 mana";
  - a line reads "The Boon resolved. Play your turn, then end it here." (or "was countered");
  - a countered Boon is greyed out;
  - the Resolve, Countered and take-back buttons are replaced by **End Ana's turn**.
- The turn tracker keeps that player's pip glowing until they end their turn. The game turn goes up when the last
  player still in ends theirs.
- A player marked out of the game during their own turn has their turn ended for them.

## How it works

- `state.ts`:
  - each `Turn` has `ended`, which `summon()` sets to false;
  - a new `turn` phase lasts from the Boon settling until `endTurn()` sets `ended`;
  - `activeSeat()` and `currentRound()` treat that player as still up;
  - `toggleOut()` ends the turn of a player who leaves during it.
- Games saved before this change have no `ended`. Missing counts as ended, so an in-progress saved game carries on at
  the next upkeep.
- `view.ts` reuses the Boon screen for the `turn` phase, so the card doesn't replay its entrance. `turnEnd()` draws
  the End turn button (`#mmEndTurnBtn`), and the stack buttons moved into `stackActions()`.
- The player list and Storm log moved from `view.ts` to `game-log.ts` (unchanged) to keep `view.ts` under the size
  limit.
- `maelstrom.css` greys out a countered Boon (`.mm-stack-countered`).

## Testing

- `maelstrom.test.ts`:
  - no upkeep until End turn;
  - the game turn holds until the last player ends theirs;
  - leaving during your own turn ends it;
  - a saved game without `ended` comes back at the upkeep;
  - the screen test taps End turn.
- `npm run check`.
- Checked by eye in Chromium: the resolved and countered turn screens.

## Risks and rollback

- One more tap per player turn. A mis-tap on End turn can't be taken back; the next player simply starts their
  upkeep.
- Roll back with `git revert`.

## Follow-ups

None.

## Related

`065` (Mana Maelstrom), `070` (turn tracker).

Later changes: 078, 079
