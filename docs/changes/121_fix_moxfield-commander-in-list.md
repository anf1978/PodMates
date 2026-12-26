# 121: Decks imported from Moxfield include their commander

Date: 2026-12-26

## Summary

A deck imported from a Moxfield link arrived without its commander in the card list. The chart counted 99 cards
instead of 100 (98 with partners) and left the commander's own card out of the scores. Moxfield stores the
commander separately from the other cards, and the import passed its name along but not the card. The import now
puts the commander in the list, as Archidekt imports already did.

## What users see

- **Deck Chart → Import Deck** with a Moxfield link: the commander is at the top of the list and the chart counts
  it. Scores for such a deck can move a little, because the commander's card is now analysed.
- **My Profile → linked decks**: newly linked Moxfield decks include the commander. Decks linked earlier are
  corrected when their owner re-syncs them.

## How it works

- `src/services/cloud/linked-decks.ts`: `fetchDeckByLink` adds `1 <name>` for each name in `commander` that is not
  already in `decklistText`, and raises `cardCount` to match. Import Deck, linking and re-sync all go through it.
  " / " separates partners; " // " is one double-faced card.
- The Cloudflare Worker (`deck-link-sync-worker.js`) is unchanged, so nothing has to be pasted into Cloudflare. If
  the Worker later lists the commander itself, nothing is added twice.
- No Firestore path or field changes, and no engine changes.

## Testing

`src/services/cloud/linked-decks.test.ts` (the linked-deck test moved there from `repositories.test.ts`): one commander, partners, a double-faced commander, no commander, a list
that already holds its commander, and a re-sync repairing an older linked deck. The live Moxfield import was not
run (Moxfield refuses requests from the development sandbox).

On the live site: paste a public Moxfield Commander deck link, press Import Deck, then Chart Deck. The commander is
the first line and the status says "Charted 100 cards".

## Risks and rollback

A re-synced deck's change log shows the commander as an added card once. Undo with `git revert <sha>`; decks saved
with the commander in the list stay that way, which is correct.

## Follow-ups

- Moxfield decks imported or linked before this fix keep the short list until re-synced, or imported and saved again.
- The "Loaded … — N cards" message after an import counts different card names, not copies, so it reads below 100
  for decks with several of the same basic land. This was already so for both sites.

## Related

`006`, `012`, `014`, `031`.

Later changes: 122
