# 134: War of the Guilds after its first real game

Date: 2026-12-27

## Summary

Changes from the first real game of War of the Guilds (three players, ten turns, no winner) and its players' feedback.

## What users see

- **Big-number tasks go only to decks built for them.** Tasks such as "Cast four spells" or "Attack with eight or more
  creatures" made up four of the game's five swaps, each on the turn it arrived.
- **A free swap after three turns.** One player held a rank 1 task for six turns. A task held for three turns can be swapped
  without using up the rank's one swap, and the screen says so.
- **A swap is announced.** One player believed a swap gave them the same task. The log shows that no task was dealt twice, but
  the screen looked the same before and after. It now says that a new task is under the seal, and, on later
  turns, that a task was kept from the last one.
- **Secret Boons can be used at once.** The player chooses Use it now or Save it for later. A saved Boon can be read again on its owner's
  turn, under Your saved Boon.
- **Icons** on the four task buttons (tick, hourglass, arrows, cross) are the same for every guild, with keep, swap or fail named
  underneath the guild's own words.
- **What is a Boon?** sits under every reward and in How it works: a triggered ability that uses the stack.
- The playtest report lists each Boon and what became of it.

## How it works

- `traits.ts` reads four new traits, each met by about 30% of the 180 sample decks: `wide` (36 creatures, or 14 token cards), `mighty`
  (seven creatures with power 5 or more), `costly` (six spells with mana value 7 or more) and `flurry` (21 spells with mana value
  2 or less). 30 of the 150 shared tasks at ranks 3 to 5 now ask for one. No task was reworded, added or removed.
- `state.ts`: `FREE_SWAP_AFTER`, `freeSwap()`, `takeReward(game, "save" | "old" | "use")` and an optional `boons` log. Games saved
  before this still open; their decks lack the new traits, so they aren't dealt the 30 tasks.
- Undo removes a swapped task from the game's log, so it could be dealt again. `guilds-screen.ts` now remembers every task dealt.

## Testing

- `src/features/guilds/playtest.test.ts` covers each change above.
- `tests/golden/guild-tasks.test.ts` confirms that every sample deck still has enough tasks in every guild it can join.

## Risks and rollback

- One game is a small sample, so effort scores and amounts are unchanged. Roll back with `git revert`.

## Follow-ups

- Compare the next playtest reports for the 30 tasks and for how often secret Boons are used or saved.

## Related

`130` (War of the Guilds).
