# 080: Mana Maelstrom shows Boons still in effect

Date: 2026-12-04

## Summary

Some Boons last past the turn they're dealt: "Creatures you control get +1/+1 until your next turn", "Exile the top
card of your library. You may play it until the end of your next turn." Once the next player's Boon is on screen,
nobody could see those any more. A **Still in effect** strip under the turn tracker now lists every such Boon until
it wears off.

## What users see

- Under the turn tracker, when at least one earlier Boon is still running: a box headed "STILL IN EFFECT" with one
  line per Boon: its name in bold, then "Ana · until their next turn" (or "through their next turn"), then its
  text with the dice shown as chips.
- A Boon is listed from the end of its own turn (while it's being played it's the big card on screen):
  - "until your next turn" / "before your next turn" / "during their next turn": until its player's next Boon is
    summoned;
  - "until the end of your next turn" / "until your next end step": until its player ends that next turn.
- A Boon chosen from Grand Bazaar's "Choose one" is marked "· if chosen". A player marked out of the game takes
  their Boons off the list. Old countered Boons aren't listed. The strip is hidden when the storm has passed.
- First-use tip: "Still in effect".
- 24 of the 150 Boons qualify; their text is unchanged.

## How it works

- New `src/features/maelstrom/lasting.ts` (pure): `lastingEnd(text)` reads the duration from the Boon's text;
  `lastingEffects(game)` walks earlier turns (and Bazaar/Eye extras) and keeps those whose player hasn't started
  (or, for "through", finished) their next turn.
- `state.ts` exports `inProgress()`.
- `game-log.ts` renders the strip (`lastingView()`, `#mmLasting`); `view.ts` places it under the tracker.
- `maelstrom.css`: `.mm-lasting`. `tips.ts`: `tip-maelstrom-lasting`.
- "During their next turn" (the Archmage's) is shown until the Boon's own player's next turn, which is close
  enough at the table; the text says exactly what it does.

## Testing

- `maelstrom.test.ts`: duration reading, a Boon listed until its player's next turn and another through it, a
  player leaving, a Bazaar choice, and the rendered strip.
- `npx vitest run src/features/maelstrom src/features/tutorials`, `npm run typecheck`, lint; CI runs the rest.

## Risks and rollback

- The duration comes from wording; a new Boon phrased differently would not be listed (the test asserts at least
  20 qualify).
- Roll back with `git revert`.

## Follow-ups

None.

## Related

`065` (Mana Maelstrom), `078`, `079` (turn flow).

Later changes: 081
