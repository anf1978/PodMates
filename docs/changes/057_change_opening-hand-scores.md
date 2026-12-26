# 057: Speed and Consistency use simulated opening hands

Date: 2026-11-28

## Summary

Speed and Consistency now look at how a deck's games actually start. PodMates deals each deck 1,000
opening hands, mulligans by one standard rule and plays the first turns (056). Speed now credits the mana a
deck really spends on turns 1-4, replacing an averaged estimate that flattered slow decks. Consistency gains
a mana-base term, so a deck that often stalls (too few lands, many tapped lands, missing colours) or floods
now scores lower than one that starts smoothly. Low land counts backed by fast mana are not punished. Every
deck's scores move a little; no deck changes bracket.

## What users see

- **Speed** and **Consistency** move for most decks: on the 178 samples Speed changed for 155 (mean 0.25)
  and Consistency for 158 (mean 0.43); Spark moved for 120, by -0.3 to +0.2.
- Medians by tier (precons / tuned / cEDH): Speed 4.7 → 4.5 / 7.1 → 7.5 / 9.5 → 9.55; Consistency 4.9 → 5.0
  / 7.0 → 7.2 / 6.95 → 7.5; Spark 4.45 → 4.4 / 8.1 → 8.2 / 8.95 → 9.05.
- Biggest Consistency drops are clunky precons: Everyone's Invited 4.9 → 3.4, Nature of the Beast 4.2 → 2.7,
  Subjective Reality 4.7 → 3.2, Adaptive Enchantment 4.5 → 3.0, Nature's Vengeance 3.8 → 2.3. Biggest
  Speed drops: Painbow 4.3 → 3.3, Lands' Wrath 4.2 → 3.4, Entropic Uprising 4.6 → 3.8, the tuned Omnath
  6.4 → 5.4 and Korvold 9.4 → 8.2. Biggest rises: Magda and Tivit Speed +0.6; Adeline and Sisay
  Consistency +0.8.
- Brackets: no deck changes. "Could function at a cEDH level": no deck changes. Spirit band: 7 samples
  change (Purphoros Focused → Tuned; Mirror Mastery, Mind Seize, Nature of the Beast, Arcane Wizardry
  Focused → Core; Family Matters, Scions and Spellcraft Core → Focused).
- Percentiles follow the re-scored reference set. Against the cEDH tier, Consistency 7.0 now beats 20% of
  the lists (was 57%) and Speed 9.0 beats 3% (was 20%), because cEDH Consistency rose most. Overall axis
  percentiles move by up to 12 points.
- The Speed and Consistency explainers say how the simulation is used, state the keep rule, and show the
  deck's own figures: mana spent on turns 1-4 and commander by turn 4 (Speed); working start, flood, kept
  seven, stalls and colours (Consistency). The Mana Curve panel no longer says it feeds Speed.

## How it works

- `analyzeDeck` runs `simulateOpeningHands` (its library, commanders and colour identity) and stores
  `agg.openingHand` (`OpeningHandStats`, null for a deck under 40 library cards).
- `axes/speed.ts`: the curve bonus is now `(mean mana spent on turns 1-4 - 8.5) x 0.3`, from -0.6 to +1.0
  (`SPEED_SPENT_BASELINE`; the precon median is 8.4, the cEDH median 11.9). Without a simulation it keeps
  the old expected-mana bonus.
- `axes/consistency.ts`: new `reliabilityPts = (working start - flood - 0.70) x 5`, from -1.5 to +0.75
  (`CONSISTENCY_RELIABILITY_BASELINE`; precon median 0.71, tuned 0.81, cEDH 0.82). Zero without a
  simulation.
- Simulator (056) changes: 1,000 games per deck (was 2,000: 19 ms instead of 50 ms per deck, since the
  saved-deck tables analyse every saved deck); colour masks instead of strings in the payment loop (identical
  results, checked over all 228 decks). The baselines hold at 1,000 games (medians within 0.06 mana and
  0.006).
- Explainers: `explainer-text.ts` (Speed, Consistency), `panels/mana-curve.ts`, new
  `explainers/opening-hand.ts` (the per-deck line) and `ContribAgg.openingHand`.
- `public/data/REFERENCE_SCORES.json` regenerated (`benchmark-baselines.mjs --update-public-data
--from-fixtures`); tiers, fingerprints and the staples/mana-base baselines unchanged.
- Fits re-checked, thresholds unchanged: Spirit bands 136 of 168 precons Core and none Tuned, 35 of 36
  tuned and all 20 cEDH Tuned; cEDH-capable 19 of 20 cEDH, 11 of 36 tuned, 0 precons.
- `tests/golden/harness.test.ts` yields between decks and allows 60 s: two library passes with the
  simulation take about 12 s locally.
- No Firestore or stored-data changes; `agg` is not saved anywhere.

## Testing

- New `src/engine/axes/opening-hand-terms.test.ts`: each term is neutral at its baseline, scales and caps as
  stated, and is neutral (Consistency) or falls back (Speed) without a simulation.
  `explainers/opening-hand.test.ts` checks the per-deck lines. Simulator tests updated for colour masks.
- Golden updated with `npm run golden:update` (authorised: the owner asked for this change):

```
tests/golden/__snapshots__/engine.golden.test.ts.snap | 6330 ++++++-
```

Every sample gains `analysis.openingHand` (178 additions) and most `axes.speed` / `axes.consistency` values
change, for example:

```diff
-    "consistency": 3.9,
+    "consistency": 3.3,
-    "speed": 4.8,
+    "speed": 4.5,
```

No other analysis field changes. Calibration impact: Speed and Consistency as above; Versatility,
Disruption and Power Level unchanged; Spark through the two axes; brackets unchanged; centrality unchanged.

- `npm run check`.
- On the live site: chart a precon with many tapped lands (Try a Deck → Draconic Domination) and open
  Consistency's "How was this built?": it shows a working start in about 40% of games. Then chart a cEDH list;
  its Speed explainer shows about 12 mana spent over turns 1-4.

## Risks and rollback

Analysing a deck takes about 20 ms longer, more on slow phones; the saved-deck tables analyse each saved deck
once. If scores look wrong, `git revert` this commit and push: that restores the old Speed and
Consistency, the old reference scores and the golden snapshot.

## Follow-ups

- The default impact cards were fitted on the October lists (055); re-fit next (058).
- The simulator does not model early card draw, cost reducers, opponents or the commander tax.

## Related

`056` (the simulator and study), `055` (the re-scorable reference set).

Later changes: 125, 127, 129
