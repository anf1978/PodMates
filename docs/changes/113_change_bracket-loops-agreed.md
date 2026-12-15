# 113: Two-card loops count as two-card combos (agreed)

Date: 2026-12-15

## Summary

The owner confirmed the reading that `109` applied: a two-card combo that does nothing by itself (an infinite loop
that wins nothing, or a line that needs a payoff) is still a two-card combo, so it puts a deck in Bracket 4 or
higher. ADR 0010 records point 1 as accepted. No code changes.

## What users see

Nothing new: the live site already works this way since `109`.

## How it works

`docs/adr/0010-bracket-rules-reading.md`: status updated (point 1 accepted; points 2–4 still proposed) and the
note about changing the rule if the owner disagreed replaced. No data changes.

## Testing

Docs only; `tests/change-docs.test.ts` in `npm run check`.

## Risks and rollback

None.

## Follow-ups

None.

## Related

`109`, ADR 0010.
