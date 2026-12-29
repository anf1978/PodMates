# 144: UK English headings, and two battle results fixes

Date: 2026-12-29

## Summary

Headings, buttons and labels across the app now use UK English sentence case. "How we differ" and "Each deck's shape"
in the battle results no longer wrap or overflow.

## What users see

- "Load a deck", "Mana curve" and "Host a gathering" instead of "Load a Deck" or "MANA CURVE". Nothing is shown in all
  capitals any more. Names keep their capitals: MyPods, PriceScry, Mana Maelstrom, War of the Guilds, Spoiler Bait,
  Command Spark, Rule Zero, Game Changer, Boon, Steward.
- UK spelling in the places that still had US spelling ("colour identity", "multicolour").
- **How we differ:** axis and deck names stay on one line, and the axis names stay in view while the decks scroll.
- **Each deck's shape:** each box grows to fit its radar.

- Background art that can't load (no signal) leaves a plain tile, without a "Something went wrong" message.

## How it works

- Every `text-transform: uppercase` is gone. Small labels that relied on capitals are 1px larger, with less letter
  spacing. `tests/static-shell.test.ts` rejects new ones.
- Only text changed: ids, saved fields and dataset keys are the same. Try a deck's archetype names come from the
  dataset, so `archetypeLabel()` converts them for display.
- The Game Changer categories in `src/data/game-changers.ts` and the bracket reasons follow the same style. Scores and
  golden snapshots are unchanged.
- The radar's `height: 100%` measured the grid cell, not its own shape. It now follows its `viewBox`.

## Testing

Unit, golden and browser tests, updated for the new wording. Checked at phone size with sample decks.

## Risks and rollback

Older change docs use the previous names. Revert the commit to restore them.

## Follow-ups

None.

## Related

[023](023_feature_comparison.md), [131](131_change_charting-journey-visuals.md),
[143](143_change_deck-art-and-game-night-visuals.md)
