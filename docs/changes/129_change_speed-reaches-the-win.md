# 129: Speed includes reaching the win, and a simulator that reads more cards

Date: 2026-12-26

## Summary

Speed measured how fast a deck gets going (ramp, fast mana, early mana spent), not whether that leads to a win. It
now also scores how soon the deck wins in simulation. The owner chose this over a sixth spoke for closing speed. For
that number to be fair, the matchup simulator first had to learn what commanders, Equipment, Auras, triggers and
other cards do; it used to see little more than creature stats and combos.

## What users see

- **Speed** moves by -1.4 to +1.0; Spark by at most 0.3. Ramp-heavy decks that take long to finish fall; decks that turn mana into
  a win rise.
- The Speed explainer describes the new part and gives the deck's own figure: "this deck won around turn 7.3 on average,
  mostly by attacking (a typical precon: turn 8.5), adding 0.6 Speed before rounding".
- **Stress Test**: commander reliance counts a commander's common abilities. Three of the 230 study decks can't be
  measured (17 before).
- **Matchup Lab**: results change, and "Mill" joins the ways to win.

## How it works

- `src/engine/matchup/powers.ts` reads each card's text: damage, tokens, cards and mill on arrival or every turn; +1/+1
  counters; team bonuses and one-turn pumps; Equipment and Auras; double strike, infect, toxic; hexproof and
  indestructible; extra turns and combats; reanimation; {X} creatures and damage. A number that depends on the board
  counts as 3.
- `player.ts` (new, split from `game.ts`) holds a player's state and applies those effects, also to commanders. A
  player loses to 0 life, 10 poison, 21 damage from one commander, or an empty library.
- `win-speed.ts`: `measureWinSpeed(deck)` plays 200 seeded games against an idle opponent at 40 life. It is null when
  over a quarter of them are not won by turn 15. `analyzeDeck` stores it as `winSpeed` and Commander Reliance reuses it.
- `axes/speed.ts`: `winSpeedPoints(turn)` is half a point per turn before or after turn 8.5 (the median precon), from
  -1.2 to +1.5. The base went from 1.4 to 1.2, which keeps the median deck where it was.
- Winning turn, median: precons 9.5 → 8.5, tuned decks 8.7 → 7.6, cEDH 7.9 → 6.9 (Light-Paws, an Aura deck: 12.3 → 6.8). It
  takes about as long to run as before (14 ms a deck on a server).
- Reliance bands were refitted: under 0.5 turns, under 1.2, under 2.2, 2.2 or more.
- `public/data/REFERENCE_SCORES.json` was rebuilt by `benchmark-baselines.mjs --update-public-data --from-fixtures`.

## Testing

- New `powers.test.ts` (real card wordings) and `win-speed.test.ts`; `opening-hand.test.ts` covers the explainer line.
- Matchup check, eight decks a tier, every pairing: precon v precon 50%, tuned beat precons 65%, cEDH beat precons 73% (60%
  in `059`) and tuned decks 61% (44% in `059`).
- Golden: `speed` changes and `winSpeed` is new; no other axis moves. No bracket, and no cEDH-level note, changes.

| Speed: min / median / max | Before          | After           |
| ------------------------- | --------------- | --------------- |
| 172 precons               | 2.7 / 4.5 / 7.4 | 1.3 / 4.5 / 7.7 |
| 38 tuned decks            | 5.4 / 7.8 / 9.0 | 4.1 / 7.9 / 9.3 |
| 20 cEDH decks             | 8.6 / 9.1 / 9.3 | 8.7 / 9.2 / 9.6 |

- Live: chart a deck, tap the ⓘ beside Speed and read its winning turn.

## Risks and rollback

- Decks that win through lines PodMates doesn't recognise, or with opponents' own creatures (theft, goad), read slower
  than they are, since the opponent does nothing. The -1.2 floor limits this. `git revert` restores the old scores.

## Follow-ups

- Not read: protection given to other creatures, sacrifice loops short of a detected combo, most planeswalker
  ultimates, storm, alternate win conditions, tokens that are not creatures.

## Related

`057` (Speed's opening-hand term), `059` (matchup simulator), `126` (Commander Reliance), `127` (axis rework).
