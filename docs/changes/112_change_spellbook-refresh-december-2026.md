# 112: Commander Spellbook data refreshed (December 2026)

Date: 2026-12-15

## Summary

PodMates' copy of the Commander Spellbook combo database was last rebuilt in November. This takes in a fresh
build made today from the current pipeline, so combo lists include Spellbook's latest corrections and new combos.
No deck's scores change; a few combo descriptions, one-card-away suggestions and one precon's bracket do.

## What users see

- Key Pieces & Combos: in 29 of the 180 sample decks the one-card-away list is re-ranked or shows different
  missing cards, a few combo outcomes are worded differently (for example Bedecked Brokers: "Infinitely large
  creatures you control until end of turn"), and some two-card lines list their cards in a different order.
- Draconic Rage (2021 precon) loses its two "Vrondiss, Rage of Ancients" infinite-death-trigger loops, which are
  no longer in Spellbook's data, so its bracket goes from 4 (High-Power) back to 1–2.
- Speed, Consistency, Versatility, Disruption, Power Level, Spark and Spirit Bands of the sample decks do not
  change.

## How it works

- `public/data/SPELLBOOK_SNAPSHOT_B64.json` and its manifest entry: taken unchanged from the **Spellbook Snapshot
  Build** run of 2026-12-15 (Actions run 49540659120, built from `main` at `cd1c4fa`, pushed to
  `wip/spellbook-refresh` as `eb82f67`). The run's text reports under `reports/` were left out, as before.
- `tests/golden/fixtures/cards.json` and `spellbook.json`: re-pinned with
  `node tests/golden/generate-fixture.mjs --add public/data/cards.json` (pinned cards kept exactly as pinned;
  7,009 Spellbook rows for 230 decks; full-data parity verified).
- `public/data/REFERENCE_SCORES.json` (+ manifest): rebuilt with
  `node pipelines/reference-corpus/benchmark-baselines.mjs --update-public-data --from-fixtures`.
- `docs/todo.md`: open item 1 (take in the Spellbook refresh) removed.
- No code or Firestore changes.

## Testing

`npm run golden:update` (authorised by the owner's open-items list, which asks for this refresh): 29 snapshots.

```
 .../__snapshots__/engine.golden.test.ts.snap       | 361 +++++++++++----------
 tests/golden/fixtures/cards.json                   |   2 +-
 tests/golden/fixtures/spellbook.json               |   2 +-
```

Changed fields: `comboNear` ranks, missing cards and best lines (`rank` 37, `missing` 36, `best` 24, `mv` 26
lines), Spellbook `outcome` text (31 lines), card order inside two-card lines, and Draconic Rage's
`infiniteLoopTwoCard` (both loops removed). No `speed`, `consistency`, `versatility`, `disruption` or `powerLevel`
value changes in any snapshot.

Reference set: one of 224 rows changes, the tuned Tatyova list (Power Level 10 → 9.4; Disruption stays 10).
Brackets and Spirit Band signal counts were compared for all 229 sample and reference decks before and after: only
Draconic Rage's bracket moves (4 → 1–2) and no signal count changes. The cEDH lists the cEDH-capable flag is
fitted on are unchanged.

Budget: `npm run build && npm run budget`: code 486,669 and total 3,206,831 of 3,500,000 gzip bytes (the snapshot
grows about 7 KB gzip). `npm run check`.

On the live site: Try a Deck → Draconic Rage → Bracket "1–2 (Exhibition / Battlecruiser)", and Key Pieces shows no
Vrondiss loops.

## Risks and rollback

Spellbook's own data can be wrong; a combo it removed or added shows up as a changed combo line. `git revert` the
commit restores the November snapshot, fixtures and reference scores together.

## Follow-ups

None.

## Related

`088`, `096`–`099` (Spellbook combo handling), `109` (two-card loops and brackets).
