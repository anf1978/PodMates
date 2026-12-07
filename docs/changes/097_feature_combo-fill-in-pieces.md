# 097: Combos that need "any card of a kind" are found and shown

Date: 2026-12-07

## Summary

Many Commander Spellbook combos name some cards and then ask for "any" card of a kind: "a Persist creature", "a
mana rock", "a zero-cost artifact". Until now PodMates dropped all of them, so decks holding such a combo never saw
it. The Spellbook data build now keeps them, works out which real cards fill each piece, and the Deck Chart counts
the combo when the deck holds one of those cards. It shows which card of the deck fills the piece. When a deck
holds every named card but nothing that fills the piece, the combo shows as one card away, with examples of cards
that would complete it. The Spellbook data is refreshed to the Dec 7, 2026 export at the same time.

## What users see

- **Combos panel (Deck Chart → Key pieces):** a line with a fill-in piece shows the deck's card in that slot and,
  under it, "<card> fills the piece _any Mana Rock_. Also in your deck: …". The piece's name is in italics.
- **One card away:** a near miss whose missing piece is a kind of card reads "+ _any Zero-Cost Artifact_", with "N
  cards in your colours fit · completes N lines" and a "For example:" row of the three cheapest cards in the
  commander's colours.
- A first-use tip, "Any card of a kind", explains the italic pieces.
- In the samples, three decks gain a line: Fae Dominion (Sol Ring + Hullbreaker Horror + Wayfarer's Bauble), Mind
  Flayarrrs (… + Everflowing Chalice) and the Kinnan showcase deck (Sol Ring + Hullbreaker Horror + any of its seven
  zero-cost artifacts). About 35 sample decks see "+ Hullbreaker Horror" as a new near miss.

## How it works

- **Pipeline** (`pipelines/spellbook/`):
  - `spellbook-snapshot.mjs` keeps combos with fill-in pieces (Spellbook "templates") when they name at least one
    card and have two to six pieces in all; each row records its template indexes. It also writes a report of
    templates and setup notes (`template-report.mjs`).
  - `scryfall-query.mjs` evaluates the subset of Scryfall search syntax that templates use (types, rules text with
    regexes, keywords, mana value and cost, colours, identity, power and toughness, `is:` and `f:`) against card
    objects. Unsupported syntax (for example `otag:`) throws `UnsupportedQuery`.
  - `resolve-templates.mjs` runs each template's search over Scryfall's `oracle_cards` bulk export, which avoids
    Scryfall's search API (it answered 429 to GitHub's runners). A template with unsupported syntax, or one that
    fits more than 400 cards (`MAX_CARDS`, for the boot-data budget), is left out, and so are its combos: the app
    never guesses.
  - `spellbook-compact.mjs` keeps template rows whose pieces resolved; the app snapshot (v2) gains
    `t: [[name, [cardIdx]]]` and a 5th row element of template indexes.
  - `build-app-snapshot.mjs` resolves, compacts, validates and writes `public/data/SPELLBOOK_SNAPSHOT_B64.json` and
    its manifest entry.
  - `.github/workflows/spellbook-snapshot-probe.yml` (Spellbook Snapshot Build, manual) runs all of it and pushes the
    result to `wip/spellbook-refresh` for a session to take in. Steps: `pipelines/README.md`, `docs/deploy.md`,
    `docs/phone-workflow.md`.
- **Engine:**
  - `src/engine/context.ts`: `SpellbookSnapshot.t`, 5-element rows and `SpellbookIndex.fillers`.
  - `src/engine/combos.ts`: `fillInCards()` assigns distinct deck cards to each piece (never a named card of the
    same combo). A template row matches only when every piece is filled. `comboNearMisses` adds "fill-in" groups
    when all named cards are held and exactly one piece is unfilled.
  - `src/engine/analyze-combos.ts`: the filling card stands in the line; other cards that fit are that slot's
    backups. Details carry `fillIns`.
  - `src/engine/types.ts`: `ComboDetail.fillIns` and `NearMissGroup.fillIn`.
- **Deck Chart:** `key-pieces/combos-view.ts` and `combo-text.ts` render the pieces; `report.css` adds `.kp-fill-in`;
  `tutorials/tips.ts` adds `tip-fill-in`.
- **Data:** `SPELLBOOK_SNAPSHOT_B64.json` is the Dec 7, 2026 export: 74,540 combos, of which 1,611 have a fill-in
  piece; 70 templates; 10,385 card names; 610,031 bytes. No Firestore changes.
- **Fixtures:** `tests/golden/generate-fixture.mjs` pins template member cards for the rows a deck could use. The
  fixtures now hold 9,377 cards and 6,989 Spellbook rows.

## Testing

- New: `pipelines/spellbook/scryfall-query.test.mjs`, `fill-in.test.mjs`, `template-report.test.mjs`,
  `tests/golden/combo-fill-ins.test.ts` and the "fill-in pieces (097)" block in `deck-chart/report.test.ts`.
- `npm run check`; `npm run build && npm run budget`: code 756,728 (limit 800,000), code + boot data 3,462,292
  gzip bytes (limit 3,500,000).
- **Golden:** 88 of 180 sample decks changed, as expected:
  - three decks gain the fill-in lines listed above;
  - 82 near-miss lists change, mostly the new "+ Hullbreaker Horror" (Sol Ring + a zero-cost artifact in the deck)
    and rows added or removed by the newer export;
  - seven decks show the same combos with their cards in a different order (the new export orders them so).
  - Axes move in three decks (Speed, Versatility, Power):

  | Deck                  | Before        | After         |
  | --------------------- | ------------- | ------------- |
  | cmd2023-faedominion   | 5.1, 6.3, 2.2 | 5.3, 5.4, 2.8 |
  | cmd2022-mindflayarrrs | 5.3, 6.3, 2.2 | 5.3, 6.8, 2.8 |
  | Kinnan showcase       | Vers. 5.8     | Vers. 6.3     |

  Fae Dominion's Versatility falls because the floor of one win path applies only to decks without combos
  (`versatilityPathCount`, 076). A warp-only line (infinite colorless mana with no sink in the deck) removes the
  floor. The rule is unchanged here and is raised with the owner as a follow-up.

- **Calibration:** eight reference rows move (Speed, Consistency, Versatility, Disruption, Power):

  | Row                     | Before                  | After                   |
  | ----------------------- | ----------------------- | ----------------------- |
  | Fae Dominion (precon)   | 5.1, 4.7, 6.3, 5.8, 2.2 | 5.3, 4.7, 5.4, 5.8, 2.8 |
  | Mind Flayarrrs (precon) | 5.3, 5.2, 6.3, 5.6, 2.2 | 5.3, 5.2, 6.8, 5.6, 2.8 |
  | Zedruu (tuned)          | 5.6, 7.2, 7.1, 10, 8.5  | 5.6, 7.2, 7.7, 10, 9    |
  | Tatyova (tuned)         | Power 9.8               | Power 10                |
  | Phenax (tuned)          | Versatility 8.4         | Versatility 8.3         |
  | Kinnan (cEDH)           | Versatility 5.8         | Versatility 6.3         |
  | Vivi Ornitier (cEDH)    | Versatility 7.5         | Versatility 8.0         |
  | Magda (cEDH)            | Versatility 8.3         | Versatility 8.8         |

  `public/data/REFERENCE_SCORES.json` is regenerated by
  `node pipelines/reference-corpus/benchmark-baselines.mjs --update-public-data --from-fixtures`.

- **On the live site:** Try a Deck → Fae Dominion → Deck Chart → Key pieces: the Hullbreaker Horror line shows
  "Wayfarer's Bauble fills the piece _any Zero-Cost Artifact_".

## Risks and rollback

A Spellbook search evaluated differently from Scryfall's could list a card that does not fit, or miss one; the
evaluator's tests pin each supported form, and unsupported forms leave the combo out. The Spellbook boot data grows
from 377,778 to 458,578 gzip bytes (newer export plus fill-in rows); 37,708 bytes of the 3,500,000 total remain, so a
later refresh with many more combos could need `MAX_CARDS` lowered or an agreed higher limit. Revert with `git revert <sha>` (code, data, fixtures, golden and `REFERENCE_SCORES.json` together); the
workflow change needs its own revert pull request.

## Follow-ups

- About 40% of template uses are still left out: searches with `otag:` (Scryfall's community tags) and templates
  without a search. `reports/spellbook/` on `wip/spellbook-refresh` lists them.
- Spellbook's free-text setup notes ("you need a way to gain life") are not checked yet; a later change reads the
  common ones from rules text.
- Owner decision: should a warp-only combo keep the one-path Versatility floor? Trying it moved 26 of 224 reference
  rows by +1.0 to +1.5.

## Related

`088`, `090`, `092`, `096`, `src/engine/CLAUDE.md`, `pipelines/README.md`.

Later changes: 098, 099
