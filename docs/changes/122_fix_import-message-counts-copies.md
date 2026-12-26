# 122: The import message counts every card

Date: 2026-12-26

## Summary

After importing a deck from a link, the message "Loaded … — N cards" counted different card names, so a full
100-card deck with several copies of a basic land read as fewer. It now counts every copy, like the chart does.

## What users see

**Deck Chart → Import Deck**: a complete Commander deck says "100 cards".

## How it works

`src/features/deck-form/index.ts` adds up the quantities in the imported list. The stored `cardCount` keeps its
meaning (different card names), so the counts in My Profile are unchanged. No data changes.

## Testing

`src/features/deck-form/deck-form.test.ts`: a 100-card list with 98 Forests reads "100 cards". On the live site:
import a public deck link and compare the message with "Charted N cards" after Chart Deck.

## Risks and rollback

Low; text only. Undo with `git revert <sha>`.

## Follow-ups

- Archidekt imports include cards the site leaves out of the deck (Maybeboard and other excluded categories): 8 of 60
  public decks checked on 2026-12-26 came in 8 to 25 cards over. The Worker drops the category information, so the
  fix belongs in `deck-link-sync-worker.js`: skip a card whose first category has `includedInDeck: false`, which
  matched Archidekt's own deck size for all 60.

## Related

`006`, `121`.

Later changes: 123
