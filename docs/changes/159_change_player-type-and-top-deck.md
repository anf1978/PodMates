# 159: Fairer player type, and the most played deck on top

Date: 2026-12-29

## Summary

The player type counts each deck once, and the deck at the top of a profile is the one played most. Both at the owner's
request.

## What users see

- **Player type (and Pod type):** a deck labelled "Johnny/Spike" gives each type half a point, not a full one each. It uses
  the Table vibe on the deck's own chart, so a heavy stax deck counts as Timmy. Types level at the top are all named,
  such as "Johnny/Spike". Some players' types change; deck scores don't.
- **The deck at the top of a profile:** the commander the player has taken into the most battles, in every pod the viewer
  shares with them. With no battles, their newest deck.

## How it works

- `computeProfileVibeTrait()` reads `tableFeel.label` from the analysis instead of working out a second label.
- `computeMostUsedCommander()` read one pod: the one open at the time, or none at all when no pod had been opened, and the
  profile then showed the first deck by archetype name. It now reads all shared pods. `commanderKey()`, moved from the
  Deck log to `services/commander-key.ts`, counts "A / B" and "B / A" together. Ties are still settled by the player's
  colours.

## Testing

Unit tests cover shared points, ties, several pods, spellings and the newest-deck fallback.

## Risks and rollback

Opening a profile reads the battles of every shared pod, as the Deck log does. Revert the commit to undo it.

## Follow-ups

None.

## Related

[139](139_feature_profile-pod-stats.md), [143](143_change_deck-art-and-game-night-visuals.md)
