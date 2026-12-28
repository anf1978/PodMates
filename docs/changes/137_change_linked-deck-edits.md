# 137: Edits to a linked deck save as a new deck

Date: 2026-12-28

## Summary

Saving changes to a deck linked to Moxfield or Archidekt offered Overwrite Existing. That made a second deck with the same
name, where one could hide the other. The changes now always save as a new deck.

## What users see

- Saving an edited linked deck under its own name saves "Name (2)" at once, without asking, and says that the original stays
  linked.
- Saving a linked deck without changes says that it is already saved, and makes no copy.
- Both decks show in Load a Deck, profiles, Build Table and Matchup Lab. A linked deck is still hidden when an ordinary saved
  deck holds mostly the same cards.
- Decks that aren't linked still ask whether to overwrite.

## How it works

- `save.ts` checks the matching deck with `isLinkedMirror()` before asking.
- `linked-duplicates.ts` doesn't treat "Name (2)" as a duplicate of a linked "Name". It goes by the name, so no field is
  added.
- No Firestore path, field or rule changes.

## Testing

`saved-decks.test.ts` and `linked-duplicates.test.ts`.

## Risks and rollback

Low. Copies made earlier with Overwrite Existing aren't changed. Undo with `git revert`.

## Follow-ups

None.

## Related

`136` (Deck Log after saving).
