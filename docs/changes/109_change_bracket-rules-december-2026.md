# 109: Brackets follow Wizards' December 2026 rules

Date: 2026-12-15

## Summary

Wizards changed the Commander Brackets on December 14, 2026: new names (Exhibition, Battlecruiser, Clash,
High-Power, Unlimited), a new limit on Permanent Fast Mana Game Changers, no two-card combos at all below
Bracket 4, a six-Game-Changer cap for Bracket 4, and a Bracket 5 that any deck reaches by its cards (mass land
denial, more than six Game Changers or more than three Permanent Fast Mana). The Deck Chart's Official Bracket
Signals now apply those rules and names. Where the rules leave room, PodMates' reading is recorded in ADR 0010:
the main one is that a two-card infinite loop counts as a two-card combo even when it wins nothing by itself.

## What users see

- **Deck Chart → Official Bracket Signals:** the new names ("1–2 (Exhibition / Battlecruiser)", "3 (Clash)",
  "4 (High-Power)", "5 (Unlimited)") and new reasoning lines, including which Game Changers are Permanent Fast
  Mana. Bracket 5 can now be shown. A deck with exactly one extra-turn card gets a reminder that it must not be
  recurred or looped. The "could function at a cEDH level" line is reworded, and for a deck whose cards stay
  below Bracket 5 it suggests calling it Bracket 5 if it is built to win as fast as it can.
- **Key Pieces & Combos:** every two-card combo and two-card loop says it makes the deck Bracket 4 at least;
  the turn it could be online is still shown, but no longer decides the bracket.
- **Cards you could add:** the Game Changer warning knows the new limits: a Permanent Fast Mana card in a
  Bracket 1–3 deck lifts it to Bracket 4; a 7th Game Changer or a 4th Permanent Fast Mana card goes over the
  Bracket 4 limits.
- **Public profiles:** the Bracket Spread chart uses the new names and has a Bracket 5 bar (brackets are worked
  out from each deck's list when the profile is shown, so nothing stored changes).
- The bracket explainer (ⓘ) and the tour tip describe the new rules; matchups, comparison and the decks table
  show the new names because they print the engine's label.
- Scores, Spark, Spirit Bands and centrality do not change.

## How it works

- `src/engine/brackets.ts`: `detectBracketCore` rewritten to the Dec 2026 limits, as named constants
  (`B3_MAX_GAME_CHANGERS` 3, `B4_MAX_GAME_CHANGERS` 6, `B4_MAX_FAST_MANA` 3, `B3_MAX_EXTRA_TURN_CARDS` 1). Order:
  Bracket 5 (mass land denial, >6 Game Changers, >3 Permanent Fast Mana) → 4 (>3 Game Changers, any Permanent Fast
  Mana, any bracket-relevant two-card combo or two-card loop, 2+ extra-turn cards) → 3 (any Game Changer) → 1–2.
  Game Changers are counted once each. New exports: `fastManaGameChangers()`, `bracketName()`. Removed:
  `EXTRA_TURN_B3_AT` / `EXTRA_TURN_B4_AT` (PodMates' own cut-offs, replaced by the official one). Kept:
  `earliestComboTurn`, `comboIsEarly` and `EARLY_COMBO_BY_TURN`, now only for display and for the Spirit Band's
  calibrated "slower combo line" signal in `spark.ts` (comment updated; behaviour unchanged). `detectBracket`'s
  cEDH-capable thresholds are unchanged; only its note text depends on the bracket.
- Permanent Fast Mana comes from `PERMANENT_FAST_MANA` in `src/data/game-changers.ts` (`108`).
- `src/features/deck-chart/key-pieces/combo-text.ts` (`comboBracketLine`) and `combos-view.ts` (loop text)
  mirror the engine.
- `src/features/deck-chart/interactions/sheet.ts`: `gcNote` takes the suggested card's name and the new
  `fastManaHeld` count (`BracketHeld`); `services/current-chart.ts` gains `fastManaHeld`, set by
  `results/render.ts` and passed by the Deck Chart's suggestion port.
- `src/features/profile/public-analytics.ts`: bracket order `1-2, 3, 4, 5` with labels from `bracketName()`.
- Text: `explainers/explainer-text.ts` (bracket), `tutorials/state.ts` (tour tip, same target id).
- Docs: ADR 0010 (readings of the open points), glossary (Bracket), `src/engine/CLAUDE.md`, `docs/overview.md`.
- No data changes: no Firestore paths or fields, no datasets.

## Testing

- New `src/engine/brackets.test.ts` (12 cases): names; 1–3 Game Changers → 3; any Permanent Fast Mana → 4;
  4–6 Game Changers with ≤3 fast mana → 4; >6 or >3 fast mana → 5; duplicates counted once; mass land denial →
  5; fast, slow and needs-payoff two-card combos → 4; a two-card loop → 4; 3-card and non-relevant lines → no
  effect; one extra-turn card allowed, two → 4; cEDH note stays separate.
- `report.test.ts` (slow two-card combo is Bracket 4, non-relevant line has no effect), `interactions.test.ts`
  (fast-mana and Bracket 4 cap warnings), `public-profile.test.ts` (Bracket 5 bar, new labels),
  `deck-preview.test.ts` (fixture label).
- **Golden: no output changes.** The golden snapshot covers `analyzeDeck` and the five axes, not
  `detectBracket`; `npm run golden` passed before and after (181 tests) and `git diff --stat -- tests/golden`
  is empty. No `golden:update` was run.
- Bracket movement over the 180 sample decks with the pinned fixtures (measured with the golden harness, old
  `detectBracketCore` against new; the same with the 59-card list applied):

  ```diff
  - old: 1-2: 142   3: 29   4: 9
  + new: 1-2: 142   3: 15   4: 16   5: 7
  ```

  - 3 → 4 (14 precons, all for a two-card line): one two-card win (Vampiric Bloodlust: Sanguine Bond + Blood
    Tribute); six only for two-card loops that win nothing (Power Hungry, Mystic Intellect, Draconic Rage,
    Miracle Worker, Jeskai Striker, Blight Curse); seven for lines that need a payoff (Riders of Rohan, Blast
    from the Past, Creative Energy, Family Matters, Living Energy, World Shaper, Goblin Storm).
  - 4 → 5 (7): Purphoros and Mirror Mastery (mass land denial), Grand Arbiter, Kess, Lumra, the Kinnan showcase
    and the Kenrith combo reference (more than six Game Changers and/or more than three Permanent Fast Mana).
  - No deck in Brackets 1–2 moves; none had a two-card line, since the old house rule already put those at 3+.

- Calibration impact: none on the five axes, Spark, Spirit Bands or centrality (no engine input or calibrated
  constant changed). Bracket is the only result that moves.
- Live site after deploy: chart a deck with Mana Vault and nothing else of note → "Bracket 4 (High-Power)" with
  the fast-mana line; open Try a Deck → Family Matters → "4 (High-Power)" with its Combat Celebrant + Helm of the
  Host line.

## Risks and rollback

Many precons now read Bracket 4, mostly for two-card loops and payoff-dependent lines; if the owner reads the
rules differently (ADR 0010, point 1), only `detectBracketCore` and `comboBracketLine` change. `git revert` the
commit to restore the old rules and names.

## Follow-ups

- Recalibration for the new Game Changer list (golden fixtures re-pinned to the 59 cards, Power Level and Spark
  for decks holding the new cards, refitting the default Impact cards: Tainted Pact, Mox Opal, Mox Amber and
  Gemstone Caverns are now Game Changers) is a separate `/engine-change`.
- Owner agreement on ADR 0010.

## Related

`108` (Game Changer categories), `062` and `064` (mass land denial), `085` and `098` (two-card loops and the old
Bracket 3 house rule), ADR 0010.

Later changes: 116
