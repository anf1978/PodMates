# 128: Venom counts burn, forced sacrifice, theft, bounce, graveyard hate and goad

Date: 2026-12-26

## Summary

Many cards that plainly hurt opponents earned no Venom: Lightning Bolt, Chain of Vapor, Grave Pact, Bojuka Bog, Zealous
Conscripts, Disrupt Decorum. They now count, from one limited pool, and the axis was re-centred so that a wider
reach does not push decks towards 10.

## What users see

- Venom moves by -0.5 to +1.0; Spark by at most 0.3. Decks built on these cards rise (Draconic Dissent, a goad precon,
  4.6 → 5.6); decks with none of them fall by up to 0.5.
- Median Venom is unchanged: precons 4.9, tuned decks 8.2, cEDH 9.4. Of the 230 study decks, 15 are at 9.5 or more (was 14)
  and the highest is still 9.8.
- The Venom explainer describes the pool and lists the deck's cards in it.

## How it works

- `src/engine/venom.ts`: `reachKind(card)` reads Oracle text (with `cardAnswers()` from `126`) and gives a card one kind.
  Weights against a plain removal spell: theft, sacrifice and damage 1; bounce and until-end-of-turn theft 0.7; goad and
  graveyard hate 0.5. Expensive cards count less, as elsewhere.
- Only cards that Venom did not already count are read, so nothing scores twice.
- `axes/disruption.ts`: `softCap(venomReach, 0.3, 1.6)` for all kinds together, and the base goes from 1.2 to 0.7, which
  is what a typical precon earns from the pool. Without that, the median precon rose by 0.5 and 18 decks reached 9.5.
- `public/data/REFERENCE_SCORES.json` was rebuilt by `benchmark-baselines.mjs --update-public-data --from-fixtures`.

## Testing

- `src/engine/venom.test.ts` (wordings that count and that don't), `axis-rework.test.ts` (the pool is limited). Matches
  were read by hand: the most-played cards and a sample of each kind.
- Golden: `disruption` changes, plus the new `venomReach` and `venomReachCards`; no other axis changes. No bracket and no
  cEDH-level note changes over the 230 study decks; two more precons read Focused (32 of 172).

```diff
-Draconic Dissent   disruption 4.6
+Draconic Dissent   disruption 5.6
-Kaalia of the Vast disruption 8.6
+Kaalia of the Vast disruption 8.7
-Calling All Angels disruption 5.4
+Calling All Angels disruption 4.9
```

- Live: chart a goad or burn deck, tap the ⓘ beside Venom and read the cards listed.

## Risks and rollback

Unusual wording can be missed or over-read; the listed cards show what was counted. `git revert` restores the scores.

## Follow-ups

- Left out on purpose: life drain and mill (win plans, credited in Versatility), poison, Curses, tapping creatures.
- Playing cards from an opponent's library or hand is not counted as theft.

## Related

`126` (answer reader), `127` (Venom and the axis rework).
