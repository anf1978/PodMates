# 087: Curated combos name the deck's other either-or pieces

Date: 2026-12-05

## Summary

Some of PodMates' own combo lines accept more than one card in a slot: Kiki-Jiki **or** Splinter Twin with
Pestermite **or** Deceiver Exarch. When a deck held both options for a slot, Key Pieces & Combos showed only
the first one, so the backup piece went unmentioned. The line now names the other card the deck has for each
such slot, the same way `086` names a loop's other payoffs.

## What users see

In **Key Pieces & Combos**, a combo line whose slot the deck fills more than one way gets one row per slot under
its result, for example "Also in your deck in place of Pestermite: Deceiver Exarch", with the alternative as a
card chip. Only cards that are in the deck are named. Alternatives the deck doesn't hold are not suggested
here; "One card away" still covers missing cards. Loop + payoff lines keep their `086` wording ("5 more payoffs
in your deck work with this loop:"). The pictures and "The cards" list are unchanged.

## How it works

- `src/features/deck-chart/key-pieces/combos-view.ts`: `slotAlternatives()` replaces `086`'s `otherPayoffs()`.
  For each slot of `ComboDetail.cards` it takes the names in `agg.deckCardNames` (the deck's cards, banned ones
  left out) minus the pictured piece (`matchedNames`, one per slot). A loop + payoff line's payoff slot already
  lists only deck cards. `alternativesRow()` renders one `.kp-alts` row per slot. `CombosAgg` gains the optional
  `deckCardNames` that `DeckAnalysis` already carries.
- A row without `matchedNames`, or an analysis without `deckCardNames`, shows no alternatives.
- Spellbook lines have one card per slot, so nothing changes for them.
- Display only: no engine, score or golden change. No data changes.

## Testing

- `report.test.ts`: only the alternatives the deck holds are named, both slots of Kiki-Jiki / Splinter Twin +
  Pestermite / Deceiver Exarch get a row when the deck has all four cards, and no row appears when the deck
  holds no alternative or its names are unknown. The `086` payoff test still passes.
- `npm run check` passes.
- On the live site: chart a deck with Kiki-Jiki, Pestermite and Deceiver Exarch and open Key Pieces & Combos.
  The Kiki-Jiki + Pestermite line names Deceiver Exarch.

## Risks and rollback

Display only. Revert with `git revert <sha>`.

## Follow-ups

None.

## Related

`086` (other payoffs on a loop + payoff line), `085`, `005` (Deck Chart).

Later changes: 088
