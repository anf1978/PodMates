# 076: Versatility stops counting the same plan twice

Date: 2026-12-04

## Summary

Too many home-built decks scored a perfect 10 for Versatility. The score adds credit for each way a deck
can win and for each combo, but the same cards were often counted several times: a pinger Equipment counted
as a "burn" plan **and** a "Voltron" plan, Thassa's Oracle or Revel in Riches counted as an alternate win
**and** as a combo piece, and four Spellbook lines built on one Sensei's Divining Top counted as four
combos. Now each card counts toward one plan only, a "win the game" card counts as half a plan, and combos
that share a card (other than the commander) count as one engine. A plan's credit also rises on a slope
instead of jumping at a card count, so one card more or less nudges the score instead of swinging it by
1.5. A 10 is now rare: one of the 224 reference decks reaches it, against three before; precons barely
move.

## What users see

- **Versatility** falls for decks whose win plans overlapped or whose combos shared pieces, and rises a
  little for decks with a real plan just short of the old card count (the slope). In the reference set the
  tuned-deck median falls from 8.1 to 7.3 (cEDH stays 7.5); decks at 9 or more fall from 15 to 5, and
  decks at 10 from 3 to 1 (the cEDH Ob Nixilis list: three separate combo engines plus an 11-card burn
  plan). Precons: median unchanged at 6.3, highest 8.1 → 7.8; 13 of 168 move (Endless Punishment 6.3 →
  7.8 and Vampiric Bloodlust 7.1 → 7.8 rise for drain plans just under six cards).
- **Command Spark** moves with it (Versatility weighs 0.75 of 5.5). Brackets and the "could function at a
  cEDH level" note do not change on any reference deck; two precons move from the Focused to the Core
  spirit band (141 of 172 Core, was 139).
- Percentiles for every axis are re-read against the re-scored reference set.
- The Versatility explainer describes the new rules. The Win Condition panel is unchanged: it still lists
  every plan it detects at its full card count.
- The four playgroup decks that prompted this (all 10.0 before, Otharri 9.9) score, after this change and
  the tag fixes in `077` that ship with it: Otharri 9.2, Dargo + Tevesh Szat 8.9, Iron Man 8.1,
  Cmdr. Troi 6.7.

## How it works

- `src/engine/axes/versatility-paths.ts` (new):
  - `versatilityWinPaths(agg)`: combo pieces (every `matchedNames` card) are claimed first. Then the
    alternate win (half weight, `ALT_WIN_PATH_WEIGHT`), mill (4), infect (3), burn (6), Voltron (8), drain
    (6) and extra turns (3) each count only cards not already claimed, and a path with any credit claims its
    cards. Burn comes before drain, so drain's cascade from burn-to-face cards is not counted twice.
  - `pathWeight(count, min)`: 0 at half the card count (`PATH_RAMP_START`), rising in a straight line to 1
    at the count (`detectWinCondition`'s thresholds); burn 4 cards = 1/3, 5 = 2/3, 6+ = 1.
  - `versatilityPathCount(agg)`: the weights' sum; a deck without combos keeps at least 1 (combat, the
    panel's fallback), as before.
  - `comboGroupReliabilities` / `comboGroupCredit`: combos sharing a non-commander card join one group
    (union-find); each group counts its best reliability, and each further group is multiplied by 0.6
    (`COMBO_GROUP_DECAY`).
- `axes/versatility.ts`: `scoreVersatility(agg)` (the win-condition count argument is gone) uses
  `min(paths × 1.5, 3.0)` and `min(group credit × 0.7, 2.5)`. Breadth, modal, draw and sacrifice-outlet
  terms are unchanged.
- `analyze-tallies.ts` / `analyze-card.ts` / `analyze.ts`: new `agg.winPathCards` (one entry per copy for
  mill, infect, burn, drain, Voltron and extra-turn cards) and `agg.commanderNames`. The Voltron list leaves
  out protection-only Auras and Equipment (protection tag and no `+N/+N` text: Swiftfoot Boots, Lightning
  Greaves, Mithril Coat). `auraCount`/`equipmentCount` and the Win Condition panel are unchanged.
- Callers updated: `services/deck-analysis.ts`, `features/deck-chart/run-analysis.ts`,
  `features/profile/summary.ts`, `tests/golden/harness.ts`, `pipelines/reference-corpus/benchmark-baselines.mjs`.
- `features/deck-chart/explainers/explainer-text.ts`: Versatility text.
- `public/data/REFERENCE_SCORES.json` is regenerated once, in `077`'s commit, for both changes
  (`benchmark-baselines.mjs --update-public-data --from-fixtures`). This change alone moves 60 of 224 rows,
  Versatility only; tiers, fingerprints and the staples and mana-base baselines are unchanged by it.
- No Firestore or stored-data changes: axis scores are computed from the decklist whenever a deck is
  charted or listed (saved decks and profiles included), never stored, so every deck shows the new value.

## Testing

- New `src/engine/axes/versatility.test.ts`: a card counts toward one path; combo pieces don't feed another
  path; an alternate win is half a path; a deck without combos keeps its combat path; drain doesn't recount
  burn's cards; the slope (0 at half the count, 1/3 and 2/3 on the way, 1 at the count); combos sharing a
  card form one group, but sharing only the commander doesn't; the 0.6 decay; four lines of one engine score
  the same as one.
- Baseline before editing: `npm run golden` passed (179 tests). Golden updated with `npm run golden:update`
  (authorised: the owner asked for this change after reviewing four decks, then asked for the slope):

```
  .../__snapshots__/engine.golden.test.ts.snap       | 3675 +++++++++++++++++++-
  tests/golden/harness.ts                            |    2 +-
  2 files changed, 3659 insertions(+), 18 deletions(-)
```

Every sample gains `analysis.winPathCards` and `analysis.commanderNames` (178 additions, the bulk of the
diff). The only axis that changes is `axes.versatility`, on 17 samples; Speed, Consistency, Disruption and
Power Level are byte-identical:

```diff
 cmd2013-eternalbargain       versatility 6.6 -> 5.5
 cmd2017-vampiricbloodlust    versatility 7.1 -> 7.8
 cmd2020-ruthlessregiment     versatility 6.3 -> 6.5
 cmd2022-gravedanger          versatility 5.7 -> 6.5
 cmd2022-ruinouspowers        versatility 5.8 -> 6.3
 cmd2023-blastfromthepast     versatility 7.2 -> 6.4
 cmd2024-endlesspunishment    versatility 6.3 -> 7.8
 cmd2024-jumpscare            versatility 6.6 -> 5.8
 cmd2024-science              versatility 7.9 -> 6.4
 cmd2025-everyonesinvited     versatility 5.8 -> 5.6
 cmd2025-limitbreak           versatility 8.1 -> 7.4
 cmd2025-scionsandspellcraft  versatility 6.7 -> 6.8
 cmd2026-goblinstorm          versatility 7.2 -> 7.0
 grandarbiter                 versatility 8.3 -> 7.5
 kess                         versatility 8.0 -> 6.8
 korvold                      versatility 9.0 -> 6.8
 lumra                        versatility 7.4 -> 7.2
```

Why each is intended: Korvold's alternate win (Revel in Riches) is also a combo piece and its six combos
share pieces; Grand Arbiter's alternate wins are combo pieces; Kess's lone Thassa's Oracle now counts half;
the precons' single alternate-win cards (Hellkite Tyrant, Mechanized Production, Gallifrey Stands…) count
half or are combo pieces, and their overlapping burn/drain/Voltron lists no longer make two plans. The rises
are drain or burn plans of four or five cards that earned nothing before and now earn part of a path.

Calibration: Speed, Consistency, Disruption and Power Level are unchanged on every deck. Spark moves by at
most 0.75 × the Versatility change ÷ 5.5. Re-checked on all 228 decks with the pinned fixtures: brackets
identical; cEDH-capable 19 of 20 cEDH, 11 of 36 tuned, 0 precons (unchanged); spirit bands 141 of 172
precons Core (was 139), 35 of 36 tuned and all 20 cEDH Tuned (unchanged). Commander Centrality and
benchmarks don't read Versatility.

On the live site: chart any deck, open Versatility's explainer and read the new rules; a deck whose burn
and Voltron plans share cards shows a lower Versatility than before.

## Risks and rollback

Saved decks and pod members' decks show the new Versatility and Spark straight away, which players may
notice. The slope means decks with a few incidental drain or burn cards gain a little; that is the price of
removing the cliff. Undo with `git revert <sha>` (code, golden and `REFERENCE_SCORES.json` together; revert
`077` first, since it carries the regenerated reference scores).

## Follow-ups

- Breadth still counts a role covered by a single card (most decks get 2.5–3.0 of its 3.0), which keeps
  every deck at 5 or more. Requiring 3+ cards per role was offered and not taken.
- The tag errors found while reviewing (Mystic Remora as drain, Treasure makers as sacrifice outlets) are
  fixed in `077`. Villainous Wrath's drain tag is correct ("target opponent loses life").

## Related

`055` (reference set re-scored), `057`, `058` (earlier engine re-scorings); `005` (Deck Chart); `077` (tag
fixes, shipped with this).

Later changes: 077, 098, 127
