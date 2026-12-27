# 130: War of the Guilds (secret guild tasks)

Date: 2026-12-27

## Summary

War of the Guilds is a new in-game companion that rewards attacking and interacting instead of sitting back. Every deck
pledges to a guild in its colours. On their turn a player gets a secret task in that guild's own style, and
earns a Boon and a promotion for completing it. Completing a fifth-rank task wins the game, so a Rumour about it is read
aloud first.

This is the first stage: the whole game works, with rank 1 written for every guild and Rakdos written through to its
victory endings. It stays off the live site until the remaining tasks are written and approved.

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
- `src/data/guilds/`: 277 tasks (rank 1: 52 shared and 10 for each guild; ranks 2–5: 18 to 20 shared and 10 for Rakdos),
  120 Boons, 30 Rumours and 15 endings.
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
- **Task or Boon:** the playtest also found their seals alike. A task is paper with a wax seal in the guild's colours; a Boon
  is gold on black with a cut gem, in every guild, and both are titled even while closed.
- Mana Maelstrom's turn order, clocks and tracker moved to `src/services/table-turns.ts` and `src/ui/turn-tracker.ts`/`.css` so
  both games share them. Maelstrom behaves as before.
- Data: `sessionStorage` `pm-guilds:<key>` (the game) and `localStorage` `pm-guilds-seen` (task ids). No Firestore, no engine
  score changes.

## Testing

- `src/data/guilds/tasks.test.ts`: bands, equal average and spread per guild, no repeated task even with its numbers changed,
  and one Rumour written for each fifth-rank task.
- `src/features/guilds/guilds.test.ts`: pledges, dealing, turns, Boons, winning, leaving, saves, whole games for every guild and
  the screens, including that a secret is not in the page unless its seal is held.
- `tests/golden/guild-tasks.test.ts`: all 180 sample decks have enough tasks in every guild they can join.
- Maelstrom's own tests pass unchanged. The e2e sample-table test checks the new button.

## Risks and rollback

- Effort scores are judgement. The playtest report exists to correct them; `BANDS` and the rows in `tasks.ts` are the knobs.
- A win at rank 5 decides real games: about a third to a half of games by turn 8 if tasks succeed as often as assumed.
- Nothing is stored in the cloud. Roll back with `git revert`.

## Follow-ups

- Ranks 2–5 for the other guilds and the Gateless, shared lists up to 50, and their Boons and endings.
- Simulated success rates for tasks about mana, spells, creatures and damage.

## Related

`065` (Mana Maelstrom), `070` and `101` (the turn tracker and clocks), `100` (sample tables).
