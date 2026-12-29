# 154: Deck tile buttons keep their words whole

Date: 2026-12-29

## Summary

On a narrow phone, or with the display enlarged, "Change" under a deck in Matchup lab broke over two lines.

## What users see

The buttons under a deck tile are never narrower than their longest word. If two no longer fit side by side, the second
moves below. This covers Matchup lab, My decks, My profile and gathering seats. Tiles where the words already fit look
the same.

## How it works

`.deck-actions` in `src/ui/deck-art.css` wraps, and its buttons use `min-width: min-content` without breaking inside words.

## Testing

Measured Matchup lab's buttons in Chromium from 412px down to 290px, before and after, on made-up tiles.

## Risks and rollback

Styles only. Revert the commit to undo it.

## Follow-ups

None.

## Related

[143](143_change_deck-art-and-game-night-visuals.md)
