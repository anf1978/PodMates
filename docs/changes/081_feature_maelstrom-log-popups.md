# 081: Storm log entries open the old Boon

Date: 2026-12-04

## Summary

Players can look back at every Boon dealt in the game. Each Storm log entry is now a button that opens that Boon's
full card in a pop-up, and entries whose Boon is still in effect (`080`) are marked "· still in effect".

## What users see

- Open **Storm log** at the bottom of Mana Maelstrom: each line ("Turn 2 · Ben · Generous · Mana Leak Mirage") is a
  tappable row, newest first. A Boon still in effect ends with "· still in effect".
- Tapping a row opens the Boon card (frame, dice, the Archmage line, any Bazaar or Eye extras) centred over a dimmed
  screen, with a **Close** button. Tapping beside the card or pressing Escape also closes it; the game stays open
  underneath.
- First-use tip on the log rows: "Tap any entry to read that Boon again."

## How it works

- `game-log.ts`: `logView(game, card)` takes the card renderer from `view.ts` (`boonCard()`), so the pop-up shows
  the same card. Each row is a `popovertarget` button for a `popover` element: the browser opens and closes it with
  no script, in the top layer above the Try-a-Deck overlay.
- The popover fills the screen (`.mm-log-pop`) and holds the card in `.mm-log-card`, so a tap beside the card lands
  on the popover, which hides itself, instead of on the dialog's backdrop (which would close Maelstrom). A keydown
  handler on the row stops Escape there, since the shared modal closes the dialog on Escape.
- "Still in effect" reuses `lastingEffects()`, matched by player and Boon (a player never gets the same Boon twice).
- The lasting-Boon tests moved to `lasting.test.ts` to keep `maelstrom.test.ts` under the size limit.

## Testing

- `lasting.test.ts`: the log marks only the Boon still in effect and gives each row a pop-up with its card.
- `maelstrom.test.ts`: the played turn's log row points at a popover holding the Boon card.
- Checked in Chromium at phone width: a row opens its card; Escape, a tap beside the card and Close each close only
  the card, with the game still open.
- `npx vitest run src/features/maelstrom src/features/tutorials`, `npm run typecheck`, lint; CI runs the rest.

## Risks and rollback

- Needs a browser with `popover` (Chrome/Edge 114+, Safari 17+, Firefox 125+). Older browsers show the rows but
  tapping does nothing.
- Roll back with `git revert`.

## Follow-ups

None.

## Related

`065` (Mana Maelstrom), `080` (Boons still in effect).
