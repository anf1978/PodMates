# 120: The card text file stays whole (option B declined)

Date: 2026-12-18

## Summary

`119` left one follow-up: option B of `docs/proposals/first-load-size.md`, making the card text file smaller by
dropping cards that can never be in a Commander deck and the cards' reminder text. The owner declined it on
2026-12-18: players don't always follow the rules and in some pods anything goes, so every card and all its text
stay in. This records that decision; nothing else changes.

## What users see

Nothing.

## How it works

Docs only: ADR 0011 and the proposal now say option B is declined, and `119` links here. No code or data changes.

## Testing

`npm run check` (change-doc test).

## Risks and rollback

None. Revisiting the decision means a new change doc and an `/engine-change` for the reminder text.

## Follow-ups

None.

## Related

`119`, ADR 0011, `docs/proposals/first-load-size.md`.
