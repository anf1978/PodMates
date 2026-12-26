# 123: Archidekt imports leave out the Maybeboard

Date: 2026-12-26

## Summary

Some decks imported from an Archidekt link had too many cards: the import also took cards Archidekt does not count
as part of the deck, such as the Maybeboard, tokens or a wishlist, and scored them. The import service now skips
them. **It takes effect only once the owner pastes the new `deck-link-sync-worker.js` into Cloudflare.**

## What users see

An Archidekt import has the same number of cards as the deck's own page on Archidekt. Scores of decks that had extra
cards change. Already linked decks are corrected when their owner re-syncs them.

## How it works

`deck-link-sync-worker.js`, `fetchArchidektDeck`: reads the deck's `categories` and skips a card whose first category
has `includedInDeck: false`. Only the first counts: a card in "Ramp" that is also tagged "Wishlist" stays in. Cards
without a category stay in. Moxfield is unaffected (only its main board and commanders are read). No site code or
data model changes.

## Testing

- `tests/deck-sync-worker.test.ts`: excluded, second-category and uncategorised cards.
- By hand on 2026-12-26: the Worker run over the saved Archidekt responses of 60 public decks gave Archidekt's own
  deck size for every one; before, 8 were 8 to 25 cards over.
- After pasting: import an Archidekt deck that has a Maybeboard and compare the count with its page.

## Risks and rollback

Until it is pasted, imports behave as before. To undo, paste the previous version of the file (`git show
<sha>^:deck-link-sync-worker.js`) into Cloudflare and `git revert <sha>`.

## Follow-ups

None. Live since 2026-12-26, with the correction in `124`.

## Related

`006`, `031`, `121`, `122`.

Later changes: 124
