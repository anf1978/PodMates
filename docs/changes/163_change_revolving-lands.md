# 163: A deck's lands take turns behind the page

Date: 2026-12-30

## Summary

At the owner's request, a deck of two or more colours no longer splits the background between its lands. Each land fills
the screen for seven seconds, then fades into the next.

## What users see

- A green and white deck shows the Plains, then the Forest, then the Plains again. Five colours take 35 seconds.
- The same in Table mode, starting afresh with each player's turn, and for a colour theme with two colours.
- One-colour decks and a pinned basic land stay still.
- Players whose device asks for reduced motion keep the lands side by side, without movement.

## How it works

`<pm-lands>` (`src/ui/land-backdrop.ts`) marks one picture `lands-now` and moves on every `LAND_MS` (7,000). The two-second
fade is in `home-lands.css`: the new land fades in over the last one, which stays solid beneath it, so the page never
dips to dark. The seven seconds include the fade. All of a deck's lands are loaded before the first shows, as before.

## Testing

A unit test follows three lands round to the first again and checks that the timer stops with the backdrop. In
Chromium at phone size, three lands were watched through a full round, and reduced motion was checked.

## Risks and rollback

Low. Revert the commit to go back to lands side by side.

## Follow-ups

None.

## Related

[160](160_feature_home-lands.md), [162](162_change_brighter-lands.md)
