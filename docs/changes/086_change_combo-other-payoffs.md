# 086: Loop + payoff lines name every payoff in the deck

Date: 2026-12-05

## Summary

When PodMates finds an infinite creature loop with a payoff (Kiki-Jiki + Felidar Guardian + Impact Tremors,
from `085`), the combo showed only the first payoff. Decks often hold several, and each one also wins with
the loop. The line now lists the others, so you can see how many ways the deck finishes with it.

## What users see

In **Key Pieces & Combos**, a loop + payoff line ("Wins") shows a new row under its result, for example
"5 more payoffs in your deck work with this loop:" followed by card chips (Molten Gatekeeper, Purphoros, Terror
of the Peaks, Warleader's Call, Weftstalker Ardent). The chips are card links, like the chips under the
two-card loops. With one other payoff the row reads "Another payoff in your deck works with this loop:". The
pictures and "The cards" list still show the three cards of the line. Other combo lines are unchanged.

## How it works

- `src/features/deck-chart/key-pieces/combos-view.ts`: `otherPayoffs()` reads the payoff slot the engine
  already fills with every payoff in the deck (`ComboDetail.cards`, `source: "payoff"`) and leaves out the
  cards already shown. `comboBlock()` renders them with the existing `comboChips()` in a `.kp-alts` row.
- `src/features/deck-chart/report.css`: `.kp-alts` spacing.
- Display only: no engine, score or golden change. No data changes.

## Testing

- `report.test.ts`: a loop + payoff line with three payoffs shows "2 more payoffs…" and chips for the two
  not pictured, keeping three pictures. An ordinary combo line has no `.kp-alts` row.
- Typecheck, lint and the Deck Chart unit tests pass. Golden is unchanged (no engine change).
- On the live site: chart a deck with Kiki-Jiki, Felidar Guardian, Impact Tremors and Purphoros and open Key
  Pieces & Combos. The Wins line names Purphoros under the result.

## Risks and rollback

Display only. Revert with `git revert <sha>`.

## Follow-ups

Curated lines with OR-slots (Kiki-Jiki / Splinter Twin + Pestermite / Deceiver Exarch) could list their
in-deck alternatives the same way. They are not changed here.

## Related

`085` (loop + payoff lines), `005` (Deck Chart).

Later changes: 087
