# src/engine: deck analysis (pure)

`analyzeDeck()` and everything it calls: classification, combos, mana, the five axes, Command Spark, brackets, table feel,
win condition, commander win rates and centrality. Import from `index.ts`, the public surface. Curated tables
(`HARD_COMBOS`, `CREATURE_LOOPS`, `SOFT_SYNERGIES`, `GAME_CHANGER_REASONS`, `DEFAULT_IMPACT_CARDS`…) are in `src/data/`.

**Any intended change to a score or an analysis goes through `/engine-change`.** Scores are calibrated against a reference set,
so a change to a pattern, weight, threshold or curated table moves every deck. Never as a side effect.

## Where things are

| Files                                                                      | What they do                                                                                                                                                              |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `analyze.ts`, `analyze-card.ts`, `analyze-combos.ts`, `analyze-tallies.ts` | The analysis: per card, then combos, then totals                                                                                                                          |
| `classify.ts`, `patterns.ts`, `venom.ts`, `mana.ts`                        | What a card does. `venom.ts` finds the harm the other tags miss: damage, theft, bounce, goad, graveyard hate (128)                                                        |
| `axes/`                                                                    | Speed, Consistency, Versatility (with `versatility-paths.ts`), Venom, Power Level                                                                                         |
| `spark.ts`, `reference.ts`, `benchmarks.ts`                                | Command Spark and Spirit band; percentiles and tiers; closest precon, staples and mana-base checks                                                                        |
| `combos.ts`                                                                | Curated and Spellbook combos, near misses, and "any Persist creature" pieces filled with the deck's cards (097)                                                           |
| `combo-payoffs.ts`, `combo-mana-sinks.ts`                                  | An infinite creature loop, or infinite mana, plus a payoff in the deck becomes a win line (085, 090, 094)                                                                 |
| `combo-setup-needs.ts`, `combo-fold.ts`, `combo-outcomes.ts`               | "You have a way to gain life" needs (099); variants of one combo folded into one line (092, 095); kinds of result                                                         |
| `brackets.ts`, `extra-turns.ts`, `extra-turn-text.ts`                      | Bracket signals; whether extra turns can chain (116, 117); which cards give their controller one (118)                                                                    |
| `commanders.ts`, `partner-pair.ts`                                         | The commander of a list that names none (149), and the second of a list that names one (125)                                                                              |
| `centrality*.ts`, `commander-ability.ts`, `commander-tiers.ts`             | How much a deck leans on its commander; Playgroup.gg win rates and the Spark they suggest                                                                                 |
| `answers.ts`, `matchup/commander-reliance.ts`                              | The Stress test panel: problems the deck cannot answer, turns lost without its commander (126)                                                                            |
| `opening-hand/`                                                            | Seeded opening hands and first turns; Speed and Consistency read them (057)                                                                                               |
| `matchup/`                                                                 | Two decks against each other (Matchup lab). `powers.ts` reads what card text does to the race; `win-speed.ts` measures the average winning turn, which Speed scores (129) |
| `win-condition.ts`, `table-feel.ts`, `synergy.ts`, `legality.ts`           | The panels of the same names                                                                                                                                              |

## Purity rules

- No DOM, network, storage or page globals, and no module-level mutable state: top-level bindings are `const` (lint).
- Imports: own files, `src/cards`, `src/data` (not the dataset loader) and `src/shared`. Lint checks this only for the top
  folder and `axes/`, so check your own imports in `matchup/` and `opening-hand/`.
- Everything besides the deck arrives through an `EngineContext`: the card database, the Spellbook index (`null` means curated
  combos only) and commander win rates. Make one with `createEngineContext()`; caches live on it. The page's is
  `pageContext()` in `src/services/card-data.ts`. `reference.ts` and `benchmarks.ts` take their datasets as arguments.
- Never change an input. `tests/golden/harness.test.ts` runs every sample again with frozen inputs, in reverse order, and wants
  the same results.

## Golden tests

`tests/golden/` analyses every Try a Deck sample with pinned cards, Spellbook data and win rates (never the live weekly data)
and compares the full analysis and all five axis scores with a snapshot. The bracket and the cEDH note are not in it.

- A refactor leaves the snapshot byte-identical. Never update it to make a refactor pass.
- An intended change needs a focused test, `npm run golden:update` and the reviewed diff explained in its change doc.
- `npm run golden:fixture` re-pins the fixtures from local data; only deliberately.
- The committed reference set, precon benchmarks and default impact cards come from the engine too. Their tests in
  `pipelines/reference-corpus/` fail when an engine change makes them stale. Refit them on purpose, never quietly.

## What is calibrated

The fitted numbers sit beside the code with a comment on how they were chosen; the results of each fit are in its change doc.

- **Spirit bands** (`spark.ts`): Spark together with the number of tool signals. Precons should land in Core or Focused, tuned
  and cEDH decks in Tuned.
- **"Could function at a cEDH level"** (`brackets.ts`, `CEDH_CAPABLE_…`): should mark nearly every cEDH list and no precon. It
  is separate from Bracket 5.
- **Opening hands:** the seed, number of games, keep rule and play pattern are all part of the calibration. Every deck uses
  the same seed. Speed's early-spending term and Consistency's reliability term are centred on a typical precon.
- **Win speed:** the same goes for its simulated games.
- **Power Level:** Game Changers alone must not fill the axis.
- **Versatility** (076): a card counts toward one win path, an alternate win is half a path, a plan's credit rises with its
  card count, and combos that share a card other than the commander are one group. Only a combo that wins by itself replaces
  the one-path attack floor (098).
- **Expected Spark by win-rate tier** (`commander-tiers.ts`): the band is wide on purpose. Archetype offsets only nudge it,
  because the reference set is mostly precons.
- **Centrality** (`centrality-rules.ts`): support counts are compared with the median sample deck of the same archetype.
- **Reference Spark** is `computeSpark()` of each reference row, not a table of its own.

## Decisions behind the rules

The owner decided these. The older reasoning (Rev. 3.x) is in the
[Product Bible](../../docs/history/product-bible-2026-11-10.md), which is history. Changing one is an `/engine-change` and needs
the owner's say.

- **Brackets** follow the official limits of the December 2026 update ([ADR 0010](../../docs/adr/0010-bracket-rules-reading.md)
  has PodMates' readings; the limits are in `brackets.ts` and `src/data/game-changers.ts`):
  - Any bracket-relevant two-card combo, including one that needs a payoff, and any two-card infinite loop
    (`agg.infiniteLoopTwoCard`) means Bracket 4 or higher, however slow. Combos of three or more cards set no bracket, except an
    infinite-turns loop. `EARLY_COMBO_BY_TURN` now only feeds the Spirit band.
  - Any way to chain extra turns means Bracket 4: two extra-turn cards that can follow one another, a multi-turn or repeatable
    source, an extra-turn spell plus recursion (if it stays in the graveyard) or a copy effect, or an infinite-turns combo.
    Final Fortune-style cards count only with an escape (end the turn, counter the trigger, can't lose). Extra turns for an
    opponent never count. The scores read the cards the same way.
  - Bracket 5 is read from the cards alone: mass land denial, too many Game Changers or too much Permanent Fast Mana.
- **Loops that win nothing are never scored or listed as win lines.** With an enter, death or drain payoff in the deck, a scored
  "loop + payoff" line is added. An infinite-mana line becomes a win line with a repeatable mana-only damage or drain
  ability, an opponent-draw ability (Kenrith) or Walking Ballista-style counters.
- **Banned cards** are listed but not scored, and the commander is not a card you can draw.
- **Spellbook combos count in the scores** when they "win or warp", up to a fixed number of the strongest lines:
  - One plan, one line. A variant that swaps one card is a backup in that slot: it adds a little reliability, never a line
    (088). Lines whose pieces pair up with a stronger line's are folded into it (092, 095).
  - Rows whose named cards are not the whole combo are listed in `SPELLBOOK_INCOMPLETE` and left out (096).
  - A row with a fill-in piece counts only when different deck cards fill every piece. Pieces the pipeline could not
    resolve are left out, never guessed (097).
  - An infinite-mana line with nothing to spend it on is `stranded` and counts for half (098: "with no way to really use a
    combo, it shouldn't add so much"). So does a line with a checked setup need that nothing in the deck meets (099).
- **Default impact cards** add a little Power each, up to a cap. The list is fitted by `pipelines/reference-corpus/impact-cards.mjs`
  and a test pins it (058). One that is also a Game Changer earns only the Game Changer credit (111). There is no soft cap or
  taper on Game Changers: "some decks are just built to break their bracket; we can see that from the scores".
- **A pod's own Impact card edits** only move its separate Pod view line, never these scores.
- **Archetype offsets and staples baselines** describe precons, not the tuned and cEDH tiers.
