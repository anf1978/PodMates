# 085: Infinite creature loops count as a win when the deck holds the payoff

Date: 2026-12-05

## Summary

Kiki-Jiki + Felidar Guardian makes endless hasty tokens. On its own that "wins nothing", so PodMates listed it
only as a two-card loop for the bracket. But a deck running it usually also runs the card that ends the game
with it: Impact Tremors, Purphoros, Warleader's Call, Molten Gatekeeper, Terror of the Peaks and the like.
Commander Spellbook does not list those three-card lines, so PodMates missed them. PodMates now reads the deck's
own cards for a "whenever a creature enters / dies, damage or life loss" payoff and, when one is there, lists
and scores the three-card line that wins.

## What users see

- **Key Pieces & Combos** shows a new **Wins** line, for example _Kiki-Jiki + Felidar Guardian + Impact Tremors
  / Molten Gatekeeper / Purphoros / Terror of the Peaks / Warleader's Call / Weftstalker Ardent: infinite damage
  as each creature enters_. The bare loop is still listed under "Two-card infinite loops".
- The Kiki-Jiki + Felidar Guardian (or Restoration Angel) line has its own step-by-step "How it works" text.
  The Combos footer says these lines are listed.
- The new line feeds the Win Condition, Power Level and Versatility like any other win combo. It has three
  cards, so it never changes the bracket on its own: the two-card loop keeps the Bracket 3 floor and the
  two-card Bracket 4 rule is unchanged.
- The reported Tana + Tymna deck (pinned fixtures): Power **4.5 → 6.2**, Versatility **6.0 → 6.2**. Speed,
  Consistency and Disruption are unchanged.

## How it works

- `src/engine/combo-payoffs.ts` (new): `detectLoopPayoffs()` runs in `detectDeckCombos()` after the curated
  and Spellbook lines. It collects the deck's infinite creature loops from three places: detected lines
  whose result needs a payoff, Spellbook two-card value loops (`agg.infiniteLoopTwoCard`) and the curated
  `CREATURE_LOOPS`. A loop qualifies when its result says creatures keep entering ("creature tokens",
  "creature ETB", "tokens with haste") or dying ("death triggers"). A token loop whose piece sacrifices its
  tokens at the end step (Kiki-Jiki) also counts as dying.
- `isCreaturePayoff()` reads rules text: "Whenever [X or] a/another creature [or artifact] [you control]
  enters / dies," followed by fixed damage or life loss to an opponent or any target. Damage equal to the
  creature's power counts only when every creature in the loop has power 1 or more. "Nontoken" triggers and
  payoffs that cost mana each time (Mentor of the Meek) are left out.
- One line per loop. The deck's enter payoffs come first, and its death payoffs are used only if it has no
  enter payoff. Loops sharing a card are one plan and get one line, at most `PAYOFF_MAX_LINES` (3) per deck.
  A payoff that a detected Spellbook line already pairs with the loop is skipped. Every payoff in the deck
  is listed in one slot. Reliability matches a curated combo: 1.0, +0.5 with a commander piece, +0.15 for
  each extra payoff (capped at 0.3), plus the deck's tutor, draw and protection support. `source: "payoff"`
  marks these lines.
- `src/data/combos.ts`: new `CREATURE_LOOPS`, holding Kiki-Jiki with Felidar Guardian, Restoration Angel,
  Pestermite, Deceiver Exarch, Zealous Conscripts or Village Bell-Ringer, and Restoration Angel + Felidar
  Guardian. They feed only this step and are never scored alone, which keeps the house rule that a bare
  two-card value loop only sets the Bracket 3 floor.
- `src/engine/types.ts`: `ComboDetail.source` may be `"payoff"`.
- `src/features/deck-chart/key-pieces/combo-steps.ts` and `combos-view.ts`: the step text and footer sentence.
- No data changes.

## Testing

- New `tests/golden/combo-payoffs.test.ts` (pinned fixtures): each payoff card is recognised from its text.
  Terror of the Peaks needs power. The death payoffs are Cauldron of Essence and Blood Artist, and Mentor of
  the Meek is left out. Kiki-Jiki + Felidar + three enter payoffs makes one three-card winning line.
  Cauldron of Essence alone makes the end-step drain line. With both kinds the deck gets one line, and with
  no payoff it gets none while the loop stays in `infiniteLoopTwoCard`.
- Golden baseline before editing: 179/179 passed. After `npm run golden:update`, 2 of 178 sample decks changed:

```
 .../__snapshots__/engine.golden.test.ts.snap       | 75 ++++++++++++++++++++--
 1 file changed, 68 insertions(+), 7 deletions(-)
```

```diff
 cmd2026-blightcurse
-    "detectedComboDetails": [],
+    "detectedComboDetails": [{ "cards": ["Hapatra, Vizier of Poisons", "Blowfly Infestation", "Grave Venerations"],
+      "outcome": "infinite life loss as each creature dies", "pieceCount": 3, "reliability": 1.3,
+      "source": "payoff", "winsAlone": true, ... }],
-    "powerLevel": 2.4,
-    "speed": 5.2,
-    "versatility": 6.4
+    "powerLevel": 3.6,
+    "speed": 5.4,
+    "versatility": 5.8
 korvold
+      { "cards": ["Pitiless Plunderer", "Ashnod's Altar", "Reassembling Skeleton", "Blood Artist / Zulaport Cutthroat"],
+        "outcome": "infinite life loss as each creature dies", "pieceCount": 4, "reliability": 1.71,
+        "source": "payoff", "winsAlone": true, ... }
-    "versatility": 6.6
+    "versatility": 6.7
```

- **Justification.** Both new lines are real wins. Hapatra + Blowfly Infestation is Spellbook's infinite death
  loop, and Grave Venerations drains each opponent on every death. The curated Plunderer + Altar + Skeleton
  loop drains through Blood Artist or Zulaport Cutthroat. Blightcurse's Power rises because the deck now has
  a win combo. Its Speed rises because the Win Condition is now specific. Its Versatility falls because a deck
  with a combo loses the free "can attack" path (076), and Grave Venerations is now claimed by the combo.
  Korvold's Versatility gains a little from a second combo group.
- **Calibration.** No other sample deck changes. No bracket, Spark band, cEDH flag or centrality field
  changes in the snapshot. No tuned or cEDH reference list holds Kiki-Jiki and Felidar Guardian together.
  The reference set (`REFERENCE_SCORES`, 224 rows of Speed, Consistency, Versatility, Disruption, Power) moves
  in 5 rows, all of them decks with a death loop and a Blood Artist-style drain. No cEDH row changes:

  | Row                  | Before                  | After                   |
  | -------------------- | ----------------------- | ----------------------- |
  | korvold (sample)     | 8.2, 7.7, 6.6, 4.4, 9.2 | 8.2, 7.7, 6.7, 4.4, 9.2 |
  | blightcurse (precon) | 5.2, 4.5, 6.4, 6.6, 2.4 | 5.4, 4.5, 5.8, 6.6, 3.6 |
  | teysa (tuned)        | 8.3, 8.5, 8.0, 7.1, 9.3 | 8.3, 8.5, 8.2, 7.1, 9.8 |
  | meren (tuned)        | 9.6, 7.7, 7.7, 6.6, 7.3 | 9.6, 7.7, 6.9, 6.6, 8.5 |
  | sidisi (tuned)       | 7.3, 7.1, 7.0, 8.3, 9.6 | 7.3, 7.1, 7.2, 8.3, 9.6 |

  `public/data/REFERENCE_SCORES.json` (and its `manifest.json` entry) is regenerated by
  `node pipelines/reference-corpus/benchmark-baselines.mjs --update-public-data --from-fixtures`, as in
  `076`/`077`; only the five rows above change. `npm run check` passes (118 files, 1,035 tests).

- **On the live site:** paste a deck with Kiki-Jiki, Felidar Guardian and Impact Tremors, chart it and open
  Key Pieces & Combos. The Wins line lists the payoff.

## Risks and rollback

The rules-text match could read a payoff that needs a condition the loop does not meet, and over-credit a
deck by one win line. The power-equal-damage check and the "nontoken" and mana-cost exclusions cover the
known cases. Revert with `git revert <sha>` (code, golden and `REFERENCE_SCORES.json` together). No stored data is involved.

## Follow-ups

- Draw payoffs (Mentor of the Meek with an infinite-mana loop) and sacrifice-outlet chains (Umbral Collar
  Zealot + Cauldron of Essence) are not counted.
- Whether a two-card loop with its payoff already in the deck should count as a two-card win for Bracket 4
  is an owner decision. It is unchanged here.

## Related

`005` (Deck Chart, Key Pieces & Combos), `076` (Versatility win paths and combo groups), `src/engine/CLAUDE.md`.

Later changes: 086, 090, 109
