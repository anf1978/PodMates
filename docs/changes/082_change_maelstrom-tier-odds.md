# 082: Mana Maelstrom rolls the Boon tier from odds

Date: 2026-12-05

## Summary

After a real game, the host found the tier bands too narrow. Playing the highest-Spark deck, they fell behind
quickly while every other player got Generous Boon after Generous Boon. Under the old bands, a Spark gap of 1.2 or
more was worth 2 points on its own, and 2 points always meant Generous, even after that player had overtaken the
leader on the board.

Now the gaps set the **odds** of each tier and the app rolls the tier. The further behind a player is, the more
likely a bigger Boon, but nothing is guaranteed. Mana on board weighs more than Spark, because Spark never changes
during a game while mana shows who is behind right now.

## What users see

- The line above the Boon card reads, for example, "Spark gap 1.2 · mana gap 0 · Lesser 70% · Generous 26% ·
  Extravagant 4% → rolled Generous · leaning to Speed help". The app rolls; nobody rolls a die.
- Example odds (Lesser / Generous / Extravagant):

  | Situation                              | Odds         | Before        |
  | -------------------------------------- | ------------ | ------------- |
  | Strongest deck, level or ahead on mana | 85 / 15 / 0  | always Lesser |
  | Strongest deck, 3 mana behind          | 61 / 33 / 6  | always Lesser |
  | Strongest deck, 6 mana behind          | 38 / 46 / 16 | Generous      |
  | 1.2 Spark behind, level on mana        | 70 / 26 / 4  | Generous      |
  | 1.2 Spark behind, 2 mana behind        | 54 / 38 / 8  | Generous      |
  | 2 Spark behind, 4 mana behind          | 30 / 47 / 23 | Extravagant   |
  | 2.5+ Spark and 6+ mana behind          | 10 / 50 / 40 | Extravagant   |

- Before anyone else has entered mana (the first round) only the Spark part counts, so the odds stay low.
- The launch tip now says trailing decks have "better odds of bigger Boons".
- A game saved in this tab before the change starts afresh; it has no odds to show.

## How it works

- `tiers.ts`:
  - `pressure(deckGap, manaGap)` is 0 to 1: 40% the Spark gap (in full at 2.5) and 60% the mana gap (in full at 6),
    against the same leaders as before;
  - `tierOdds(pressure)` slides between three anchors (pressure 0: 85/15/0, ½: 45/45/10, 1: 10/50/40);
  - `rollTier(odds, rng)` rolls with the game's random source (`crypto.getRandomValues`).
  - `deckPoints()`, `manaPoints()` and `tierFromPoints()` are removed. `TierReading` swaps `tier`, `deckPoints` and
    `manaPoints` for `pressure` and `odds`.
- `state.ts`: `summon()` rolls the tier, then draws the Boon from it. `loadGame()` drops saves without odds.
- `view.ts`: `readingText()` shows the odds and the rolled tier.
- Families, weights, the catalogue and the Boon draw are unchanged.

## Testing

- `maelstrom.test.ts`: the pressure weights and caps, the odds at each anchor and in between (always summing to 1),
  `rollTier()` at fixed rolls and over 4,000 seeded rolls, the level player never rolling Extravagant, and a summon
  using the rolled tier.
- `npx vitest run src/features/maelstrom src/features/tutorials`, `npm run typecheck`, lint; CI runs the rest.

## Risks and rollback

- Bigger Boons are now luck as well as need, and a trailing player can roll Lesser. The anchors in `ODDS` and the
  weights in `pressure()` are the knobs to tune after more games.
- "Wrong mana? Take the Boon back" and summoning again rolls the tier afresh. Before, the tier stayed the same and
  only the Boon was redrawn.
- Roll back with `git revert`.

## Follow-ups

Tune the anchors after a few more games.

## Related

`065` (Mana Maelstrom and the bands this replaces), `078` (the d20 Surge removed).

Later changes: 084
