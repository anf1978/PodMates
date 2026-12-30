# 162: Brighter background lands

Date: 2026-12-30

## Summary

The owner found the background lands (`160`) too dark to see. They now show clearly, with fuller colours.

## What users see

- The art is about twice as bright, and stays bright after scrolling. Its colours are a little stronger.
- Words that stand straight on the art have a soft dark shade behind them. The rest of the art stays clear.
- Panels let slightly more of the art through. Nothing changes for players without background lands.

## How it works

Only `src/features/home-lands/home-lands.css`. The veil went from 58/74/86% of the page colour (top, middle, bottom) to
34/46/56%, and the extra shade after scrolling from 50% to 15%. Panels went from 88% to 84% solid. The pictures get
`saturate(1.25)`.

## Testing

Contrast of the text on the art and in the front page's panels was measured on a phone-sized screen in all six sets
with six colour combinations, and in Table mode: 4.5 or more everywhere. Disabled buttons were not counted.

## Risks and rollback

Low. Revert the commit to undo it.

## Follow-ups

None.

## Related

[160](160_feature_home-lands.md)
