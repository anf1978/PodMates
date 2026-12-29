# 141: The pod profile gets its artwork

Date: 2026-12-29

## Summary

The pod profile had the numbers but still read as dark boxes with thin bars. Its main pieces are now pictures: full-art
awards, a pace map, a glowing pod shape, a podium, a face-off, hands of real cards and a moving banner. No score,
statistic or saved data changes.

## What users see

- **Banner**: one large piece of art at a time, drifting and crossfading between the pod's top commanders.
- **Superlatives**: trading cards with the deck's art, a frame in its colours and a crest per award.
- **Pace and Venom**: fog in Grindy, embers in Cutthroat, a meadow in Relaxed, lightning in Sudden. Decks with a higher
  Command Spark glow. A highlighted player's decks grow and show their names where there is room.
- **The pod's shape**: larger, glowing, over a band from the pod's lowest deck to its highest on each axis.
- **Standings**: the top three winners on a podium with their most-played commander; everyone else in the table below.
  Equal records share a place, and a player without a win isn't on the podium.
- **Versus**: the two players' commanders across a diagonal split, and bars pushing out from the centre on one 0 to 10
  scale.
- **Style**: pod favourites and signature cards as hands of real cards. Tap one to see it full size.
- **Motion**: charts draw themselves in as they come on screen. With reduced motion set, nothing moves.

## How it works

- New in `src/features/profile/pod/`: `awards.ts`, `card-fan.ts`, `pace-scene.ts`, `podium.ts`, `versus.ts` (moved out
  of `battle-sections.ts`), `reveal.ts` and `pod-graphics.css` (artwork and motion; layout stays in `pod-profile.css`).
- A player's face is the commander they play most in Chronicles (`usualCommanders()`), or their highest-Spark deck's.
- Whole card images are looked up only when Style first opens, one request, and load lazily.
- `reveal.ts` pauses a section's CSS entrance until it is on screen. Redraws don't replay it.
- `ui/deck-colors.ts` gains `deckColorVars()` for templates; `applyDeckColors()` uses it.

## Testing

`pod/graphics.test.ts` (name labels, podium places, usual commander, axis range, hands of cards) and `pod/pod.test.ts`.
Checked by eye at phone and desktop width with 24 sample decks, made-up battles and placeholder art.

On the live site: MyPods, open a pod, View Pod Profile, and look through the five tabs.

## Risks and rollback

Display only. `git revert` the commit.

## Follow-ups

None.

## Related

`139`, `140` (pod profile), `131` (Deck Card).

Later changes: 142, 143, 145, 148
