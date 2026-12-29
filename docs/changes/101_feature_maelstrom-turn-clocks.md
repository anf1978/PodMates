# 101: Mana Maelstrom turn clocks

Date: 2026-12-07

## Summary

The owner asked for a cumulative timer to see how long each player's turns take. Mana Maelstrom now keeps a chess-
clock style **turn clock** per player. It adds up the time from each of their Boons being summoned to their End
turn tap, and shows every player's clock and the whole game's time as it counts up.

## What users see

- On the turn tracker, under "Game turn 3": **Game time 41:20**, the sum of everyone's turns.
- Each player's pip shows their clock after their name ("Ana 12:05"). The clock of the player whose turn it is
  counts up every second, in cyan; the others hold.
- "Players still in the game" shows every player's turn time, including players who have left.
- Times read m:ss, or h:mm:ss past an hour.
- A player's clock starts when their Boon is summoned (the first player's after **Summon the Boon**, everyone else's
  when the previous player taps End turn) and stops when they end their turn or leave the game. The first upkeep
  screen, before the first Summon, isn't counted.
- "Wrong mana? Take the Boon back" drops the running turn's time; it restarts at the next Summon.
- New first-use tip: "Turn clocks".

## How it works

- `state.ts`: a `Turn` records `startedAt` (`summon()`) and `endedAt` (`endTurn()`, and `toggleOut()` when a player
  leaves during their turn). Each takes `now` (default `Date.now()`), so tests pass fixed times. `turnTime(game,
seat)` returns the finished turns' total and the start of the turn under way. Games saved before this change have
  no times and count none.
- `turn-tracker.ts`: `clockView()` renders an empty `.mm-clock` with `data-spent` and `data-since`, and
  `tickClocks(root, now)` writes its text. `maelstrom-screen.ts` ticks every second while the dialog is open, and
  once after each render. The clocks change without a lit re-render, which would reset a mana count being typed.
  The game clock sums every player's clock.
- `game-log.ts`: the player list shows each player's clock. `turn-tracker.css`: `.mm-clock`, `.mm-turn-time`.

## Testing

- New `clock.test.ts`: formatting, turns adding up across a round, leaving and taking a Boon back, old saves, and
  the tracker's clocks and game time at a given moment.
- Checked in Chromium: the clocks count each second, and a mana count typed across a tick is kept.
- `npx vitest run src/features/maelstrom src/features/tutorials`, `npm run typecheck`, lint; CI runs the rest.

## Risks and rollback

- The clocks use the device's clock. Closing the dialog doesn't pause a turn; the time keeps running until End
  turn.
- Roll back with `git revert`.

## Follow-ups

A pause button, if games are often interrupted.

## Related

`065` (Mana Maelstrom), `070` (turn tracker), `071` (End turn).

Later changes: 130, 142
