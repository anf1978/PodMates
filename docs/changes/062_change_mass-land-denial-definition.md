# 062: Mass land denial follows Wizards' definition (replaced lands don't count)

Date: 2026-12-01

## Summary

PodMates tagged From the Ashes as mass land denial, which pushes a deck to Bracket 4. Wizards' Commander
brackets define mass land denial as cards that destroy, exile or bounce lands, keep them tapped, or change
their mana, for four or more lands per player, **without replacing them**. From the Ashes destroys nonbasic
lands but lets each player fetch a basic for each, so it is not mass land denial. A review of all 39 tagged
cards found 11 that do not fit (lands replaced, one land per player, a single target, or text that only
mentions lands) and one untagged card that does (Death Cloud). The rule is fixed, so future cards that work
the same way are read correctly.

## What users see

- No longer mass land denial: **From the Ashes**, **Wave of Vitriol**, **Krenko's Buzzcrusher** (lands
  replaced by basics); **Elspeth Tirel** ("destroy all other permanents except for lands"), **Bontu's Last
  Reckoning** (destroys creatures; only your own lands stay tapped); **Tremble**, **Akki Blizzard-Herder**,
  **Hurloon Shaman**, **Razing Snidd** (one land per player), **Feast of Worms** (one targeted land),
  **Ember Swallower** (three lands per player).
- Now mass land denial: **Death Cloud** (each player sacrifices X lands).
- Three precons leave Bracket 4: Nature of the Beast (From the Ashes) Disruption 9.5 → 7.7, Spark 4.9 → 4.4;
  Guided by Nature (Wave of Vitriol) Disruption 6.1 → 5.0, Spark 4.8 → 4.5; Rebellion Rising (Elspeth Tirel)
  Disruption 9.2 → 7.6, Spark 5.5 → 5.1. All three are now Bracket 1–2 (Exhibition / Core). No other sample or
  reference deck holds an affected card.
- Percentiles move by at most 1 point.
- Unchanged and borderline, left as mass land denial: Natural Balance (players above five lands sacrifice down
  to five) and Fall of the Thran (destroys all lands, then each player returns up to four over two turns).

## How it works

- `src/engine/patterns.ts`: `mld` now matches "destroy all … lands" and "exile all lands" within one sentence,
  other players (each player, each opponent, target player…) sacrificing all, X or four or more lands or a
  land "for each" something, and "nonbasic lands … destroy" within one sentence. It no longer matches one land
  per player or "target land … sacrifice". New `mldGuard`: "except for lands" and "for each land destroyed /
  sacrificed this way, its controller may search" (replacement) clear the tag.
- `src/engine/classify.ts`: the tag needs `mld` and not `mldGuard`. The "sacrifice the rest" rule (Global
  Ruin, Cataclysm, Natural Balance) is unchanged.
- `public/data/REFERENCE_SCORES.json` regenerated (`benchmark-baselines.mjs --update-public-data
--from-fixtures`); golden updated.
- No Firestore or stored-data changes.

## Testing

- New `src/engine/mld.test.ts`: mass destroy, exile and sacrifice wordings are tagged; replaced lands, one land
  per player, a single target, three lands, "except for lands", text that only mentions lands and your own
  lands as a cost are not.
- Full card database, before and after: 39 tagged cards become 29; the 11 above leave and Death Cloud joins.
- Golden (`npm run golden:update`, the owner asked for this fix):

```diff
 cmd2013-natureofthebeast
-    "mld": 1, "mldCards": ["From the Ashes"], "mldWeighted": 1,
-    "disruption": 9.5,
+    "mld": 0, "mldCards": [], "mldWeighted": 0,
+    "disruption": 7.7,
 cmd2014-guidedbynature
-    "mld": 1, "mldCards": ["Wave of Vitriol"], "mldWeighted": 0.64,
-    "disruption": 6.1,
+    "disruption": 5,
 cmd2023-rebellionrising
-    "mld": 1, "mldCards": ["Elspeth Tirel"], "mldWeighted": 0.88,
-    "disruption": 9.2,
+    "disruption": 7.6,
```

No other golden value changes. Calibration impact: Disruption and Spark for these three decks, and their
brackets (4 → 1–2); other axes, Spirit bands and cEDH notes unchanged.

- `npm run check`.
- On the live site: Try a Deck → Nature of the Beast; Official Bracket Signals no longer list mass land
  denial.

## Risks and rollback

A card worded in a way these rules miss could lose or gain the tag. `git revert` restores the old rule,
reference scores and golden.

## Follow-ups

- Wizards' definition also covers keeping lands tapped and changing what mana they make (Blood Moon, Back to
  Basics, Winter Orb, Static Orb) and bouncing them (Sunder, Upheaval). PodMates treats most of these as stax,
  not mass land denial; including them would move more decks to Bracket 4 and is the owner's call.

## Related

`057` (Disruption and Spark), product bible Rev. 3.1 (brackets).

Later changes: 064
