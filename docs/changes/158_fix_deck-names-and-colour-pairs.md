# 158: Decks button, no empty player names, colour pairs that fit

Date: 2026-12-29

## Summary

Three small fixes the owner asked for.

## What users see

- **Decks:** the front page's "My decks" button is now "Decks", because it also lists podmates' shared decks. What it
  lists is unchanged.
- **Player names in that list:** a name appears only when a listed deck carries it. Before, an old display name could
  stay as a button with no decks behind it.
- **Pod profile, Colour pairs:** on a phone the ten pairs stand two to a row, so "Selesnya" stays inside its box at every
  text size.

## How it works

A linked deck keeps a mirror copy that holds the player name from when it was linked. The list hides that mirror when
the same deck is also saved, but the name buttons were built from every deck, hidden ones included. `listedPlayers()` in
`saved-decks/load-deck.ts` now reads the same list as the rows. Deleting the chosen player's last deck shows everyone
again. No stored data changes.

## Testing

A unit test covers a name held only by a hidden duplicate. The boxes were measured at 320 to 800 pixels wide, at Normal and
Largest text size.

## Risks and rollback

Low; revert the commit.

## Follow-ups

None.

## Related

[152](152_change_one-box-start.md), [153](153_change_pods-choice-and-list-upkeep.md)
