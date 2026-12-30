# 167: Deck badges with an unreadable deck, and secret linked decks

Date: 2026-12-30

## Summary

The owner had over 50 decks in all colours but not the Full spectrum badge. Looking for the cause turned up two faults: one saved
deck without a card list stopped every badge that reads decks, and the lock on a linked deck did not hide it.

## What users see

- Deck badges are found even when one saved deck can't be read.
- The lock in Load a deck now works on decks linked from Archidekt or Moxfield. Before, the page said "is now secret" but
  podmates could still see the deck. A deck someone tried to lock then must be locked again.
- A deck or crafting badge not earned yet says "Secret decks don't count."

## How it works

- `deckFacts()` (`src/services/badges.ts`) skips a deck with no list and reports one that fails, then carries on. Decks are
  read at the same time as their change logs and notes, not after them.
- A check made before the cards have loaded skips the deck badges. It no longer puts off the next background check by an
  hour.
- `setDeckSecret()` made the document id from the deck's name, but a linked deck's id is `linked-<site>-<id>`. The merge
  then created a second document with only a `secret` field. It now takes the real id and updates, so a wrong id fails.
- `loadAllDecks()` and podmates' lists ignore such left-over documents, and its own back-fill of `secret` can no longer create one. They stay
  in Firestore.

## Testing

Two new tests failed before the fix: five colours are found beside a deck with no list, and locking a linked deck changes that
deck. Whether this was the cause on the owner's account is not known, because the account can't be read from here.

## Risks and rollback

No field or path changes. Revert the commit to undo it.

## Follow-ups

None.

## Related

[147](147_feature_badges.md)
