# 140: Highlighting a player is easier to find

Date: 2026-12-29

## Summary

On the pod profile's Decks tab, the player buttons sat alone at the top, away from the charts they change, so on a
phone "Tap a player" read as an invitation to tap the chart's dots, which open deck cards. The buttons are now with
the charts, and a deck card can highlight its owner too.

## What users see

- A labelled **Highlight** row of player buttons directly above the pace chart, and again above the pod's shape.
- **Highlight <player>'s decks** on every deck card (in pods with more than one player), which returns to the Decks tab.

## How it works

`profile/pod/sections.ts` draws the row in both sections from one state; `deck-card.ts` takes an optional
`highlight` action from `index.ts`. No data changes.

## Testing

`pod.test.ts`: highlighting from the buttons and from a deck card. On the live site: View Pod Profile, Decks, tap a
player button, then tap a deck and use its Highlight button.

## Risks and rollback

Display only. `git revert` the commit.

## Follow-ups

None.

## Related

`139` (pod profile).

Later changes: 141, 142
