# 156: Table mode, and a battle that ends in two taps

Date: 2026-12-29

## Summary

One phone in the middle of the table can run the game: whose turn it is, turn clocks and game turns. Any battle now ends
with who won and how fun it was, in place of Log battle followed by Who won?.

## What users see

- **Start table mode** is under a charted battle for its host, and under a sample table for anyone.
- **Turn order:** tap the players in the order they will play. The last one is placed for you.
- **The game:** the player's name and turn clock over their commander's art, everyone's total time, the game turn and game
  time, and one big **End turn** button. **Undo** takes back an early tap. **Player out** skips someone, and can bring
  them back. The screen stays awake.
- **Closing the app** keeps the game on that device for two days, with the same Resume bar as the other game companions.
- **Battle over** (from Table mode or the results) asks **Who won?** The tap saves the battle to Chronicles with its
  winner. A draw, or no winner, can be saved too. Then **How fun was it?**, and Play again, Change decks or End gathering.
- **Only the host** picks the winner at the table. Correcting it later in Chronicles still works for the battle's
  players and the pod's Stewards.
- Play again after Table mode opens it again for the next game.

## How it works

- `src/features/table-mode/` holds the game (`state.ts`, on `services/table-turns.ts`) and its screen; `src/app/table-mode.ts`
  supplies the battle. What Chronicles needs to log the battle is saved with the game, so a resumed game can still be logged.
- `chronicles/finish.ts` is the two steps. The winner is written with the new entry (`winnerDeck`, the existing field), or
  updated if the battle was already logged, so it is never logged twice. The fun rating is sent on leaving the dialog, so a
  wrong tap can be changed; Add a best moment opens the full survey with that rating.
- Repeating a battle now keeps each seat's saved-deck reference. It was dropped before, so a deck's Deck log missed
  repeated battles.
- The clocks aren't stored in Chronicles.

## Testing

Unit tests cover the turns, clocks, undo, players leaving, resuming, and each way a battle can end. A browser test plays a
sample table on a 360px phone through a reload. Saving to a real pod was not tried.

## Risks and rollback

A game under way is only in this device's storage (`pm-table:<key>`). Revert the commit to undo it; battles already logged
stay valid.

## Follow-ups

None.

## Related

[070](070_change_maelstrom-turn-tracker.md), [150](150_change_nothing-gets-lost.md), [155](155_change_mypods-next-thing.md)

Later changes: 157, 160
