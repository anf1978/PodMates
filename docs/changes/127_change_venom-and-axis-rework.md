# 127: Venom, and scores that keep strong decks apart

Date: 2026-12-26

## Summary

Disruption is now called **Venom**: how potent is your deck's venom? All five axes were also re-scaled together,
because strong decks ran into ceilings (all 20 cEDH lists had Power Level 10.0, and 28 of 58 tuned and cEDH decks had
Disruption 10.0) while precons shared a Power Level band about one point wide. Every deck's scores move; no bracket does.

## What users see

- "Venom" wherever the site said "Disruption": radar, decks table, profiles, comparison, tour, Mana Maelstrom.
- No reference deck scores 10 on any axis. Strong decks that all read 10 now differ.
- Median scores over the 230 study decks (every Try a Deck sample plus the reference lists), before → after:

| Decks         | Speed     | Consistency | Versatility | Venom      | Power      | Spark     |
| ------------- | --------- | ----------- | ----------- | ---------- | ---------- | --------- |
| Precons (172) | 4.5 → 4.5 | 5.0 → 5.0   | 6.1 → 5.7   | 5.4 → 4.9  | 2.3 → 2.8  | 4.4 → 4.3 |
| Tuned (38)    | 7.7 → 7.8 | 7.6 → 7.3   | 7.2 → 7.0   | 9.0 → 8.2  | 9.5 → 8.2  | 8.3 → 7.6 |
| cEDH (20)     | 9.6 → 9.1 | 7.5 → 8.0   | 7.5 → 7.2   | 10.0 → 9.4 | 10.0 → 9.6 | 9.1 → 8.8 |

Spark moves by at most 0.5 for a precon and 0.9 for any deck.

## How it works

- `axes/shared.ts`: `softCap()` replaces most hard caps, so each further card adds less but never nothing;
  `axisScore()` eases everything above 8 towards 10.
- **Venom** (`axes/disruption.ts`) counts only cards that act on opponents (`actsOnOpponents()` in `analyze-card.ts`,
  tallied as `venomFree` / `venomCheap` / `venomExpensive`). Swiftfoot Boots and Flawless Maneuver used to count;
  Consistency already credits protection.
- **Power Level** drops its Game Changer cap, stretches its low end (`powerCurve()`) and credits engine density above
  0.30 (the typical precon) instead of 0.35.
- **Versatility** counts jobs beyond the seven every deck covers.
- Cut-offs refitted: the cEDH-level note needs Power Level 9.0 (was 9.5) and now marks 19 of 20 cEDH lists and 8 of 38
  tuned decks (was 18 and 15), still no precon; the "Blorbo" table feel needs Power Level 3.9 or less (was 3), which
  the same number of precons meet (152). Spirit Band thresholds are unchanged: 142 precons Core (was 141), 30 Focused.
- Spark's formula and weights are unchanged. The stored and internal key is still `disruption`; no saved data changes.
- `public/data/REFERENCE_SCORES.json` was rebuilt by `benchmark-baselines.mjs --update-public-data --from-fixtures`.

## Testing

- New `src/engine/axes/axis-rework.test.ts`. `opening-hand-terms.test.ts` now measures the mana-base term against the
  neutral score; the term itself is unchanged.
- Golden: every sample deck's snapshot changes, only in the five axis scores and the three new
  tallies. Brackets were compared for all 230 decks: none changes. Examples (Speed, Consistency, Versatility, Venom, Power, Spark):

```diff
-Symbiotic Swarm    4.0 3.4 5.8  3.7  2.5  3.7
+Symbiotic Swarm    3.8 3.7 5.4  3.6  2.6  3.6
-Kaalia of the Vast 6.5 7.4 6.5 10.0  9.1  8.3
+Kaalia of the Vast 6.5 7.3 6.2  8.6  8.0  7.6
-Ishai / Rograkh    9.7 7.3 7.4 10.0 10.0  9.2
+Ishai / Rograkh    9.1 7.5 7.0  9.5  9.7  8.8
```

- Live: chart a precon and a cEDH list; the radar says Venom and neither reads 10.

## Risks and rollback

Numbers people remember for their decks change, tuned decks most. `git revert` restores the old scores.

## Follow-ups

- `ARCHETYPE_SPARK_OFFSET` and the expected Spark ranges in `commander-tiers.ts` were not refitted.
- The caps and curves were fitted by hand to the reference decks, not to game results.

## Related

`055` (reference set), `057` (opening hands), `058` (impact cards), `076` (Versatility), `126` (Stress Test).

Later changes: 128, 129
