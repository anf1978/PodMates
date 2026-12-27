# 126: Stress Test panel: blind spots and commander reliance

Date: 2026-12-26

## Summary

The radar describes what is in a deck, not what happens when things go wrong. A new Deck Chart panel, Stress Test,
answers two of those questions: which kinds of problem the deck has no answer to, and how much slower it wins without
its commander. It is display only: no score, Spark or bracket changes.

## What users see

A **Stress Test** panel, open, above Mana Base:

- **Blind spots**: a row each for creatures, wide boards, artifacts, enchantments, planeswalkers, graveyards and
  spells on the stack, marked Good, Few or None, with the number of cards, a typical precon's number and the chance of
  having drawn one by turn 8. Tap a row for the cards.
- **Commander reliance**: "3.9 turns slower without it", with the average winning turn both ways. It says "Not
  measured" when the simulator can't play the commander (a planeswalker commander, for one) or the deck's plan.
- A first-use tip, the first time a row is opened (not when the panel appears, which would interrupt the end of the
  first-visit tour).

## How it works

- `src/engine/answers.ts`: `cardAnswers(card)` reads Oracle text sentence by sentence; `readAnswers(matched,
commanders)` counts per kind and works out the draw chance (15 cards, no tutors or draw spells). Under 45%
  (`THIN_CHANCE`, three cards or fewer in 99) is Few. A commander that answers a kind makes it Good.
  `PRECON_TYPICAL_ANSWERS` holds the precon medians.
- `src/engine/matchup/commander-reliance.ts`: the matchup simulator (059) plays 200 seeded games against an idle
  40-life opponent with the commander, then without. Bands: under 0.5 turns, under 1, under 2, 2 or more. Over the
  156 precons it can measure the median is 0.6 and nine in ten are at or under 1.2; Kinnan 3.9, Kaalia 2.5.
- `src/features/deck-chart/panels/stress-test.ts` draws it. The answers are read at once; the simulation (about 30 ms
  on a server, more on a phone) runs after the chart has painted, and a newer chart cancels it.
- Neither is part of `analyzeDeck`, so golden snapshots do not change. No data changes.

## Testing

- `src/engine/answers.test.ts`, `tests/golden/answers.test.ts` (precon medians, a deck built around its commander,
  repeatability, an unplayable commander), `panels/stress-test.test.ts`; `smoke.spec.ts` opens the panel.
- Read by hand against about 50 staples and random samples of the card database.
- Live: chart any deck and read Stress Test; tap a row to see its cards.

## Risks and rollback

Unusual card wording can be missed or over-read; the listed cards show what was counted. `git revert` removes it.

## Follow-ups

- The simulator ignores a commander's other abilities, equipment, counters, planeswalkers, protection and recursion,
  so reliance can be understated (the panel says so). Teaching it those comes before a closing-speed or wipe-recovery
  reading.
- Split cards carry only their first half's text in the card database, so Wear // Tear counts for artifacts only.
- Temporary answers (bounce, steal until end of turn) count the same as permanent ones.

## Related

`005` (Deck Chart), `057` (opening hands), `059` (matchup simulator).

Later changes: 129, 131
