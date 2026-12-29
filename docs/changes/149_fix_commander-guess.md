# 149: A better commander guess, and no dialog over the result

Date: 2026-12-29

## Summary

A pasted list that doesn't name its commander could be charted with the wrong one: a Kinnan deck was read as
Emrakul, because the guess liked names with "the" in them, and the page then warned that most of the deck was
illegal. The guess now goes by colours, says that it is a guess, and lets the player pick another. The legality
warning no longer covers the result.

## What users see

- A list without a `Commander:` section gets the legend whose colours fit the most cards. If several fit equally well,
  the first in the list wins.
- When there was a choice, a line on the title card says who PodMates chose and offers up to four others. Tapping one
  charts the deck again with it.
- Broken deck rules are a line on the title card ("2 things break the official deck rules") with **See what**, which opens
  the same dialog as before. The charting moment now also plays for those decks.

## How it works

`guessCommander()` in `src/engine/commanders.ts` counts the cards each legend's identity leaves out. Planeswalkers count
only if they say they can be a commander, unless the list has nothing else. Two partners are chosen when the deck needs
both, or when its best single commander is itself a partner. `detectCommander()` uses it, so Matchup lab and badges guess
the same way. `deck-chart/story/title-notes.ts` draws the lines into `#titleCardNotes`. No data changes.

## Testing

New: `src/engine/commanders.test.ts`, `title-notes.test.ts`. No golden output changes: every sample deck names its commander,
so scores, bands and calibration are untouched. Only lists that were guessed wrongly chart differently. To try it, paste
a list without a commander line and leave Commander empty.

## Risks and rollback

A list with several legends in the deck's colours is still a guess, now said openly. Revert the commit to undo it.

## Follow-ups

None.

## Related

[006](006_feature_deck-form.md), [125](125_fix_second-commander-in-list.md),
[131](131_change_charting-journey-visuals.md)
