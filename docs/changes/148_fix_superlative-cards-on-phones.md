# 148: Superlative cards on phones

Date: 2026-12-29

## Summary

The smaller Pod superlatives cards no longer squeeze their words over the picture.

## What users see

- In the pod profile, each superlative's words stand below its picture, and a card grows to fit a long name.
- The player and the score have a line each.
- On very narrow screens the cards stand one to a row.

## How it works

`.pod-award-face` had a fixed shape with the text laid over the art, so long names covered the picture, the crest and
the avatar. The picture now has its own box (`.pod-award-art`) and the text sets the height.

## Testing

Looked at in Chromium 320, 360, 390 and 1,280 pixels wide, with long names. Not tried on a real phone.

## Risks and rollback

Styling and markup only. Revert the commit to undo it.

## Follow-ups

None.

## Related

`139`, `141` (pod profile artwork).
