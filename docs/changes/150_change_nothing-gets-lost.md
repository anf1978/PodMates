# 150: Back, reloads and closing the app lose nothing

Date: 2026-12-29

## Summary

On a phone, Back left PodMates even with a dialog open, a reload emptied the deck form, and closing the tab ended a game
in progress. All three now keep the player's place, and the screen stays on during a game.

## What users see

- **Back** (button or swipe) closes the top dialog, one at a time. With none open it leaves the page as before.
- **The deck form** comes back after a reload or after the phone closed the app: list, commander, player, name, deck link and
  the secret mark. The chart itself is one tap on Chart deck away. Clear, or signing out, forgets it.
- **MyPods** stays open across a reload.
- **Mana Maelstrom and War of the Guilds** are kept on the device. "Mana Maelstrom is still going" appears above the
  page with **Resume** and **End it**. A game untouched for two days is cleared.
- **The screen stays on** while either game is open, where the browser allows it.

## How it works

- `src/ui/back-close.ts` (installed by `main.ts`) gives each open layer in `modal.ts` one history entry on the same
  address, and takes it off when the layer closes another way. `modal.ts` gained `onModalsChange()` and
  `dismissTopModal()`, which does what Escape does.
- `deck-form/draft.ts` keeps the form in `localStorage` (`pm-deck-form`); `app/mode.ts` keeps the tab in `sessionStorage`
  (`pm-mode`).
- `services/saved-games.ts` lists open games (`pm-open-games`); the games' own saves (`pm-maelstrom:<key>`,
  `pm-guilds:<key>`) moved from `sessionStorage` to `localStorage`. `app/resume-game.ts` draws the bars
  (`ui/resume-bar.ts`). `services/wake-lock.ts` holds the screen on.
- No Firestore changes. The bar explains itself, so it has no first-use tip.

## Testing

New tests: `back-close`, `draft`, `saved-games`, `wake-lock` and `resume-game`. Back, reload and the form were checked in
Chromium at phone size; Back gestures and the screen lock have not been tried on a real phone.

A browser spec that closes a dialog and reloads at once waits for the dialog's history entry to go first: one CI run had
such a reload cancelled. The step back is the likely cause; it could not be reproduced locally.

## Risks and rollback

A game that was open in a tab while this version arrived starts afresh once. The kept deck is readable by anyone using
the same browser until it is cleared or the player signs out. Revert the commit to undo it; saved keys are then ignored.

## Follow-ups

None.

## Related

[006](006_feature_deck-form.md), [065](065_feature_maelstrom.md), [130](130_feature_guilds.md)

Later changes: 153, 156
