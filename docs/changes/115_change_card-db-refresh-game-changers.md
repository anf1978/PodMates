# 115: Tests and scores take in the 59-card Game Changers list

Date: 2026-12-15

## Summary

The live site has used Wizards' new Game Changers list since 2026-12-14, but PodMates' tests, its default Impact
cards and its reference set were still pinned to an older copy of the card database. The new Card Database
Fallback Refresh workflow (`114`) copied the current card database into the repository, and this change brings
everything pinned to it up to date. Four default Impact cards (Gemstone Caverns, Mox Opal, Mox Amber, Tainted
Pact) are now Game Changers, so they leave the Impact list; Griselbrand is no longer banned. Score changes are
small: one sample deck and ten tuned or cEDH reference lists move in Power Level.

## What users see

- The default Impact cards window lists 24 cards instead of 28; the four above now show as Game Changers.
- Kess's sample deck: Power Level 8.3 → 8.7 (it holds Mana Drain, now a Game Changer).
- Percentiles against the reference set shift slightly: 11 of 224 reference rows change Power Level (below).
- Brackets, Spirit Bands and the other four axes of the sample decks do not change.

## How it works

- `public/data/cards.json` and its manifest entry: taken unchanged from the **Card Database Fallback Refresh** run
  of 2026-12-15 (run 49552103401, `wip/card-db-refresh` at `80f1d95`): the `data` branch build of 2026-12-14
  23:45 UTC, checked against its published SHA-256. It replaces the November extraction and is in the column
  layout (`105`, `106`).
- `tests/golden/fixtures/cards.json`: re-pinned with `npm run golden:fixture` (full-data parity verified). Changes:
  the Game Changer flag on 12 pinned cards (on: Demonic Consultation, Tainted Pact, Displacer Kitten, Mana Drain,
  Mox Opal, Mox Amber, Entomb, Gemstone Caverns, Griselbrand; off: Biorhythm, Consecrated Sphinx, Panoptic Mirror),
  Griselbrand no longer banned, Oracle text updates on Slagwurm Armor and B'Elanna Torres, Scrapper, Ring of Unity
  added and four cards no deck needs dropped. A full re-pin also reorders the pinned cards.
- `src/data/impact-defaults.ts`: refit with `node pipelines/reference-corpus/impact-cards.mjs`: the old 28 minus
  the four new Game Changers, nothing added. `impact-cards.test.mjs` now uses City of Traitors as its fast-mana
  land example and checks that Gemstone Caverns is left out.
- `public/data/REFERENCE_SCORES.json` (+ manifest): rebuilt with
  `node pipelines/reference-corpus/benchmark-baselines.mjs --update-public-data --from-fixtures`.
- `src/shared/mana-production.test.ts`: digest re-pinned (see Testing). `src/engine/axes/power-level.test.ts` uses
  Pact of Negation (still a default) instead of Mox Opal. `tests/e2e/impact.spec.ts` adds City of Traitors
  instead of Gemstone Caverns to show an Impact card in the deck (colourless, so the Naya Uril list stays legal).
- `src/engine/CLAUDE.md`: calibration notes updated. The `111` rule (a default Impact card that is a Game Changer
  scores only as a Game Changer) stays as a safeguard; after this refit no default is a Game Changer.
- No Firestore changes.

## Testing

`npm run golden:update` (authorised: the owner asked for the refresh): four snapshots.

```
 tests/golden/__snapshots__/engine.golden.test.ts.snap | 17 ++++++++++++-----
 tests/golden/fixtures/cards.json                      |  2 +-
```

```diff
 grandarbiter  gameChangers: - Consecrated Sphinx  + Mana Drain
 kess          gameChangers: + Mana Drain
-    "powerLevel": 8.3,
+    "powerLevel": 8.7,
 showcase-kenrith-combo-reference  gameChangers: + Demonic Consultation, Tainted Pact, Mana Drain, Gemstone Caverns
 showcase-kinnan-siege-2026        gameChangers: - Consecrated Sphinx  + Mox Amber, Mox Opal, Gemstone Caverns
```

Reference set (Power Level only; Speed, Consistency, Versatility and Disruption unchanged): row 4 (Kess) 8.3 →
8.7; and ten tuned or cEDH rows: 7.1 → 7.6, 8.5 → 9.0, 8.3 → 9.6, 8.8 → 9.2, 9.8 → 9.3, 7.4 → 7.9, 9.4 → 9.8, 9.1 →
9.5, 9.6 → 10, 6.5 → 6.7. Most rise because their new Game Changers (0.44 each) replace the smaller Impact credit
(0.25); the one fall (9.8 → 9.3) is the tuned Phelddagrif list, which loses Consecrated Sphinx from its Game
Changers (10 → 9) and holds no Impact cards.

Calibration check over all 230 sample and reference decks, before and after: Spirit Bands unchanged everywhere
(samples 141 Core, 32 Focused, 7 Tuned; every tuned and cEDH list Tuned). cEDH-capable flag: 18/20 cEDH lists
(unchanged), 12/30 tuned lists (Muldrotha gains it, Phelddagrif loses it; count unchanged), no precon. Brackets:
three tuned lists (Veyran, Phenax, Light-Paws) read Bracket 5 instead of 4 (more than six Game Changers); no sample
deck's bracket changes.

`mana-production.test.ts`: all 9,375 cards present in both the old and new fixtures with unchanged text give
identical results; the digest of the first 7,621 changes only because the full re-pin reorders and updates the
pinned cards, so it was re-pinned (`3e0dfb8f…`). `npm run check`.

On the live site: open any deck's Impact cards window; the list has 24 cards and no Gemstone Caverns or Mox Opal.

## Risks and rollback

Small Power Level and percentile movement. `git revert` the commit restores the old card copy, fixtures, Impact
list and reference scores together (the tests pin them to each other).

## Follow-ups

None.

## Related

`058`, `111` (Impact cards), `108`, `109` (Game Changers and brackets), `114` (the refresh workflow), `105`, `106`.
