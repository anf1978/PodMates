# 066: Mana Maelstrom: fast taps and clearer dice

Date: 2026-12-02

## Summary

Two fixes to Mana Maelstrom (`065`) after its first try at the table. On phones, tapping the mana − and + buttons
quickly zoomed the page instead of changing the count. A rolled die read like dice notation: "2d3" looked like "roll
two d3", when it meant "a d3 was rolled and came up 2". The chip now says **Roll d3: 2**.

## What users see

- The mana stepper and the dialog's other buttons react to every fast tap; double-tapping no longer zooms.
- Each rolled number in a Boon reads "Roll dN: result", for example "Create Roll d3: 2 1/1 white Soldier creature
  tokens". Screen readers hear "2, rolled on a d3".

## How it works

- `src/features/maelstrom/maelstrom.css`: `touch-action: manipulation` on the stepper and on buttons in the Maelstrom
  dialog (this disables double-tap zoom there; pinch zoom still works).
- `src/features/maelstrom/view.ts`: the die chip puts the die first (`Roll d3:`) and the result after it, with an
  `aria-label` and `title`.
- No data changes.

## Testing

`npm run check`. On a phone: open Maelstrom, tap + quickly several times (the count rises without zooming), then
summon a Boon with a die in it.

## Risks and rollback

CSS and markup only. Roll back with `git revert`.

## Follow-ups

None.

## Related

`065` (Mana Maelstrom).

Later changes: 067
