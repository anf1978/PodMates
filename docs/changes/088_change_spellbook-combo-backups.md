# 088: Spellbook combos keep their backup pieces

Date: 2026-12-06

## Summary

Many decks can finish the same combo with more than one card: Najeela with Faeburrow Elder, Derevi, Selvala
or Bear Umbra. PodMates found all of those Commander Spellbook lines, but showed one and dropped the rest so
they couldn't inflate the scores. The backups were invisible, and they didn't make the combo count as any more
reliable. Now each backup is listed in the slot it can fill, and it adds a little to the line's reliability,
as backups on PodMates' own curated combos already did. Backups make the plan more likely to come together,
alongside the deck's tutors and card draw.

## What users see

- **Key Pieces & Combos:** a Spellbook line with backups gets the `087` row, for example "Also in your deck in
  place of Faeburrow Elder: Bear Umbra, Derevi, Empyrial Tactician, Selvala, Heart of the Wilds". The pictures
  show the main line.
- The bracket reasoning and Win Condition show the backups as "Faeburrow Elder / Bear Umbra / …", like curated
  lines.
- Scores: a line's reliability rises by 0.15 per backup, at most 0.3, scaled like the rest of a Spellbook line
  (half for a game-warping line). Power's combo term and Versatility's combo groups read reliability, so decks
  with backups gain a little. The number of lines scored (6) and the "N more lines also match" count do not change.

## How it works

- `src/engine/analyze-combos.ts`: the Spellbook selection now scans every matched line instead of stopping at
  the sixth. A line that near-duplicates a chosen one (same outcome label, all cards shared but one) is still not
  scored on its own. When it has the same number of cards and swaps exactly one, the swapped-in card becomes a
  backup in that slot of the chosen line. The line's `cards` slots read `"Main / Backup …"`, `redundancy`
  counts the backups, and `reliability` adds `min(redundancy × 0.15, 0.3) × weight`.
- Near-duplicates of other sizes are dropped as before. `matchedNames` is still the main line, one card per
  slot.
- No data changes.

## Testing

- New `tests/golden/combo-backups.test.ts` (pinned fixtures): Najeela + Faeburrow Elder with Derevi and Bear
  Umbra in the deck becomes one line whose second slot holds all three. Three backups add the capped +0.15 to a
  game-warping line.
- Golden: 8 of 178 sample decks change (`.snap`: 51 insertions, 51 deletions). Every change is a Spellbook line
  gaining a real one-card backup and its reliability:

```diff
 lumra        + "Tireless Provisioner / Lotus Cobra / Nissa, Resurgent Animist"   redundancy 0 → 2   versatility 6.8 → 6.9
 goblinstorm  + "Goblin Warchief / Goblin Chieftain / Howlsquad Heavy"            redundancy 0 → 2   power 3.4 → 3.6, versatility 6.7 → 6.8
 everyonesinvited + "Maskwood Nexus / Arcane Adaptation / Rukarumel, Biologist", "The World Tree / Realmbreaker, the Invasion Tree"
                                                                                  redundancy 0 → 3   power 3.8 → 4.0, versatility 5.2 → 5.3
 jumpscare    + "Whisperwood Elemental / Sakura-Tribe Elder"                      power 4.8 → 4.9, versatility 5.4 → 5.5
 grandarbiter + "Mystical Tutor / Windfall"                                       power 9.4 → 9.5, versatility 6.0 → 6.1
 purphoros    + "Goblin Warchief / Howlsquad Heavy"                               power 3.9 → 4.0
 korvold      + "Bootleggers' Stash / Old Gnawbone", "Blood Artist / Zulaport Cutthroat"   reliability only
 creativeenergy + "Satya, Aetherflux Genius / Stone Idol Generator"               reliability only
```

- **Calibration.** `public/data/REFERENCE_SCORES.json` was regenerated with
  `node pipelines/reference-corpus/benchmark-baselines.mjs --update-public-data --from-fixtures`. 14 of 224 rows
  move: 6 samples, 7 tuned (Korvold, Chatterfang, Niv-Mizzet Parun, Krenko, Edgar Markov, Tatyova, Omnath) and
  one cEDH (Winota). Every move is +0.1 to +0.3 Versatility and/or +0.1 to +0.2 Power. Command Spark changes in
  five rows by +0.1, and none crosses the cEDH-capable (8.0), Tuned (6.0) or Focused (5.0) thresholds. No
  bracket field changes.
- The reported Sisay deck (live data): Najeela's line shows Faeburrow Elder / Bear Umbra / Derevi / Selvala,
  and the Emiel line shows Derevi / Lightning Greaves and Faeburrow Elder / Bloom Tender. Their reliability
  rises from 0.88 to 1.02. Its five scores do not change: Power's combo term is already at its cap, and
  Versatility credits the group's best line (Najeela + Sword of Feast and Famine).
- `npm run check` passes.

## Risks and rollback

Spellbook labels decide what counts as the same outcome, so two lines with the same label but a different real
effect could be merged. That risk is the same as the existing near-duplicate rule. Revert with
`git revert <sha>` (code, golden and `REFERENCE_SCORES.json` together).

## Follow-ups

None.

## Related

`087` (the either-or row this reuses), `085`, `076` (Versatility combo groups).

Later changes: 092, 095, 097
