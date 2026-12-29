# 070: Mana Maelstrom turn tracker

Date: 2026-12-03

## Summary

Mana Maelstrom now shows a game turn counter at the top of the game. The game turn goes up by one once every player
still in the game has had their turn. Beside it, a pip for each player shows who has gone this turn, who is up and
who is still to come.

## What users see

- After **Begin the Storm**, a tracker sits under the title:
  - a dial with the game turn number, ringed by the turning storm colours;
  - "Game turn N";
  - a pip per player, in turn order. Gold means they have had their turn, glowing cyan means they are up, and hollow
    means they are still to come.
- When the last player's Boon resolves (or is countered), the screen moves to the first player's upkeep and the
  turn goes up. The new number spins in, and a shockwave rings out from the dial.
- A player marked out of the game drops off the tracker. The turn then ends with the last player still in.
- When fewer than two players remain, the tracker shows "Final turn N", the last turn played, and the dial stops
  turning.
- Wording: the upkeep screen's small heading is now just "Upkeep", since the tracker shows the turn. The Boon screen
  reads "Ana's upkeep · 5 mana". The Storm log says "Turn 2 · …" instead of "R2 · …".
- With "reduce motion" on, nothing moves.

## How it works

- `state.ts` has two new pure functions:
  - `gameTurn()` builds on the existing `currentRound()`. When the game is over, it returns the last turn played.
  - `turnProgress()` marks each player still in as `done`, `now` or `waiting` for the current game turn.
- The saved game (`sessionStorage`) is unchanged. Each turn's existing `round` is the game turn.
- `turn-tracker.ts` (new) renders the tracker.
  - The number is wrapped in lit's `keyed` directive, so a new turn replays its entrance.
  - `keyed` is now exported from `src/ui/html.ts`.
- `turn-tracker.css` (new) styles it. It is a `<link>` in `index.html`, an entry in the `vite.config.js` stylesheet
  loop and an import in `index.ts`.
- `view.ts` places the tracker under the subtitle, and its headings drop the round number.

## Testing

- `maelstrom.test.ts`:
  - the turn goes up after every player has gone;
  - a countered Boon still counts as that player's turn;
  - a player who leaves drops off the tracker;
  - the tracker shows "Final turn" when the storm has passed;
  - there is no tracker during setup;
  - the screen test checks the label and pips after the first Boon.
- `npm run check`.
- Checked by eye in Chromium:
  - mid-turn;
  - the moment the turn goes up (shockwave);
  - the full game screen.

## Risks and rollback

- The app can't see when a player ends their turn. The tracker moves on when the last player's Boon settles and the
  screen waits for the next upkeep.
- Roll back with `git revert`.

## Follow-ups

None.

## Related

`065` (Mana Maelstrom), `068` (Boon tier frames).

Later changes: 071, 101, 130, 142
