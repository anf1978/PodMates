# 089: Two-card loops are grouped by the piece they share

Date: 2026-12-06

## Summary

A deck can run one loop piece with several partners, for example Felidar Guardian with Kiki-Jiki, Saheeli Rai,
Aminatou and Sakashima. Key Pieces & Combos listed each pair as its own loop, so it wasn't clear that Felidar is
the one card all four need, or that losing any single partner doesn't stop the loop. Those loops now show as one
block around the shared card, listing each partner and what it does.

## What users see

Under **Two-card infinite loops** in Key Pieces & Combos, loops that share a card become one block. It is
tagged "N partners", pictures the shared card and every partner, and reads "Felidar Guardian loops with any one
of these 4 cards in your deck, so losing one partner does not stop it:". A row per partner gives that pair's
result, for example "Kiki-Jiki, Mirror Breaker – infinite creature tokens with haste". A loop that shares no card
looks as before. The loop count in the section header and the bracket text are unchanged.

## How it works

- `src/features/deck-chart/key-pieces/combos-view.ts`: `groupLoops()` repeatedly takes the card that appears in
  the most remaining loops (at least two) and gathers its loops into a group. Loops left over stay single.
  `loopGroupBlock()` renders a group. `loopBlock()` renders single loops as before, now sharing `loopWhat()` and
  the bracket sentence.
- `src/features/deck-chart/report.css`: `.kp-loop-partner`.
- Display only: no engine, score or golden change. No data changes.

## Testing

- `report.test.ts`: the Sisay deck's five loops render as two blocks. The Felidar block names its four partners
  with their results and pictures five cards. Najeela + Grim Hireling stays single, and the header still counts
  five loops.
- `npm run check` passes.
- On the live site: chart a deck with Felidar Guardian, Kiki-Jiki and Saheeli Rai and open Key Pieces & Combos.
  One Felidar block lists both partners.

## Risks and rollback

Display only. Revert with `git revert <sha>`.

## Follow-ups

None.

## Related

`087`, `088` (backups on win and warp lines), `005` (Deck Chart).
