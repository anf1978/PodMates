# 108: Game Changers in Wizards' new categories

Date: 2026-12-15

## Summary

Wizards updated the Commander Brackets and the Game Changers list on December 14, 2026: ten cards were added
(Entomb, Demonic Consultation, Tainted Pact, Displacer Kitten, Mana Drain, Mox Opal, Mox Amber, Gemstone
Caverns, and the unbanned Griselbrand and Sylvan Primordial) and four removed (Biorhythm, Coalition Victory,
Consecrated Sphinx, Panoptic Mirror), leaving 59. The list is now sorted into five official categories. The
card data already picked up the new list from Scryfall on its own; this change brings PodMates' "why is this a
Game Changer?" explanations up to date and records which cards are Permanent Fast Mana, the category the new
bracket rules limit. Bracket results do not change yet (that follows in its own change).

## What users see

Tapping a Game Changer chip on the Deck Chart opens its explanation as before. The ten new cards now have one,
the four removed cards no longer show as Game Changers (that came from the card data), and the small heading
in the dialog shows Wizards' category (Disruption, Tutors, Resource Advantage, Permanent Fast Mana or Combo
Pieces) instead of PodMates' own sixteen labels.

## How it works

- `src/data/game-changers.ts`: rebuilt as 59 entries grouped by official category, keeping the existing
  explanations for the 49 cards that stayed and adding ten new ones. Adds `GAME_CHANGER_CATEGORIES`, the
  `GameChangerCategory` type and `PERMANENT_FAST_MANA` (the 12 cards), which the bracket rules change will use.
  The old header called the file auto-generated; nothing generates it, so the header now says it is curated.
- `src/data/game-changers.test.ts`: pins the count (59), the category sizes (17/15/11/12/4), the twelve fast-mana
  cards and the four removals.
- Data: no source change. The weekly **Rebuild Card Database** run of 2026-12-14 (23:45 UTC) read Scryfall's
  updated `game_changer` flags and legalities: `cards.json` on the `data` branch has the 59 cards, Griselbrand
  and Sylvan Primordial are no longer banned, and Deploy Pages published it the same night.
- `docs/glossary.md`: Game Changer count and the new term Permanent Fast Mana.

## Testing

`npx vitest run src/data/game-changers.test.ts`; CI runs `npm run check`. Golden snapshots are unchanged: the
engine does not read this table yet. On the live site: chart a deck with Mana Vault and Entomb, tap each chip;
Mana Vault shows "Permanent Fast Mana", Entomb "Tutors".

## Risks and rollback

Only the explanation dialog changes. `git revert` the commit to restore the old table.

## Follow-ups

The new bracket rules (names, Permanent Fast Mana limits, two-card combos, Bracket 5 from the decklist) and the
score recalibration for the new list follow as separate changes.

## Related

`005` (Deck Chart), the official Commander Brackets update of 2026-12-14.
