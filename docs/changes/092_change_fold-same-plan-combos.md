# 092: The same combo reached with different pieces is one line

Date: 2026-12-07

## Summary

A Jhoira artifact deck showed the same combo four times under Key Pieces & Combos: Sensei's Divining Top, a card
that lets you cast it from the top of your library (Mystic Forge, The Reality Chip, Mm'menon), and a cost
reducer that makes it free (Foundry Inspector, Etherium Sculptor, Jhoira's Familiar and others). One line was
curated and three came from Commander Spellbook, each with different pieces. `088` already treated Spellbook
lines that swap a single card as one plan, but it never compared Spellbook lines with curated ones, and it
missed variants that differ in two cards. Each copy also counted towards Power. Those variants are now one line
that lists every option.

## What users see

- The Jhoira deck shows one line, **Sensei's Divining Top + Foundry Inspector + Mystic Forge (infinite card
  draw)**, with "Also in your deck in place of Foundry Inspector: Armor Wars, Enthusiastic Mechanaut, Etherium
  Sculptor, Jhoira's Familiar, Semblance Anvil" and "Also in your deck in place of Mystic Forge: Mm'menon, The
  Reality Chip". It no longer shows four lines.
- On the pinned fixtures, that deck's Power goes **7.5 → 5.8** and its Versatility **5.2 → 5.4**. Its Speed,
  Consistency and Disruption are unchanged. The combo still gets backup credit (+0.3 reliability, the cap), but
  it is counted once rather than four times.

## How it works

- `src/engine/combo-fold.ts` (new) has `foldSamePlanLines()`, which runs in `detectDeckCombos()` after the
  curated and Spellbook lines and before the loop-payoff and mana-sink steps. It folds a line into an earlier,
  stronger one when all of these hold:
  - both have the same piece count, the same "wins alone" flag and the same kind of result (`comboKind`);
  - every slot of the weaker line shares a card with a different slot of the stronger one (`alignSlots`).
- The stronger line's slots gain the weaker line's cards. Its redundancy, reliability (the backup bonus, scaled
  as before, plus the commander bonus if a commander joined) and its `detectedCombos` text are updated. The
  weaker line is removed, and the step repeats until nothing more folds.
- The rule asks every slot to share a card, so a fold never pairs pieces that no listed line put in the same
  role.
- No display code changed: the either-or rows from `087` and `088` already show a slot's alternatives.

## Testing

- New `tests/golden/combo-fold.test.ts`: slot alignment (any order, each slot used once, mismatched counts),
  the Top pieces folding to one line with every option, and a single-variant deck keeping its line unchanged.
- Golden baseline before editing: 179/179 passed. After `npm run golden:update`, 1 of 178 sample decks changed:

```
 .../__snapshots__/engine.golden.test.ts.snap       | 32 ++--------------------
 1 file changed, 3 insertions(+), 29 deletions(-)
```

```diff
 cmd2025-everyonesinvited
-      { "cards": ["Arcane Adaptation / Rukarumel, Biologist", "Realmbreaker, the Invasion Tree"],
-        "outcome": "Put all creature cards from your library onto the battlefield", "reliability": 0.77, ... }
-    "powerLevel": 4,
+    "powerLevel": 3.3,
-    "versatility": 5.3
+    "versatility": 5
```

- **Justification.** The removed line is the same combo as the deck's first line, whose slots already list
  Arcane Adaptation, Rukarumel and Realmbreaker. It was counted twice towards Power. Because its pieces differed
  from the first line's, Versatility also counted it as a second combo group, a separate way to win. Now it is
  one group, so Versatility falls a little.
- **Owner's rule (2026-12-07):** "The same combo is not an alternative win but being able to get it more
  regularly improves versatility." Folding applies the first half. The backup credit applies the second: a
  folded line's alternatives raise its reliability (`088`, +0.15 each, capped at 0.3), and Versatility counts
  each combo group at its best reliability. That is why the Jhoira deck's Versatility rises (5.2 → 5.4) while
  its Power, which had counted the combo four times, falls.
- **Calibration.** No bracket, Spark band, cEDH flag or centrality field changes in the snapshot. 7 of the 224
  reference rows move (Speed, Consistency, Versatility, Disruption, Power), and no cEDH row changes:

  | Row                       | Before                  | After                   |
  | ------------------------- | ----------------------- | ----------------------- |
  | everyonesinvited (precon) | 4.5, 3.4, 5.3, 3.9, 4.0 | 4.5, 3.4, 5.0, 3.9, 3.3 |
  | Derevi (tuned)            | 8.5, 8.0, 7.0, 10, 10   | 8.5, 8.0, 7.1, 10, 10   |
  | Niv-Mizzet, Parun (tuned) | 7.7, 6.5, 8.7, 10, 10   | 7.7, 6.5, 8.0, 10, 10   |
  | Roon (tuned)              | 5.7, 6.7, 6.5, 6.7, 8.3 | 5.7, 6.7, 6.7, 6.7, 8.3 |
  | Urza (tuned)              | 9.6, 8.5, 7.1, 10, 10   | 9.6, 8.5, 7.3, 10, 10   |
  | Edgar Markov (tuned)      | 5.9, 7.8, 8.2, 4.9, 8.6 | 5.9, 7.8, 7.6, 4.9, 7.7 |
  | Phenax (tuned)            | 5.9, 6.3, 8.4, 8.4, 9.1 | 5.9, 6.3, 8.3, 8.4, 9.1 |

  Edgar Markov moves most: its Sanguine Bond, Marauding Blight-Priest and Vito lines with Exquisite Blood or
  Bloodthirsty Conqueror were counted as separate combos and are now one line with every option. (The row
  names in this table were corrected in `094`: they had been read with the wrong offset.)
  `public/data/REFERENCE_SCORES.json` and its
  `manifest.json` entry are regenerated by
  `node pipelines/reference-corpus/benchmark-baselines.mjs --update-public-data --from-fixtures`, as in
  `085`. The tiers, fingerprints, staples and mana-base baselines are unchanged.

- **On the live site:** chart the Jhoira list and open Key Pieces & Combos. The live card data holds a few cards
  the pinned fixtures lack (Memnarch, Saheeli, Filigree Master and others), so its lines can differ slightly.

## Risks and rollback

Two lines with the same kind of result whose slots happen to share cards could be folded when they are really
different combos. Requiring every slot to pair keeps that unlikely. Revert with `git revert <sha>` (code,
golden and `REFERENCE_SCORES.json` together). No stored data is involved.

## Follow-ups

- Spellbook still caps a deck at its 6 strongest lines before folding, so a deck with many variants of one
  combo could hide a different combo past the cap.

## Related

`088` (Spellbook backups), `087` (either-or rows), `076` (Versatility combo groups), `src/engine/CLAUDE.md`.

Later changes: 094, 095, 097
