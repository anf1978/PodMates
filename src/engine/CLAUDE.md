# src/engine — deck analysis (pure)

`analyzeDeck` and everything it calls: classification (`classify.ts`, `patterns.ts`), synergy, combos and
Spellbook matching, mana, the five axes (`axes/*.ts`), brackets, Command Spark, table feel, win condition,
commander win-rates and Commander Centrality. Hand-curated tables live in `src/data/*.ts`
(`HARD_COMBOS`, `SOFT_SYNERGIES`, `GAME_CHANGER_REASONS`, `DEFAULT_IMPACT_CARDS`, curated card sets).
Import from `index.ts`; it is the public surface.

## Purity rules (lint-enforced)

- No DOM, `window`, `document`, `fetch`, storage, `navigator` or other page globals.
- No module-level mutable state: top-level bindings are `const`, and tables are read-only. Caches belong
  on an `EngineContext` (see `createEngineContext`), never in a module variable.
- Everything besides the deck comes in through `EngineContext`: the card database, the Spellbook index
  (`null` means curated combos only) and commander win-rates. Callers build one with
  `createEngineContext({ cards, spellbook, winRates })` and pass it as the first argument of the
  context-dependent functions (`analyzeDeck`, `computeCommanderCentrality`, `lookupCommanderTiers`,
  `parseCommanderField`, `resolveCommanderName`). Other exports are plain functions of their arguments.
- Imports: only own files, `src/cards`, `src/data` (not the dataset loader) and `src/shared`.
- Inputs are never mutated. `tests/golden/harness.test.ts` re-runs every sample with deep-frozen
  inputs, in reverse order, and requires identical results.
- Keep each file at or under about 400 lines; split by responsibility rather than growing one file.

## The page's context

The app builds its `EngineContext` in `src/services/card-data.ts` (`pageContext()`, memoised on the loaded
card DB, Spellbook index and commander win-rates) and passes it in. Nothing in the engine reads the page.

`opening-hand/` is the Monte Carlo opening-hand simulator: one fixed seed for every deck (common random
numbers), the standard keep rule in `mulligan.ts`. Its seed, game count, keep rule and play pattern are
calibration: changing any of them moves scores once they use it (057).

`reference.ts` (percentiles and tier placement) and `benchmarks.ts` (closest precon, staples check, mana-base
benchmark) take the reference datasets as arguments; `src/services/reference-data.ts` holds them.

## Golden tests

`tests/golden/harness.ts` imports these modules directly and analyses every Try-a-Deck sample with the
pinned `tests/golden/fixtures/` cards, Spellbook and win-rates (never the live weekly data). The
snapshot covers the full analysis and all five axis scores. A refactor must leave it byte-identical.

- `npm run golden` runs it; `npm run check` includes it.
- **Intentional score or analysis changes need `/engine-change`** (`.claude/commands/engine-change.md`):
  add a focused test, run `npm run golden:update` only when changed results are authorised, and explain
  the reviewed diff in the PR. Never update the snapshot to make a refactor pass.
- `npm run golden:fixture` re-pins fixtures from the local data files and proves full-data parity;
  run it only deliberately.
- `mana.test.ts` checks that `mana.ts` agrees with the copy between the `SHARED MANA-PRODUCTION LOGIC`
  banners in `pipelines/card-db/build-card-db.mjs`. Change both together and keep the banners.

## Calibration notes (from the code)

Scores are calibrated against the reference corpus (`REFERENCE_SCORES` / `REFERENCE_TIERS`, used by
the app for percentiles). Changing `PATTERNS`, weights, thresholds or curated tables moves every deck.
The sample rows of that set are built by `pipelines/reference-corpus/benchmark-baselines.mjs` and its test
fails when an engine change moves them. The 30 tuned and 20 cEDH rows are scored from the committed lists in
`pipelines/reference-corpus/decks/` (re-sourced Nov 28, 2026, change 055), so an engine change re-scores them
with everything else; refitting is still deliberate, never quiet. Reference Spark is
`computeSpark()` of each row (`referenceSparks()`), not a separate table.

- **Spirit bands** (`spark.ts`): re-fitted Oct 12, 2026 against 153 precons, 36 tuned decks and 20 cEDH
  lists; the tool-signal count carries the bands together with Spark. Re-checked Nov 28, 2026 after 057:
  136/168 precons Core, 35/36 tuned and all cEDH Tuned. Dec 4, 2026 after 076/077: 145/172 precons Core,
  35/36 tuned and all cEDH Tuned.
- **Brackets** (`brackets.ts`): the official limits of the Dec 14, 2026 update (Game Changers 0/3/6, Permanent
  Fast Mana 0/3 from `src/data/game-changers.ts`, no two-card combos below Bracket 4, one extra-turn card, mass
  land denial only in Bracket 5); PodMates' readings of the open points are ADR 0010. Not calibrated, and not in
  the golden snapshot. `EARLY_COMBO_BY_TURN` now only feeds the Spirit Band's calibrated "slower combo" signal.
- **cEDH-capable flag** (`brackets.ts`): separate from Bracket 5, which is read from the cards (ADR 0010). Fitted Oct 12, 2026 (18/20 cEDH, 10/36 tuned,
  0/153 precons); Nov 28, 2026 after 057: 19/20 cEDH, 11/36 tuned, 0/168 precons. Dec 4, 2026 after 076/077:
  18/20 cEDH (Tayam's Spark 7.9), 11/36 tuned, 0/172 precons; the 8.0 Spark threshold was not refit. Dec 15, 2026 after 115 (59-card
  Game Changers list): 18/20 cEDH, 12/30 tuned (Muldrotha in, Phelddagrif out; count unchanged); not refit.
- **Opening hands** (`opening-hand/`, 057): Speed's early-spending term is centred on 8.5 mana spent on
  turns 1-4 (`SPEED_SPENT_BASELINE`, precon median 8.4) and Consistency's reliability term on 0.70
  working-start minus flood (`CONSISTENCY_RELIABILITY_BASELINE`, precon median 0.71). 1,000 games per deck
  with one shared seed; the game count, seed, keep rule and play pattern all move these figures.
- **Precon benchmarks** (`benchmarks.ts` data): `PRECON_FINGERPRINTS`, `STAPLES_BASELINE` and
  `MANABASE_BASELINE` were refit Nov 13, 2026 (fingerprints and staples again Dec 4, 2026 after the 077 tag
  fixes) over every sample deck by
  `pipelines/reference-corpus/benchmark-baselines.mjs`; its test fails when engine changes make them stale.
- **Centrality support medians** (`centrality-rules.ts`): medians of the 174 PodMates precon and curated
  decks, re-fitted Nov 3, 2026; the band thresholds' expected distributions are noted beside them.
- **Power Level** (`axes/power-level.ts`): Game Changers alone must not saturate the axis (about 16 reach
  the per-term cap).
- **Versatility win paths** (`axes/versatility-paths.ts`, 076): a card counts toward one win path, an alternate
  win is half a path, a plan's credit rises from half its card count to the full count (`PATH_RAMP_START`), and
  combos sharing a non-commander card are one group (each further group × 0.6). Dec 4, 2026: one of 224
  reference decks at 10 (was 3), five at 9+ (was 15); precon median 6.3 unchanged. After the 077 tag fixes:
  none at 10, one at 9+ (cEDH Ob Nixilis 9.9), precon median 6.0. Dec 7, 2026 (098): only a combo that wins by itself replaces the
  one-path attack floor; medians precon 6.1, tuned 7.2, cEDH 7.5; none at 10.
- **Expected Spark by win-rate tier** (`commander-tiers.ts`): the band is deliberately wide. Archetype
  offsets (regenerated Oct 12, 2026) only nudge its centre, damped because the corpus is precon-weighted.
- Pod "Impact card" edits only affect the separate Pod view line, never these scores.

## Decisions behind the rules

Owner decisions recorded in the [Product Bible](../../docs/history/product-bible-2026-11-10.md) (historical; the
reasoning and effect counts are there). Changing any of them is an `/engine-change` and needs the owner's say.

- **Brackets** (Dec 14, 2026 update, `109`, ADR 0010, superseding Rev. 3.1, 3.5 and the Passes 37–38 house rule):
  any bracket-relevant two-card combo, including one that needs a payoff, and any two-card infinite loop
  (`agg.infiniteLoopTwoCard`) puts a deck at Bracket 4 or higher, however slow. Any way to chain extra turns
  means Bracket 4 (`extra-turns.ts`, 116, 117): two extra-turn cards that can follow one another, a multi-turn or
  repeatable source, an extra-turn spell plus recursion (if it stays in the graveyard) or a copy effect, or an
  infinite-turns combo. Final Fortune-style cards count only with an escape (end the turn, counter the trigger,
  can't lose); extra turns for an opponent never count. The scores use the same card reading (`extra-turn-text.ts`, 118). Bracket 5 is assigned from the cards (mass land denial, more than six Game Changers, more than three
  Permanent Fast Mana); "Could function at a cEDH level" (`cedhCapable`) stays a separate note. Combos of 3+ pieces
  set no bracket, except an infinite-turns loop. Loops are still never scored or listed as win lines; when the deck also holds an enter or death
  damage/drain payoff, `combo-payoffs.ts` adds a scored three-card "loop + payoff" win line (085), at most one per
  loop; an infinite-mana line plus a repeatable mana-only damage/drain ability gets a win line from
  `combo-mana-sinks.ts` (090); a mana-only "target player draws" (Kenrith: opponents deck out) or Walking
  Ballista-style counters count as sinks (094).
- **Banned cards are left out of scoring** but still listed; the commander is not treated as a drawable library card
  (Rev. 3.2).
- **Spellbook combos count in the standard scores** under the "win or warp" rule, at most the 6 strongest lines per
  deck (Rev. 3.4). A near-duplicate that swaps one card is a backup in that slot of the line it duplicates, never
  a line of its own; backups add `min(n × 0.15, 0.3)` reliability, scaled like the line (088). Lines with the same
  result whose pieces all pair, slot by slot, with a stronger line's slots (curated or Spellbook) are folded into
  it as alternatives: one plan, one line (092). So is a line that keeps all but one of a stronger line's own
  pieces; its other card joins the swapped slot (095). Spellbook rows whose named cards are not the whole
  combo are listed in `SPELLBOOK_INCOMPLETE` (`src/data/combos.ts`) and left out of the index (096). A row with
  a fill-in piece counts only when distinct deck cards fill every piece (never a named card of the same combo);
  pieces the pipeline could not resolve are left out with their combos, never guessed (097). An infinite-mana line
  that no mana sink in the deck turns into a win is `stranded` and counts for half its reliability
  (`STRANDED_MANA_FACTOR`, 098; owner: "with no way to really use a combo, it shouldn't add so much"). A
  Spellbook line's setup needs ("You have a way to gain life") are met by the deck's other cards
  (`SETUP_NEEDS`, `src/data/setup-needs.ts`); a checked need nothing meets halves the line (099).
- **Default impact cards** add 0.25 Power each, capped at 2.0 (`IMPACT_PTS_PER_CARD`, `IMPACT_PTS_CAP`). The list
  is fitted by `pipelines/reference-corpus/impact-cards.mjs` from the stored reference decks and pinned by its
  test (058; refit Dec 15, 2026 in 115 to 24 cards). A default impact card that is also a Game Changer in the deck earns only the Game Changer credit
  (111; a pod's own list counts as chosen). No soft
  cap or Game Changer taper: "some decks are just built to break their bracket; we can see that from the scores"
  (Rev. 3.3).
- **Archetype offsets and staples baselines describe precons**, not the tuned and cEDH tiers, so tier mix does not
  contaminate archetype means (Rev. 3.3; baselines refit Nov 3, 2026, doc `020`).
