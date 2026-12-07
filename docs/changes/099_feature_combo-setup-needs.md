# 099: Combos that need "a way to gain life" show what in the deck does it

Date: 2026-12-07

## Summary

Many Commander Spellbook combos come with a setup note such as "You have a way to gain life." or "You
have a way to draw a card.": the named cards only loop once something else in the deck starts them. PodMates
now keeps those notes, looks through the rest of the deck for cards that do the job, and lists them under
the combo. When nothing in the deck does it, the combo says so and counts for half in the scores. Notes
PodMates cannot check yet are still shown, so nothing a combo needs is hidden.

## What users see

- **Key pieces → Combos:** under a line with a setup need, one line per need:
  - "Needs a way to gain life: Soul Warden, Vampire Nighthawk and 3 more in your deck."
  - "Needs a way to gain life: nothing in your deck does this yet, so the line counts for half." (in bold)
  - "Needs a way to untap a land. PodMates does not check this one yet."
- A first-use tip, "What else a combo needs".
- In the samples, the Grand Arbiter deck (Approach of the Second Sun + Mystical Tutor: draw a card) and the
  Kenrith showcase deck (Curiosity + Niv-Mizzet: draw a card) show their needs, both met. No scores move.

## How it works

- **Pipeline:** `pipelines/spellbook/setup-needs.mjs` reads every "You have a way to …" sentence of a
  combo's prerequisites. `spellbook-snapshot.mjs` keeps them (`s`, row element 8; the template element
  becomes `null` when a row has needs but no fill-in pieces). `spellbook-compact.mjs` carries them into the
  app snapshot (`q`, row element 6) and, among variants with the same cards, prefers one with fewer needs.
  `template-report.mjs` lists needs by how many win-or-warp combos use them; `build-app-snapshot.mjs`
  validates the indexes.
- **Engine:** `src/data/setup-needs.ts` (`SETUP_NEEDS`) matches each need's wording and says which rules text
  or type line meets it. The Dec 7, 2026 export's most used needs are covered: gain life (1,256 win-or-warp
  combos), draw a card (641), a creature entering (565), an artifact entering (109), "give <card> lifelink"
  (69 for Walking Ballista alone, more for others), a +1/+1 counter, a land entering, lose life, damage to an
  opponent, kill a creature, a creature token. `src/engine/combo-setup-needs.ts` finds the deck's cards
  (never the line's own pieces) for each need; `analyze-combos.ts` puts them on the line (`setupNeeds`) and
  multiplies its reliability by `UNMET_NEED_FACTOR` (0.5) when a checked need is unmet.
- **Deck Chart:** `key-pieces/combos-view.ts` (`setupNeedText`), `combo-text.ts`, `report.css`
  (`.kp-need`, `.kp-need-unmet`), `tutorials/tips.ts` (`tip-setup-need`).
- **Data:** `SPELLBOOK_SNAPSHOT_B64.json` rebuilt from the same Dec 7, 2026 export: 3,703 of 74,540 combos
  carry a setup need, 263 distinct needs, 620,347 bytes. Fixtures re-pinned (9,377 cards, 6,989 rows). No
  Firestore changes.

## Testing

- New `pipelines/spellbook/setup-needs.test.mjs`, `tests/golden/combo-setup-needs.test.ts` and a "setup needs
  (099)" block in `deck-chart/report.test.ts`. `npm run check`.
- **Golden:** 2 of 180 sample decks change, each gaining a met `setupNeeds` entry; no axis moves.
- **Calibration:** `REFERENCE_SCORES` unchanged (benchmark-baselines reports nothing changed).
- **Budget:** code 758,373 (limit 800,000); code + boot data 3,471,490 (limit 3,500,000), 28,510 bytes left.
- **On the live site:** Try a Deck → the Kenrith combo reference → Deck Chart → Key pieces: the Curiosity +
  Niv-Mizzet line reads "Needs a way to draw a card: …".

## Risks and rollback

A rule reads rules text, so it can miss an unusual card (the line then counts for half though the deck can
do it) or accept a card that only looks right. Needs nobody wrote a rule for are shown, never scored. Revert
with `git revert <sha>` (code, data, fixtures and golden together).

## Follow-ups

- The curated list's Sanguine Bond + Exquisite Blood also needs a first life gain; curated combos carry no
  needs yet.
- About 250 rare needs name a single card ("put a +1/+1 counter on Berta") and stay unchecked.
- Boot-data room is now 28,510 bytes; a much larger Spellbook export would need `MAX_CARDS` lowered.

## Related

`097` (fill-in pieces), `098`, `pipelines/README.md`.
