# 136: Deck Log shows after a deck is saved again

Date: 2026-12-28

## Summary

A deck saved with Overwrite Existing lost its Deck Log until it was opened again with Load a Deck: the panel said that the
log wasn't available. No history was deleted.

## What users see

- The Deck Log shows for a deck that has just been overwritten, and for one just saved with Keep synced.
- Saving a deck that is already charted shows its log at once, without charting again. The save isn't counted as a
  chart.
- Deck notes added straight after an overwrite had disappeared from View Deck. They are back, for decks that have no other notes.

## How it works

- A saved deck's document id is its name, encoded (`safeDocId`: a space becomes `%20`). After an overwrite `save.ts` used
  the plain name as the id, so any name with a space or symbol pointed at a document that doesn't exist. `saveDeck()` now returns the id it
  wrote, and `save.ts` uses that.
- Keep synced never told the form which deck it had saved. It does now, if the form's list is the one that was linked.
- The panel also listens for `decks:saved`.
- `loadDeckNotes()` looks under the plain name when a deck of the signed-in owner has no notes. The next note saved writes them all to the
  right place. The misplaced copy isn't deleted.
- No Firestore path, field or rule changes.

## Testing

`saved-decks.test.ts`, `deck-log.test.ts` (feature and service) and `deck-notes.test.ts`.

To try it: load a saved deck, change a card, save it with Overwrite Existing, chart it and open Deck Log.

## Risks and rollback

Low. Charts made while the log was missing weren't counted and can't be recovered. Undo with `git revert`.

## Follow-ups

None.

## Related

`038` (Deck Log), `047` (Deck notes), `133` (losses).

Later changes: 137
