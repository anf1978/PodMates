# 079: Mana Maelstrom without Resolve and Countered

Date: 2026-12-04

## Summary

The Resolve and Countered buttons are gone. Whether a Boon resolves or is countered is played out at the table, so
the app now just deals the Boon: once it's summoned the player is straight into their turn, with the next player's
mana stepper and **End Ana's turn · Summon Ben's Boon** under the card (`078`).

## What users see

- After **Summon the Boon** (or the End turn button), the screen reads "Ana's turn · 5 mana", shows the Boon card
  and the line "Put the Boon on the stack and play your turn, then pass to the next player."
- No Resolve or Countered buttons. Mythic Boons still say "This ability can't be countered."
- "Wrong mana? Take the Boon back" stays under the card for the whole turn.
- Eye of the Storm still asks for the d100 first; once it's drawn, the turn screen appears.
- Countered Boons are no longer greyed out (the app no longer knows). The Storm log drops the "(resolved)" suffix;
  games saved earlier still show "(countered)".
- The first-use tip says to play the Boon like a triggered ability instead of "Resolve it when everyone passes".
- One tap fewer per player turn.

## How it works

- `state.ts`: `summon()` deals the Boon as `resolved`, or `stack` while Eye of the Storm waits for its d100;
  `enterEyeRoll()` sets it to `resolved`. `settle()` is removed. `undo()` takes the Boon back at any point in the
  player's turn. The `countered` outcome stays in the type for saved games.
- `view.ts`: `stackActions()` is removed; the Eye input and the End turn block share the Boon screen, with the
  take-back link under both. The `settle` action is gone.
- `game-log.ts`: the outcome suffix shows only for the d100 wait and old countered entries.
- `maelstrom.css`: `.mm-actions` and `.mm-stack-countered` removed.

## Testing

- `maelstrom.test.ts`: the turn cycle without settling, Eye of the Storm holding the turn until its d100, the
  screen test checking there is no Resolve or Countered button and taking Ben's Boon back from his turn. The
  mythic counter test is removed with `settle()`.
- `npx vitest run src/features/maelstrom`, `npm run typecheck`, lint; CI runs the rest.

## Risks and rollback

- Taking a Boon back is now possible later in a turn, after the player may have used it. It's an honour-system
  correction, as at the table.
- Roll back with `git revert`.

## Follow-ups

None.

## Related

`065` (Mana Maelstrom), `071` (End turn), `078` (one tap between players).
