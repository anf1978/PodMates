# 131: A more visual journey through charting a deck

Date: 2026-12-27

## Summary

Charting a deck now feels like one journey: the deck takes shape in the form, a short moment plays when it is
charted, the results open on the commander's art, and they end with a picture to share. Closed panels show their
answer in the heading, and several tables became pictures. No scores, saved data or calculations change.

## What users see

- **Header:** once the cards have loaded, the loading bar goes; on phones the logo shrinks and the tagline goes.
- **Form:** a strip above Chart Deck shows the commander's art and colours, a count to 100 and a small mana curve.
- **Charting:** for about 1.5 seconds the commander's art comes forward and mana flies to the radar's five points. A
  tap or key skips it. It plays once per commander, and not with "reduce motion" on or when the deck breaks a rule.
- **Title card:** art behind the radar, the deck's name, colours, bracket, win condition and Spark, and three jumps.
- **Deck colours:** lines, borders and the radar's ring take the commander's colours. Text keeps the theme's colours.
- **Three chapters:** How it wins, How it runs and Where it's weak. Panels moved to fit them.
- **Closed panels** show their answer: "8 cards would each complete a combo", a bracket crest, a small curve.
- **Stress Test:** a whole, cracked or broken shield per kind of problem, and a turn track for the winning turn with
  and without the commander.
- **Combos:** pieces are linked, and combos one card away show their cards with the missing one glowing.
- **Card types:** a coloured strip above the table, which is its key.
- **Deck Card:** a picture with the art, radar, bracket, win condition and Spark, and buttons to share it, save it,
  save the deck or open Matchup Lab. The tour has a step for it.

## How it works

- `src/features/deck-chart/story/`: `title-card.ts`, `previews.ts`, `reveal.ts`, `finale.ts`, `share-image.ts`.
  `run-analysis.ts` draws the results first and plays the moment over them, so nothing waits for it; the radar's own
  entrance (`playChartEntrance()`) runs when it clears.
- `src/features/deck-form/preview.ts` looks names up exactly, never by guessing. `form:filled` (new event, sent by
  `services/deck-form.ts`) tells it when code rather than typing changed the form.
- `src/ui/deck-colors.ts` sets the accent variables. The card-type colours passed a colour-blind separation check on
  the panel background.
- `src/services/card-art.ts` keeps both picture sizes and the artist from one Scryfall answer, and overlapping
  requests for a card share it. Cropped art always names its artist, as Scryfall asks.
- The deck card is drawn on a canvas and never uploaded. If the browser may not export the art, the card uses the
  deck's colours instead.
- The unused `.two-col` rules left `index.html`. No data, Firestore or storage changes.

## Testing

New: `story/story.test.ts`, `deck-form/preview.test.ts`. Typecheck, lint and unit tests ran locally, and the page was
checked in Chromium at phone and desktop sizes with stand-in art (Scryfall is not reachable from the sandbox).

To try it: open Try a Deck, choose a deck, look at the strip above Chart Deck, chart it, and scroll to Deck Card.

## Risks and rollback

If Scryfall's image server refuses cross-origin use, the shared picture has no art; everything else is unaffected.
Undo with `git revert <sha>` and push.

## Follow-ups

None.

## Related

`005` (Deck Chart), `006` (deck form), `011` (card viewer), `072` (radar effects), `126` (Stress Test).

Later changes: 132, 135, 139, 143, 144, 149, 152
