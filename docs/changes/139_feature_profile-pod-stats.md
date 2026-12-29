# 139: The pod profile, rebuilt with pod-wide stats

Date: 2026-12-28

## Summary

View Pod Profile was two pies, a bracket chart and a dot chart. It is now a five-tab picture of the pod: its decks,
its style, its battles and how two players compare, with commander art throughout. Chronicles can also record who
won a battle, which gives the pod its own standings. No score changes.

## What users see

- **Banner**: art from the most-played commanders, then decks, players, battles and average Spark.
- **Overview**: Pod Type, a month-by-month recap, superlatives (fastest, most venomous, most consistent, biggest
  all-rounder, strangest), colours and card types as rings, and **Share pod card**, a picture to share or save.
- **Decks**: the pace chart with commander art for dots, four named corners and "Interaction" renamed Venom; the
  pod's average radar; the Spark ladder; brackets by player. Tapping a player highlights their decks everywhere on
  the tab. Tapping a deck opens a deck card on top, with **Chart this deck**; closing it returns to the same spot.
- **Style**: how the pod wins, which colour pairs and win styles nobody has built, the pod's favourite cards and each
  player's signature cards.
- **Battles**: standings, battles by month, who plays most, most-played commanders, rivalries, best nights and best
  moments.
- **Versus**: any two players side by side.
- **Chronicles**: **Who won?** on an entry, and right after Log Battle. A deck, a draw, or cleared again. The battle's
  players and the Stewards can set it.
- Player profiles get the rings too.

## How it works

- `src/features/profile/pod/`: `stats.ts` and `battles.ts` (pure), `pace-chart.ts`, `charts.ts`, `sections.ts`,
  `battle-sections.ts`, `deck-card.ts`, `share-card.ts`, `state.ts`, `index.ts` (loads and paints).
- The profile opens at once. Decks are analysed in 40 ms slices, so a big pod doesn't freeze the page.
- Outliers on the ladder need five decks and a gap of at least 1 Spark and 1.5 standard deviations.
- Standings count only battles with a recorded result; a draw counts as a game nobody won. Older entries that hold
  only a player's name match a member when exactly one has that name.
- `ui/share-picture.ts` holds the sharing code the Deck Card had, now used by both cards. `artCredit()` moved to
  `services/card-art.ts`, and the batch art lookup now remembers artists.
- Data: `pods/{podId}/chronicles/{id}` gains one optional field, `winnerDeck` (position in `decks`, -1 for a draw,
  null or missing when not recorded). No existing field changes. The published rules already allow it, so nothing needs
  pasting into the Firebase console. It does not change a deck's own `wins` and `losses`.

## Testing

`pod/stats.test.ts`, `pod/battles.test.ts` and `pod/pod.test.ts` (tabs, highlighting, closing the deck card three ways,
charting, failed battles, closing mid-load); Chronicles, repository and rules tests for the winner. Checked by eye at
phone and desktop width with 24 sample decks and made-up battles.

On the live site: MyPods, open a pod, View Pod Profile, and try each tab. In Chronicles & Stories press Who won?, then
look at Battles again.

## Risks and rollback

Display, apart from `winnerDeck`. `git revert` the commit; recorded winners stay in Firestore, unused.

## Follow-ups

None.

## Related

`014` (profiles), `017` (Chronicles), `131` (Deck Card), `133` (Deck Log wins and losses), `138`.

Later changes: 140, 141, 142, 143, 158, 159
