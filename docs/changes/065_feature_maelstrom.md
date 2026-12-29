# 065: Mana Maelstrom (Boons at every upkeep)

Date: 2026-12-02

## Summary

Mana Maelstrom is an in-game feature for lopsided tables. Once a Gathering's battle is charted, the host sees an
**Unleash the Storm** button. At each player's upkeep the phone is passed to them. They enter the mana they have
available, and Maelstrom rolls them a **Boon**: a free effect written like a Magic card. Boons are Lesser, Generous or
Extravagant. The further a player's deck (Command Spark) and mana trail the table, the higher the tier. A Boon goes on
the stack as a triggered ability and resolves when everyone passes. It can be countered, except for the rare Mythic
Boons. Dice from d3 to d100 set the numbers. The design thesis and the full catalogue are in
`docs/proposals/mana-maelstrom.md`.

## What users see

- Under a charted Gathering battle (MyPods results, above Table Alignment), the **host** sees a glowing **Unleash the
  Storm** panel. Other players don't see it, and nor does anyone on a Sample table.
- The Maelstrom dialog:
  1. **Setup**: the decks in Spark order, with ↑/↓ to set the turn order, then **Begin the Storm**.
  2. **Upkeep**: the player's name and deck, a mana stepper ("Mana available at the start of your upkeep") and the
     other players' last entries, then **Summon the Boon**.
  3. **On the stack**: the tier and the reason for it ("Spark gap 1.4 (+2) · mana gap 3 (+1) → Generous"), the Storm
     Surge d20 (a natural 20 raises the tier) and the Boon card with its dice rolled in place. When the Boon mentions
     the pace-setter, the card names them: the strongest deck and the player with the most mana. When those are two
     different players, the Boon's player chooses. The buttons are **Resolve**, **Countered** (hidden for Mythic
     Boons, which say "This ability can't be countered") and **Wrong mana? Take the Boon back**.
  4. **Players still in the game** (tick off eliminated players, who are skipped), **Storm log** and **End the
     Storm** (tap twice).
- Two first-use tips: one on the launch button and one on the dialog.

## How it works

- `src/data/maelstrom-boons.ts`: the curated catalogue, with 50 Boons per tier, each with a family; 10 Mythic
  Extravagant Boons; Grand Bazaar and Eye of the Storm draw extra Boons. `{dN}` in the text marks a die.
- `src/features/maelstrom/`:
  - `tiers.ts` (pure): Spark gap against the strongest opponent (bands <0.6 / 0.6 / 1.2 / 2.0 → 0–3 points) plus
    mana gap against the opponent with the most mana at their last upkeep (≤1 / 2 / 4 / 6 → 0–3 points). A total of
    0–1 points is Lesser, 2–3 is Generous and 4–6 is Extravagant; a d20 of 20 raises the tier one step. The axis
    where the player trails the strongest deck most doubles the weight of its families.
  - `draw.ts`: a weighted draw (base 3, Mythic 1, favoured family ×2) with no repeats per player per game, which
    also rolls the dice and any extra Boons.
  - `dice.ts`: `crypto.getRandomValues` dice with an injectable random source for tests.
  - `state.ts`: the pure game reducer (seats, turns, outcomes, players out, undo) and the per-tab save.
  - `view.ts` and `maelstrom-screen.ts`: the dialog. `maelstrom-screen.ts` and everything it imports (the catalogue included) is a
    **lazy chunk** loaded on the first tap.
  - `index.ts`: `mountLaunch()` and the lazy open.
- A code update re-downloads the `maelstrom-screen` chunk with main, since it imports main's shared chunk
  (`tests/e2e/pwa.spec.ts` lists it).
- `src/app/maelstrom.ts` passes the battle (Gathering id, title, isHost) and the charted decks (Spark and axis
  scores) as ports. `src/app/battle.ts` gains `onBattleChange()`, called when the context or decks change. The
  Comparison shell gains an empty `#maelstromLaunchArea` slot.
- `report-error.ts` gains the `maelstrom` operation.
- Data: no Firestore, datasets or engine changes. The game is kept in `sessionStorage` under
  `pm-maelstrom:<gatheringId>`, and restored only for the same decks.

## Testing

- `src/features/maelstrom/maelstrom.test.ts`: catalogue shape (150 unique Boons, dice d3–d100, Mythics), tier bands
  and Surge, gaps against different leaders, dice ranges and one roll per die, weights, no repeats, Grand
  Bazaar/Eye of the Storm, turn cycle (stack, undo, players out, rounds), Mythics can't be countered, save/restore,
  host-only launch button, and a played turn in the dialog.
- `npm run check` (golden snapshots unchanged).
- On the live site: host a Gathering with **Start now**, load two decks, **Chart the Battle**, tap **Unleash the
  Storm**, set the order, **Begin the Storm**, enter mana and **Summon the Boon**.

## Risks and rollback

The feature is local to one device and writes nothing shared. A bad Boon only affects a game night. Roll back with
`git revert`. A saved game left in `sessionStorage` is harmless after a revert.

## Follow-ups

- Syncing the game across several phones would need new Firestore paths and rules (a separate decision).
- The Boon log could later be attached to the logged Chronicle.
- An e2e spec for the dialog.

## Related

`016` (Gatherings), `023` (Pod Comparison), `017` (battle controls). Proposal: `docs/proposals/mana-maelstrom.md`.

Later changes: 066, 067, 068, 069, 070, 071, 078, 079, 080, 081, 082, 084, 100, 101, 130, 145, 150
