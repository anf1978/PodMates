# 090: Infinite mana counts as a win when the deck holds a mana sink

Date: 2026-12-06

## Summary

An infinite-mana combo only "warps" the game: you still need something to spend the mana on. Some decks already
hold that card, for example Kumano, Niv-Mizzet Dracogenius or Vindictive Warden, whose abilities deal damage for
mana again and again. Commander Spellbook lists those pairings as template combos that PodMates' snapshot leaves
out, so PodMates never linked them. Now it reads the deck's own rules text and, when a mana sink is there, adds the
line that wins, as `085` does for creature loops.

## What users see

- **Key Pieces & Combos:** a new **Wins** line, for example "Emiel the Blessed + Derevi + Faeburrow Elder +
  Niv-Mizzet, Dracogenius: infinite damage from a mana sink". Other sinks in the deck are listed with the `086`
  row, and the mana engine's backups with the `087`/`088` row.
- The line feeds Win Condition, Power and Versatility like any win combo. It has four or more cards, so it never
  changes the bracket.
- No sample deck has such a pairing today, so no sample's charts change. Of the reference lists, only the Magda
  cEDH list has one (its infinite mana plus Realm-Scorcher Hellkite). The reported Sisay deck doesn't change
  either: its mana sink is Najeela (extra combats), which Spellbook already pairs with Derevi, Selvala and
  Faeburrow Elder.

## How it works

- `src/engine/combo-mana-sinks.ts` (new): `detectManaSinks()` runs after `detectLoopPayoffs()`. It takes detected
  lines whose result is infinite mana for you (not for opponents, and not already a win). `manaSinkCost()` reads
  each deck card's activated abilities for a cost made only of mana (no {T}, sacrifice or once-only limit) whose
  effect deals damage to any target, a player or each opponent, or makes them lose life. The cost must be payable
  by the loop: colorless mana pays only generic costs, "infinite red mana" pays red and generic costs, and other
  infinite mana pays anything.
- One line per mana engine: lines sharing a card are one engine. At most `MANA_SINK_MAX_LINES` (2) per deck.
  Every sink in the deck fills the last slot. Reliability is the same as other lines: 0.85 base for four or
  more pieces, plus commander, backups (0.15 each, at most 0.3) and support. `source: "payoff"`.
- `src/engine/analyze-combos.ts` calls it. No data changes.

## Testing

- New `tests/golden/combo-mana-sinks.test.ts`: sink costs are read and colour-checked. Tap, sacrifice and
  once-only abilities are left out. Emiel + Derevi + Faeburrow Elder with Niv-Mizzet, Dracogenius gives a
  four-card win line, and Kinnan + Basalt Monolith's colorless mana does not pair with Niv-Mizzet's {U}{R}.
- Golden: no sample deck changes (179/179 unchanged).
- **Calibration.** `REFERENCE_SCORES.json` was regenerated with
  `node pipelines/reference-corpus/benchmark-baselines.mjs --update-public-data --from-fixtures`. 1 of 224 rows
  moves: cEDH Magda, Versatility 8.0 → 8.3 (Speed, Consistency, Disruption and Power unchanged), Command Spark
  8.5 → 8.6. It was already above the cEDH-capable threshold (8.0), so no band, flag or bracket changes.
- `npm run check` passes.

## Risks and rollback

The text match could take an ability with an unusual restriction as repeatable. The once-only, sacrifice, tap and
coin-flip exclusions cover the cards found in the current card database (41 match). Revert with `git revert <sha>` (code and `REFERENCE_SCORES.json` together).

## Follow-ups

Mana sinks that only draw cards or add extra combats (Najeela) still count as warps, following the existing
outcome rules.

## Related

`085` (loop + payoff lines), `088` (backups), `086`/`087` (the rows that list other sinks and backups).

Later changes: 094, 098
