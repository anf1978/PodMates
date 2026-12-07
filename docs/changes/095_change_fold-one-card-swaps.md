# 095: Pairs that swap one card are one combo line

Date: 2026-12-07

## Summary

The Kenrith combo reference deck (`093`) listed Kiki-Jiki + Pestermite, Kiki-Jiki + Deceiver Exarch and
Kiki-Jiki + Zealous Conscripts as three lines. It also split Thassa's Oracle + Demonic Consultation from Oracle +
Tainted Pact, and Heliod + Walking Ballista from Heliod + Triskelion. Each set is one combo with a choice of one
piece. `092` folded lines only when every slot already matched a slot of the stronger line, and it missed these
pairs because each swapped card was in no slot. Now a line that keeps all but one of the stronger line's pieces
folds into it too, and its other card becomes an alternative in the swapped slot. `088` already did this between
Spellbook lines; this extends it to curated lines and mixed curated/Spellbook pairs. This follows the user's
rule: "the same combo is not an alternative win but being able to get it more regularly improves versatility".

## What users see

- The Kenrith combo reference lists **Kiki-Jiki, Mirror Breaker + Zealous Conscripts / Deceiver Exarch /
  Pestermite**, **Splinter Twin + Deceiver Exarch / Pestermite**, **Thassa's Oracle + Demonic Consultation /
  Tainted Pact** and **Heliod, Sun-Crowned + Walking Ballista / Triskelion**: four lines instead of nine. Its scores
  are unchanged.
- The Eternal Bargain precon lists **Sanguine Bond / Vizkopa Guildmage + Serra Avatar + Disciple of Griselbrand** as
  one line. Its Power falls from 4.8 to 3.6 because the line is no longer counted twice, and its Versatility rises
  from 5.3 to 5.4 because the line now has a backup.
- Lines with a different result stay apart. Kiki-Jiki's "infinite combat" and "infinite tokens" lines are kept
  separate, and so is Mikaeus + Triskelion, which shares only Triskelion with Heliod's line.

## How it works

- `src/engine/combo-fold.ts`: `foldMap(host, line)` decides where each slot of a weaker line goes in the stronger
  line. It tries `092`'s slot alignment first. If that fails, it checks whether the two lines have the same number
  of pieces (`matchedNames`) and share all but one of them. If so, the kept pieces go to their own slots and the
  other card goes to the slot of the host piece it replaces. `foldSamePlanLines` uses `foldMap` in place of
  `alignSlots`. The other conditions are unchanged: same piece count, same `winsAlone`, same `comboKind`.
- Only the host's own pieces count, not its listed alternatives. So Heliod + Triskelion folds into Heliod +
  Ballista, but Mikaeus + Triskelion does not, because it shares only the alternative Triskelion.

## Testing

- `tests/golden/combo-fold.test.ts`: `foldMap` sends the swapped card to the replaced piece's slot in either slot
  order. It refuses lines that change two pieces or have different sizes. A Kenrith deck with Kiki-Jiki, both
  untappers, Heliod, Ballista, Triskelion and Mikaeus gives one Kiki-Jiki combat line and one Heliod line, and
  keeps Mikaeus + Triskelion.
- Golden: 2 of 180 sample decks changed.

```diff
 cmd2013-eternalbargain
-      "Sanguine Bond + Serra Avatar + Disciple of Griselbrand (Near-infinite lifeloss for target opponent)",
-      "Vizkopa Guildmage + Serra Avatar + Disciple of Griselbrand (Near-infinite lifeloss)"
+      "Sanguine Bond / Vizkopa Guildmage + Serra Avatar + Disciple of Griselbrand (Near-infinite lifeloss for target opponent)"
-    "powerLevel": 4.8,
+    "powerLevel": 3.6,
-    "versatility": 5.3
+    "versatility": 5.4
 showcase-kenrith-combo-reference
-      "Thassa's Oracle + Demonic Consultation (deck-out win)",
-      "Thassa's Oracle + Tainted Pact (deck-out win)",
+      "Thassa's Oracle + Demonic Consultation / Tainted Pact (deck-out win)",
-      "Kiki-Jiki, Mirror Breaker + Zealous Conscripts (infinite combat)",
-      "Kiki-Jiki, Mirror Breaker + Pestermite (infinite combat)",
-      "Kiki-Jiki, Mirror Breaker + Deceiver Exarch (infinite combat)",
-      "Splinter Twin + Deceiver Exarch (infinite combat via untap-creature combo)",
-      "Splinter Twin + Pestermite (infinite combat)",
-      "Heliod, Sun-Crowned + Walking Ballista (infinite damage)",
+      "Kiki-Jiki, Mirror Breaker + Zealous Conscripts / Deceiver Exarch / Pestermite (infinite combat)",
+      "Splinter Twin + Deceiver Exarch / Pestermite (infinite combat via untap-creature combo)",
+      "Heliod, Sun-Crowned + Walking Ballista / Triskelion (infinite damage)",
-      "Triskelion + Heliod, Sun-Crowned (Infinite damage)",
```

- **Calibration.** One precon and ten tuned or cEDH reference rows move (Speed, Consistency, Versatility,
  Disruption, Power):

  | Row                                     | Before                  | After                   |
  | --------------------------------------- | ----------------------- | ----------------------- |
  | Eternal Bargain (precon)                | 3.4, 3.5, 5.3, 6.3, 4.8 | 3.4, 3.5, 5.4, 6.3, 3.6 |
  | Kenrith, the Returned King (tuned)      | 9.2, 7.9, 7.0, 10, 10   | 9.2, 7.9, 7.1, 10, 10   |
  | Phelddagrif (tuned)                     | 6.0, 7.7, 6.3, 10, 10   | 6.0, 7.7, 6.4, 10, 10   |
  | Roon of the Hidden Realm (tuned)        | 5.7, 6.7, 6.7, 6.7, 8.3 | 5.7, 6.7, 6.7, 6.7, 7.5 |
  | Urza, Lord High Artificer (tuned)       | 9.6, 8.5, 6.5, 10, 10   | 9.6, 8.5, 7.3, 10, 10   |
  | Phenax, God of Deception (tuned)        | 5.9, 6.3, 8.3, 8.4, 9.1 | 5.9, 6.3, 8.4, 8.4, 9.1 |
  | Rograkh / Silas Renn (cEDH)             | 9.5, 7.4, 7.4, 10, 10   | 9.5, 7.4, 7.5, 10, 10   |
  | Sisay, Weatherlight Captain (cEDH)      | 9.5, 8.3, 6.1, 10, 10   | 9.5, 8.3, 6.2, 10, 10   |
  | Nick Fury, Agent of S.H.I.E.L.D. (cEDH) | 9.3, 7.5, 7.3, 10, 10   | 9.3, 7.5, 7.4, 10, 10   |
  | Thrasios / Yoshimaru (cEDH)             | 9.2, 7.5, 5.8, 10, 10   | 9.2, 7.5, 6.3, 10, 10   |
  | Kefka, Court Mage (cEDH)                | 9.8, 7.1, 6.7, 10, 10   | 9.8, 7.1, 6.8, 10, 10   |

  Versatility mostly rises a little, because a folded line keeps the strongest variant and gains backups. Roon
  and Eternal Bargain lose Power because one combo was being counted twice. `public/data/REFERENCE_SCORES.json` is
  regenerated by `node pipelines/reference-corpus/benchmark-baselines.mjs --update-public-data --from-fixtures`.

## Risks and rollback

Two different combos that share every piece but one and give the same kind of result would now show as one line.
That is the `088` rule, already used for Spellbook lines. Revert with `git revert <sha>` (code, golden and
`REFERENCE_SCORES.json` together).

## Follow-ups

- Thrasios as a self-draw sink is still not a win (see `094`).

## Related

`092` (one plan, one line), `088` (Spellbook backups), `093` (the Kenrith deck), `076`, `src/engine/CLAUDE.md`.
