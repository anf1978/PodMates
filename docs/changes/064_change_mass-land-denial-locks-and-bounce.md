# 064: Blood Moon, Winter Orb, Sunder and similar count as mass land denial

Date: 2026-12-01

## Summary

Wizards' Commander brackets define mass land denial as cards that destroy, exile **or bounce** lands, **keep
lands tapped**, or **change what mana is produced** by four or more lands per player without replacing them.
062 brought destruction in line; this change adds the rest, at the owner's request after checking how the
format's tools read it: Moxfield's Commander Brackets mass land denial list includes Blood Moon, Back to
Basics, Winter Orb and Sunder, and Scryfall Tagger's "mass land denial" tag uses Wizards' definition word for
word. These cards were tagged stax only, so they never moved a deck to Bracket 4; now they do, and they count
toward Disruption as mass land denial.

## What users see

- Now mass land denial (19 cards):
  - mana changed: **Blood Moon**, **Magus of the Moon**, **Harbinger of the Seas**, **Zhao, the Moon Slayer**,
    **Contamination**, **Infernal Darkness**, **Ritual of Subdual**;
  - lands kept tapped: **Winter Orb**, **Winter Moon**, **Static Orb**, **Back to Basics**, **Hokori, Dust
    Drinker**, **Rising Waters**, **Choke**, **Curse of Marit Lage**, **Dovin Baan** (its emblem);
  - lands bounced: **Sunder**, **Upheaval**, **Worldpurge**.
- Left out on purpose: effects on creatures or artifacts only (Smoke, Stoic Angel, Damping Field, Imi
  Statue), on your own lands only (Mungha Wurm), lands that keep their other types (Stormtide Leviathan),
  single lands (Spreading Seas-style Auras, Stensia Innkeeper), and Blood Sun (lands keep their mana abilities;
  the community reading is split).
- Decks: the curated **Purphoros** sample (Blood Moon) moves Bracket 3 → 4, Disruption 6.7 → 8.5, Spark
  6.0 → 6.4; the tuned **Krenko** reference deck (Blood Moon) Bracket 3 → 4, Spark 7.4 → 7.8; the cEDH
  **Winota** list (Magus of the Moon) Spark 8.5 → 9.0. **Grand Arbiter** (Winter Orb) and the Derevi, Teferi
  and Urza reference decks gain the tag without changing (already Bracket 4 with Disruption at its cap).
  No Spirit band or cEDH note changes; percentiles move by at most 2 points.
- The tags still show as stax too (the Disruption explainer lists them under both).

## How it works

- `src/engine/patterns.ts`: new `mldLock`: "nonbasic lands are Mountains/Islands/…", "if a land is tapped for
  mana, it produces", "players / your opponents can't untap more than one/two (nonbasic) lands/permanents",
  "(nonbasic) lands don't untap during their controllers' untap steps", "Islands/… don't untap during their
  controllers' untap steps", "return all lands/permanents to their owners' hands". `mldGuard` now clears
  "except for … lands" anywhere in the sentence (Cyclone Summoner).
- `src/engine/classify.ts`: mass land denial is `mld` or `mldLock`, unless `mldGuard`.
- Full card database: 29 tagged cards become 48 (the 19 above; nothing else moves).
- `public/data/REFERENCE_SCORES.json` regenerated; golden updated.
- No Firestore or stored-data changes.

## Testing

- `src/engine/mld.test.ts`: the three new wordings are tagged; creature and artifact locks, your own lands,
  "in addition to their other types", Blood Sun, "except for … lands" and a single-land Aura are not.
- Golden (`npm run golden:update`, the owner asked for this):

```diff
 grandarbiter
-    "mld": 0, "mldCards": [], "mldWeighted": 0,
+    "mld": 1, "mldCards": ["Winter Orb"], "mldWeighted": 1,
 purphoros
-    "mld": 0, "mldCards": [], "mldWeighted": 0,
+    "mld": 1, "mldCards": ["Blood Moon"], "mldWeighted": 1,
-    "disruption": 6.7,
+    "disruption": 8.5,
```

No other golden value changes. Calibration impact: Disruption, Spark and bracket for decks running these
cards; Spirit bands and the cEDH note unchanged across the reference set.

- `npm run check`.
- On the live site: chart a deck with Blood Moon; Official Bracket Signals list it as mass land denial.

## Risks and rollback

Players who saw Blood Moon as Bracket 3-legal will now see Bracket 4, which is Wizards' and Moxfield's
reading. `git revert` restores 062's rule.

## Follow-ups

- Natural Balance and Fall of the Thran stay tagged (062).

## Related

`062`.

Later changes: 109
