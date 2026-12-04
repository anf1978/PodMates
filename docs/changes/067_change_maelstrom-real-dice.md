# 067: Mana Maelstrom: players roll real dice

Date: 2026-12-02

## Summary

Players like rolling real dice, so Mana Maelstrom no longer rolls for them. Each Boon card now says which dice to
roll ("Roll a d4."), and the die appears in the text where its result goes ("Deal **d4** damage…"). The Storm Surge
is a real d20 too: the player ticks a box if it lands on a natural 20. Eye of the Storm asks for the player's d100
before Maelstrom draws its extra Boons. This replaces the "Roll d3: 2" chips from `066`.

## What users see

- **Upkeep**: under the mana stepper, a "Storm Surge: roll a d20." checkbox ("Tick if it lands on a natural 20 and
  the Boon rises a tier"). The stack shows "Storm Surge: a natural 20! The storm rises a tier." or "Storm Surge: no
  natural 20."
- **Boon card**: a bold "Roll a d6." line (each die named once, for example "Roll a d4 and a d20."), and the die
  outlined in the text where its result is used. When the same die appears twice (for example Weakening Hex,
  -d3/-d3), the card says to roll it once and use the result everywhere.
- **Eye of the Storm**: a "Your d100 roll (1–100)" box and a **Draw** button. Resolve stays disabled until the roll
  is in. The card then shows "You rolled 72." and the extra Boons.
- The wording "Storm roll: d6." became "Roll d6." in six Boons. Healing Torrent now reads "You gain twice the result
  in life."

## How it works

- `dice.ts`: no app rolls any more. `diceIn()` names a Boon's dice, `textParts()` splits the text around them and
  `rollCall()` writes the "Roll a …" line. The random source now only picks Boons.
- `draw.ts`: `DrawnBoon` loses `rolls`. Eye of the Storm is drawn with `awaitingRoll`, and `eyeOfTheStorm()` draws
  its extras from the entered d100 (≤60: two Generous; 61–95: two Extravagant, choose one; 96–100: both).
- `state.ts`: `summon(game, mana, natural20, rng)`, where `Turn.surge` is 20 for a natural 20 and 0 otherwise.
  `enterEyeRoll()` is new, and `settle()` won't resolve an Eye that still awaits its roll. Undo restores the mana and
  the Surge tick.
- `view.ts`, `maelstrom-screen.ts` and `maelstrom.css`: the Surge checkbox, the roll line, the die chips and the d100
  box.
- `src/data/maelstrom-boons.ts`: the wording above.
- Data: no Firestore or dataset changes. A game saved in this tab before the change still loads, and its old rolls
  are ignored.

## Testing

`maelstrom.test.ts`: dice naming and `rollCall`, the natural-20 Surge raising the tier, Eye of the Storm's three d100
bands and its resolve guard, the Surge checkbox in the played turn. `npm run check`.

## Risks and rollback

Local to the host's device. Roll back with `git revert`.

## Follow-ups

None.

## Related

`065` (Mana Maelstrom), `066` (the chips this replaces).

Later changes: 078
