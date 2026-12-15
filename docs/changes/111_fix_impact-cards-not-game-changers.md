# 111: Cards that became Game Changers no longer score twice

Date: 2026-12-15

## Summary

Four of PodMates' default Impact cards (Gemstone Caverns, Mox Opal, Mox Amber and Tainted Pact) joined Wizards'
Game Changers list on December 14, 2026. Impact cards are meant to be strong cards that are not Game Changers, so
since the live card data took in the new list, a deck holding one of these four got Power Level credit for it
twice: once as a Game Changer and once as an Impact card. Now a default Impact card that is also a Game Changer
counts only as a Game Changer.

## What users see

On the live site, a deck with any of those four cards shows a Power Level up to 0.25 lower per card (and its
Command Spark follows) than it did since 2026-12-14. Nothing else changes: the Impact cards window still lists the
same 28 defaults, and a pod's own Impact list (the Pod view line) still counts every card the pod chose.

## How it works

- `src/engine/axes/power-level.ts`: `scorePowerLevel` leaves out of the impact credit any default impact card that
  is in `agg.gameChangers`. `impactCardsInDeck` (used by the Impact window) is unchanged, and a pod's own list is
  not filtered.
- Why not refit the list instead: the refit (`impact-cards.mjs`) and its test read the pinned golden fixtures, and
  those still carry the old Game Changer flags. Re-pinning them to the new list (`npm run golden:fixture`) also
  needs the committed fallback `public/data/cards.json` replaced with the new card build, because
  `db-codec.test.ts` pins the two together, and that file is generated data that sessions do not edit (rule 3,
  ADR 0005). A trial re-pin in a scratch worktree showed what it would change: the flag on 11 pinned cards, the
  four cards leaving the default list (28 → 24, nothing added), Kess's Power Level 8.3 → 8.7 and one of 224
  reference rows (Power Level 6.5 → 6.3); Spirit Band signals unchanged for all 229 decks. It is left for the
  owner to decide how the committed fallback card database is refreshed.
- `src/engine/CLAUDE.md`: the impact-card decision gains this rule; the bracket decisions are brought up to date
  with `109` (they still described the old timing and house rules).
- No data changes.

## Testing

- New `src/engine/axes/power-level.test.ts`: a default impact card earns impact credit; one that is also a Game
  Changer scores exactly like a plain Game Changer; a pod's own list still counts it.
- **Golden: no output changes.** `npm run golden` passed (181) with no snapshot update: in the pinned fixtures none
  of the four cards is flagged a Game Changer, so no sample deck changes. Reference scores and the impact fit test
  are unchanged for the same reason.
- Calibration impact: none on the pinned corpus. On live data, only decks holding one of the four cards move, by
  at most 0.25 Power per card, back to what they scored before 2026-12-14 plus their new Game Changer credit.
- `npm run check`.
- Live site: chart a deck with Mox Opal; it shows in the Game Changers chips, and adding or removing Mox Opal
  changes Power Level by the Game Changer credit only.

## Risks and rollback

Very small Power Level movement for a handful of decks. `git revert` the commit restores the double credit.

## Follow-ups

Refreshing the committed fallback `public/data/cards.json` (and with it the golden fixtures, the default Impact
list and the reference scores) needs the owner's go-ahead; see How it works.

## Related

`058` (Impact cards refit), `108` (Game Changer table), `109` (bracket rules).

Later changes: 115
