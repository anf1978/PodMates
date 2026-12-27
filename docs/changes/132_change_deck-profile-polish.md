# 132: Deck Profile polish: four corners, a struck shield and a dated deck card

Date: 2026-12-27

## Summary

The owner's tweaks after using `131`: a longer charting moment, a bracket shield that fits "1–2" and looks like metal,
a Deck Profile without dead space, centred boxes, numerals on the chapter buttons and a date on the deck card. No
scores or saved data change.

## What users see

- **Charting moment:** 2 seconds instead of 1.5, with every movement slowed to match. A tap still skips it.
- **Bracket shield:** for Bracket 1–2 the long name squeezed the shield and "1–2" broke over two lines. The shield now
  keeps its size and its number stays on one line. It also has a lit rim, a sheen and an engraved number.
- **Deck Profile:** card art and names above, Spark and bracket below, and the win condition across the full width.
  The same on phones and desktops. Two commanders' cards fan out on phones.
- **More art:** the boxes let 40% of the commander's art through (18% before).
- **Centred:** the Deck Profile boxes and every results panel's heading and answer. Text and tables inside opened
  panels stay left-aligned, which is easier to read.
- **Chapters:** headings and buttons are in capitals, and the buttons carry I, II and III.
- **Deck Card:** the date it was charted ("27 Dec 2026"), so a kept picture shows how the deck looked back then.

## How it works

- `story/title-card.ts` renders four boxes; `#titleCardText` is `display: contents`, so they share the `.tc` grid in
  `story.css` with the commander portraits (`#commanderHeroArea`).
- `.tc-crest` is CSS only: two clipped gradients, used in the title card and on the closed Bracket panel.
- `cardDate()` in `story/share-image.ts` writes the month as a word, so no country reads it the other way round.

## Testing

`story/story.test.ts` covers the "1–2" name, the numerals and the date. Checked in Chromium at phone and desktop sizes
with stand-in art, including a Bracket 1–2 deck with two commanders and a very long name.

To try it: chart any deck from Try a Deck, then one that lands in Bracket 1–2.

## Risks and rollback

The boxes are more see-through, so very bright art lowers the contrast behind them. Over pure white art the small
labels still reach at least 4.6:1 in all 27 themes, and the text has a shadow. Undo with `git revert <sha>` and push.

## Follow-ups

None.

## Related

`131` (the charting journey), `005` (Deck Chart).
