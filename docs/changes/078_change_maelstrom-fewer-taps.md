# 078: Mana Maelstrom without the d20, and one tap between players

Date: 2026-12-04

## Summary

Two changes the host asked for to make Mana Maelstrom quicker at the table:

1. The Storm Surge d20 is gone. Players no longer roll a d20 at the start of their upkeep, and nothing raises the
   Boon's tier above what the table's Spark and mana read.
2. Moving to the next player is one step. When a player's Boon has settled, the screen already asks for the next
   player's mana; tapping **End Ana's turn · Summon Ben's Boon** ends the turn and puts Ben's Boon on the stack
   straight away, with no upkeep screen in between.

## What users see

- **Upkeep screen** (the first player only, or after "Wrong mana? Take the Boon back"): the mana stepper and
  Summon the Boon. The "Storm Surge: roll a d20" checkbox is gone.
- **Boon on the stack**: the "Storm Surge: a natural 20!" / "no natural 20" line is gone.
- **During a player's turn**: under "The Boon resolved. Play your turn, then pass to the next player." (or "was
  countered") there is a mana stepper labelled "Ben's mana at the start of their upkeep", starting at what Ben
  entered last time (0 the first time), and the button **End Ana's turn · Summon Ben's Boon**.
- After that tap Ben's Boon is on the stack. If the mana was wrong, "Wrong mana? Take the Boon back" returns to
  Ben's upkeep screen with the mana he entered.
- The Mana Maelstrom first-use tip describes the new flow.
- Per turn this saves two taps (End turn and Summon become one) plus the d20 roll and tick.

## How it works

- `state.ts`:
  - `summon(game, mana, rng)` loses its `natural20` argument, and `Turn` loses `surge`. Games saved in this tab
    before the change still load (the extra field is ignored; their tier was stored when drawn).
  - `nextSeat()` is the seat whose mana is entered next: the player at their upkeep, or, while a Boon is on the
    stack or a player takes their turn, the next player still in.
  - `passTurn(game, mana, rng)` is `endTurn()` then `summon()`, and only acts in the `turn` phase.
- `tiers.ts`: `surgeTier()` removed.
- `view.ts`: `manaStepper()` is shared by the upkeep screen and the turn screen (`.mm-pass`); the `surge` and
  `endTurn` actions became `passTurn`. `#mmEndTurnBtn` keeps its id.
- `maelstrom-screen.ts`: the stepper's default follows `nextSeat()` instead of `activeSeat()`.
- `maelstrom.css`: the Surge styles are removed; `.mm-pass` spaces the new block.
- Boon odds, tier bands and the catalogue are unchanged; no engine or Firestore change.

## Testing

- `maelstrom.test.ts`: `nextSeat()` through a cycle, `passTurn()` only after the Boon settles, take-back returning
  to the upkeep, skipping a player who left, and the screen test tapping one button from Ana's turn to Ben's Boon.
- `npx vitest run src/features/maelstrom src/features/tutorials`, `npm run typecheck`, lint; CI runs the rest.

## Risks and rollback

- The next player's mana is entered on the current player's screen, so the phone may change hands a moment later
  than before. The take-back covers a wrong count.
- Boons can no longer reach a higher tier by luck.
- Roll back with `git revert`.

## Follow-ups

None.

## Related

`065` (Mana Maelstrom), `067` (the Storm Surge d20 this removes), `071` (End turn, now merged with the next Summon).

Later changes: 079
