# 058: Re-fit the default impact cards from the stored reference decks

Date: 2026-11-28

## Summary

The default impact cards add a little to Power Level for cards that competitive (cEDH) lists play
constantly but ordinary decks almost never do. The list was picked in October from the old cEDH lists, and
against today's lists eight of its cards no longer qualified. It is now fitted by a script from the stored
reference decks, with the same rule as before, and a test keeps the list and the rule in step. Eight cards
change; only a handful of decks move, by at most 0.5 Power.

## What users see

- The default impact cards (Impact cards window, Power Level) change. **Added:** City of Traitors,
  Springleaf Drum, Commandeer, Hexing Squelcher, Ranger-Captain of Eos, Flare of Duplication, Mockingbird,
  Tataru Taru. **Dropped:** Lotus Petal (now in 7 of the 30 tuned decks), Cabal Ritual, Misdirection,
  Demonic Consultation, Beseech the Mirror, Wishclaw Talisman, Vexing Bauble, Wheel of Fortune (in 4-6 of
  the 20 cEDH lists). Still 28 cards.
- Power Level on the samples: Kess 8.8 → 8.3, Korvold 9.4 → 9.2, Scions and Spellcraft 2.6 → 2.8; no other
  sample changes. Among the reference decks Spark moves by 0.1 for four tuned decks (Korvold, Kess,
  Muldrotha, Krenko). cEDH lists already sit at the Power cap. No bracket, Spirit band or cEDH note changes.
- The Impact window now states the rule instead of "chosen from the October 2026 reference decks".
- Pods' own impact lists are stored as changes to the defaults, so their Pod view line follows the new
  defaults (a pod that had removed Lotus Petal simply no longer needs to).

## How it works

- New `pipelines/reference-corpus/impact-cards.mjs`: `fitImpactCards()` applies the rule to the pinned
  fixtures, the Try-a-Deck precons and the stored reference decks: at least 7 of the 20 cEDH lists, at most
  2 of the 30 tuned lists, at most 1 precon; not a Game Changer, banned card or basic land; ordered by cEDH
  count, then name. One clarification of the October rule: a land counts only when the engine classes it as
  fast mana (Gemstone Caverns, City of Traitors), so dual lands and utility lands, which fix colours rather
  than add power, stay out; the October list held no such land either. Running it prints the list (pipelines
  never write `src/`).
- `src/data/impact-defaults.ts`: the 28 fitted cards and a comment pointing at the script.
- `impact-cards.test.mjs` fails when the table and the rule disagree, for example after the reference decks
  are refreshed.
- `public/data/REFERENCE_SCORES.json` regenerated; golden updated.
- `tests/e2e/impact.spec.ts` adds Gemstone Caverns (still a default) instead of Lotus Petal to show an impact
  card in the deck.
- No Firestore or stored-data changes.

## Testing

- `impact-cards.test.mjs`: the table equals the fit, every card meets the thresholds, Gemstone Caverns is in
  and Volcanic Island (a dual land in 10 of 20 cEDH lists) is out. Impact feature tests pass unchanged.
- Golden (`npm run golden:update`, authorised by the owner):

```diff
 cmd2025-scionsandspellcraft
-    "powerLevel": 2.6,
+    "powerLevel": 2.8,
 kess
-    "powerLevel": 8.8,
+    "powerLevel": 8.3,
 korvold
-    "powerLevel": 9.4,
+    "powerLevel": 9.2,
```

No other golden value changes. Calibration impact: Power Level only, as above; Speed, Consistency,
Versatility and Disruption unchanged; brackets, bands and centrality unchanged.

- `npm run check`.
- On the live site: open a deck's Impact cards window; the list starts Gemstone Caverns, Mox Opal, Pact of
  Negation, and Lotus Petal is no longer in it.

## Risks and rollback

Small. `git revert` the commit to restore the October list, the previous reference scores and golden.

## Follow-ups

None.

## Related

`055` (noted the drift), `057`, product bible Rev. 3.3 (the rule).

Later changes: 111, 115, 127
