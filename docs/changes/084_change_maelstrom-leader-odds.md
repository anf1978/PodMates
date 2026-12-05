# 084: More generous Mana Maelstrom odds for the leader

Date: 2026-12-05

## Summary

The owner asked for slightly more generous odds for the leader: a player level with or ahead of the table (pressure
0). Their odds go from 85 / 15 / 0 to **70 / 25 / 5** (Lesser / Generous / Extravagant), so the leader can now
roll an Extravagant Boon too. The odds at pressure ½ (45 / 45 / 10) and 1 (10 / 50 / 40) are unchanged, so players
far behind keep their odds and the gap between leader and trailer narrows.

## What users see

The odds line above the Boon shows the new numbers (Lesser / Generous / Extravagant):

| Situation                              | Now          | `082`       |
| -------------------------------------- | ------------ | ----------- |
| Strongest deck, level or ahead on mana | 70 / 25 / 5  | 85 / 15 / 0 |
| Strongest deck, 3 mana behind          | 55 / 37 / 8  | 61 / 33 / 6 |
| 1.2 Spark behind, level on mana        | 61 / 33 / 7  | 70 / 26 / 4 |
| 1.2 Spark behind, 2 mana behind        | 51 / 41 / 9  | 54 / 38 / 8 |
| Strongest deck, 6 mana behind          | 38 / 46 / 16 | unchanged   |
| 2 Spark behind, 4 mana behind          | 30 / 47 / 23 | unchanged   |
| 2.5+ Spark and 6+ mana behind          | 10 / 50 / 40 | unchanged   |

## How it works

`tiers.ts`: the first `ODDS` anchor is `[0.7, 0.25, 0.05]`. Nothing else changes.

## Testing

- `maelstrom.test.ts`: the leader's odds, the odds at pressure 0.3, a summon at the top of the roll now giving
  Extravagant, and a zero-chance tier still never rolled.
- `lasting.test.ts`: checks only the Boons of the player it sets up, since the others' random Boons may now
  include lasting ones.
- `npx vitest run src/features/maelstrom`, `npm run typecheck`; CI runs the rest.

## Risks and rollback

Only the odds move. Roll back with `git revert`.

## Follow-ups

None.

## Related

`082` (tier odds).
