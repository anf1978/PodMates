# 130: War of the Guilds (secret guild tasks)

Date: 2026-12-27

## Summary

War of the Guilds is a new in-game companion that rewards attacking and interacting instead of sitting back. Every deck
pledges to a guild in its colours. On their turn a player gets a secret task in that guild's own style, and
earns a Boon and a promotion for completing it. Completing a fifth-rank task wins the game, so a Rumour about it is read
aloud first.

Every guild and the Gateless have their own tasks, Boons and endings at every rank.

It was built in three stages with a playtest between them, held back from the live site until the owner approved the
finished version on 2026-12-27.

## What users see

- **Open the Gates**, under Unleash the Storm, for a charted Gathering's host and on a sample table.
- **Setup:** turn order, and a guild for each deck. Two-colour decks have one; three or more colours choose among theirs;
  one colour chooses among the four guilds that include it; colourless decks are Gateless. The best fit is preselected.
- **A turn:** pass the phone, then press and hold the wax seal to read the task.
  - Success: the task is shown to the table, which agrees or not. Then a Boon and the next rank.
  - Change: a new task at once, once per rank.
  - Failure: free; a new task at the same rank next turn.
  - Hold: end the turn and keep the task, for as long as you like.
- **The final task:** its Rumour is read aloud before it can be opened, and stays on the table view.
- **Boons** are used now, arrive next turn, or are secret. A player banks one secret Boon and chooses which to keep.
- **The table** shows ranks, the final task's Rumour and who holds a secret Boon. Unticking a player who has left replaces any
  task that became impossible, for free. The last player standing wins too.
- **The end:** the winning guild's own ending, then every secret, and a playtest report to copy (no player names).

## How it works

- `src/features/guilds/` (prefix `wg-`), wired by `src/app/guilds.ts`; see `docs/architecture.md`.
- `src/data/guilds/`: 802 tasks (at each rank, at least 50 shared and 10 for each guild), 240 Boons (at each
  level, 16 shared and four for each guild), a Rumour for each of the 160 fifth-rank tasks and five endings for each guild.
- **Difficulty:** every task has an effort score for mana, cards, board and risk, and each rank has a band. Every guild's list
  must have the same average and spread. Within a rank, a deck's Command Spark against the table's average leans the
  draw: at a gap of 1, the hardest tasks are four times as likely as the easiest for a strong deck, and the reverse
  for a weak one (capped at a gap of 1.5).
- **Matching:** `deckTraits()` reads 23 abilities from the deck's counts and card texts. A task that needs one is dealt only to
  decks that have it.
- **Rivals:** two tasks in each guild's ten name an opponent: traditional enemies and members of the same guild first, and
  players already named by another task last.
- **Rumours:** the first playtest found that a hint for every task added little, so only fifth-rank tasks have one. Each
  is written for its own task and sits beside it in the content: close enough to defend against, without the amount or
  the target's name.
- **Task or Boon:** the playtest also found their seals alike. A task is a scroll tied with a ribbon and sealed in the guild's
  wax; a secret Boon is a velvet casket with a cut amber gem, the same in every guild. Both are titled even while closed.
- **Artwork:** all drawn in code, no image files. `emblems.ts` holds one emblem per guild as a mask (our own designs, not
  Wizards' guild symbols); `art.ts` turns it into an enamel badge, a crest or a wax seal, with one shared SVG filter that lights
  every edge from the top left. `scenes.ts` draws a place for each guild to win in. Reduced motion stops all of it moving.
- Mana Maelstrom's turn order, clocks and tracker moved to `src/services/table-turns.ts` and `src/ui/turn-tracker.ts`/`.css` so
  both games share them. Maelstrom behaves as before.
- Data: `sessionStorage` `pm-guilds:<key>` (the game) and `localStorage` `pm-guilds-seen` (task ids). No Firestore, no engine
  score changes.

## Difficulty

The amounts in the tasks (damage, mana, cards, spells, creatures) were first set by judgement, and simulation showed many
at ranks 4 and 5 were out of reach: no deck spent 20 mana or cast six spells in a turn. They now come from this table: the most a
deck did in one turn during the turns when that rank is usually played, in a quarter / 8% / 4% of games. It comes from 7,200
games by the 180 sample decks, using a scratch copy of the Matchup Lab simulator with life totals raised so games ran on.

| In one turn              | Rank 1 (turns 2–4) | Rank 2 (4–6) | Rank 3 (5–7) | Rank 4 (7–9) | Rank 5 (8–11) |
| ------------------------ | ------------------ | ------------ | ------------ | ------------ | ------------- |
| Mana spent               | 5 / 6 / 6          | 7 / 8 / 9    | 8 / 10 / 11  | 10 / 12 / 13 | 11 / 14 / 16  |
| Spells cast              | 2 / 2 / 2          | 2 / 3 / 3    | 2 / 3 / 3    | 3 / 4 / 4    | 3 / 4 / 5     |
| Biggest spell            | 4 / 5 / 5          | 6 / 7 / 7    | 6 / 7 / 8    | 7 / 8 / 9    | 7 / 8 / 9     |
| Extra cards drawn        | 1 / 2 / 3          | 2 / 3 / 4    | 2 / 4 / 5    | 3 / 5 / 6    | 4 / 6 / 7     |
| Combat damage            | 3 / 5 / 6          | 7 / 13 / 16  | 10 / 17 / 22 | 14 / 23 / 29 | 17 / 28 / 33  |
| Damage by one creature   | 2 / 4 / 5          | 5 / 7 / 8    | 5 / 7 / 8    | 6 / 8 / 10   | 6 / 9 / 10    |
| Attackers                | 1 / 2 / 2          | 3 / 4 / 5    | 3 / 6 / 7    | 5 / 8 / 9    | 6 / 9 / 11    |
| Creatures at end of turn | 2 / 3 / 4          | 4 / 6 / 8    | 5 / 8 / 9    | 7 / 10 / 12  | 8 / 12 / 14   |

The simulated player never plays towards a task, ignores combos and faces one opponent, so these are low: a person who holds a
task and builds up to it does better. About 110 tasks are simple enough to measure this way. Tasks about removal, sacrifice, graveyards,
life and counters are still set by judgement, and the playtest report is how to correct them.

## Testing

- `src/data/guilds/tasks.test.ts`: bands, equal average and spread per guild, no repeated task even with its numbers changed,
  and one Rumour written for each fifth-rank task.
- `src/features/guilds/guilds.test.ts`: pledges, dealing, turns, Boons, winning, leaving, saves, whole games for every guild and
  the screens, including that a secret is not in the page unless its seal is held, and artwork for every guild.
- `tests/golden/guild-tasks.test.ts`: all 180 sample decks have enough tasks in every guild they can join.
- Maelstrom's own tests pass unchanged. The e2e sample-table test checks the new button.

## Risks and rollback

- Effort scores are judgement, and only part of the list could be simulated. The playtest report exists to correct them; `BANDS`
  and the task rows are the knobs.
- A win at rank 5 decides real games: about a third to a half of games by turn 8 if tasks succeed as often as assumed.
- Nothing is stored in the cloud. Roll back with `git revert`.

## Follow-ups

- Adjust effort scores and amounts from real playtest reports.

## Related

`065` (Mana Maelstrom), `070` and `101` (the turn tracker and clocks), `100` (sample tables).

Later changes: 134, 145, 150
