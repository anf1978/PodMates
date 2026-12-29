# 133: Losses in the Deck Log

Date: 2026-12-27

## Summary

The Deck Log now counts losses as well as wins. The deck's owner adds or undoes one with a button, as for wins, and
podmates who can see the deck see both.

## What users see

- A **Losses** box beside **Wins**, and **+1 Loss** and **Undo loss** under the win buttons (owner only).
- **Win rate** has its own box ("After 3 games" until then). It counts games as the logged battles, or wins plus losses once those add up to more. So decks played
  away from Gatherings get a rate from 3 recorded games. Existing rates stay as they were, except that a deck with
  more wins than logged battles shows its rate over those wins.

## How it works

- `users/{uid}/decks/{deckId}` gains one optional field, `losses` (missing means 0). No existing field changes.
- `changeDeckWins()` in `services/cloud/deck-log.ts` became `changeDeckResult(ref, "wins" | "losses", delta)`.
- The published Firestore rules already let only the owner change these counts, so nothing needs pasting into the
  Firebase console.
- A battle marked neither won nor lost counts as not won, as before: otherwise the first loss recorded on a deck with
  3 wins in 10 battles would move its rate from 30% to 75%.

## Testing

`deck-log.test.ts` in `features/deck-log` and `services/cloud`: adding and undoing losses, owner only, never below
zero, kept when the deck is saved again, the podmate view, the failure message and the win rate.

To try it: open a saved deck with Load a Deck, chart it, open Deck Log and press +1 Loss.

## Risks and rollback

Low. Undo with `git revert <sha>`; any `losses` values stay in Firestore, unused.

## Follow-ups

None.

## Related

`038` (Deck Log), `016` (Gatherings), `017` (Chronicles).

Later changes: 136, 145
