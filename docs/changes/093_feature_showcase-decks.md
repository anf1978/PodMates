# 093: Showcase decks in Try a Deck

Date: 2026-12-07

## Summary

Try a Deck held official precons and six curated examples. The owner asked for room for intrinsically interesting
lists too, starting with two combo decks: a real tournament winner and a reference deck built to hold as many
two-card wins as possible. They sit under a new **Showcase Decks** card and chart like any other sample.

## What users see

- The Try a Deck home has a **Showcase Decks** card above the others ("Lists worth studying: tournament winners
  and combo references…", with a deck count). It opens a list of the showcase decks; picking one fills the deck
  form as usual. The card is hidden when there are none.
- **Siege Winner: Kinnan** (Kinnan, Bonder Prodigy): Janos Nado's list that won the SIEGE cEDH 10K (308 players,
  13 June 2026), credited in its tagline.
- **Combo Reference: Two-Card Wins** (Kenrith, the Returned King): a five-colour list written for PodMates. It packs
  in two-card wins (Thassa's Oracle with Demonic Consultation or Tainted Pact, Kiki-Jiki or Splinter Twin with
  Pestermite, Deceiver Exarch, Zealous Conscripts or Felidar Guardian, Heliod with Walking Ballista or Triskelion,
  Mikaeus with Triskelion, Sanguine Bond with Exquisite Blood, Niv-Mizzet with Curiosity, Witherbloom Apprentice
  with Chain of Smog, Duskmantle Guildmage with Mindcrank, Dualcaster Mage with Twinflame or Heat Shimmer, Saheeli
  with Felidar Guardian, and infinite-mana pairs). It adds 12 tutors, 5 draw engines, 13 fast mana pieces and 12
  counters or protection spells.
- Both also appear under **Browse by Archetype → Combo** (a new archetype with its own blurb) and **Browse by Exact
  Style**, labelled "showcase". Signed-in players see them in the bell as new Try a Deck decks for 30 days (`036`).
- A first-use tip explains the Showcase card.
- Charted with the full card data, every card is recognised. Kinnan: Speed 9.3, Consistency 8.2, Disruption 9.0,
  Power 10, two combo lines. Kenrith: Speed 9.5, Consistency 7.6, Versatility 7.5, Disruption 10, Power 10, 18
  combo lines (11 that win alone).

## How it works

- `pipelines/showcase-decks/` (new) holds the source: `showcase-decks.json` (labels, `addedAt`, list file and an
  unpublished `provenance` note with the tournament link) and `decks/*.txt`. `add-showcase-decks.mjs` writes them
  into the generated `TRY_A_DECK_OPTIONS.json` as `source: "curated"`, `showcase: true` samples and refreshes
  `TRY_A_DECK_METADATA.json` and the manifest, as the precon importer does. `public/data` is never edited by hand.
- `src/features/try-a-deck`: `SampleDeck.showcase`, the `showcase-decks` view, the home card and the "showcase"
  label; `ARCHETYPE_BLURBS` gains **Combo**. `src/features/tutorials/tips.ts`: `tip-showcase`.
- `benchmarkSamples()` in `pipelines/reference-corpus/benchmark-baselines.mjs` leaves showcase decks out of the
  precon fingerprints, staples and mana-base baselines and the reference set. A cEDH winner and a combo pile are not
  the population those describe, so no other deck's Closest Match, benchmark or percentile moves.
- The golden fixtures pin the new decks' cards and Spellbook rows (`generate-fixture.mjs --add`, which keeps every
  pinned card as it is), and the golden suite gains two snapshots.

## Testing

- `pipelines/showcase-decks/add-showcase-decks.test.mjs`: merge in place or append; entries are 100-card curated
  samples without provenance; the published library matches the source.
- `src/features/try-a-deck/try-a-deck.test.ts`: the Showcase card shows only with showcase decks and lists only
  them, labelled "showcase". `tips.test.ts` checks the tip's class exists.
- `benchmark-baselines.test.mjs` runs on `benchmarkSamples()`: the committed benchmark files are unchanged.
- Golden: two snapshots added and every existing snapshot byte-identical (`snapshot-guard.mjs`).

## Risks and rollback

The Kinnan list is a public tournament decklist, credited to its player. Revert with `git revert <sha>`: the
decks leave Try a Deck and the fixtures and snapshots return to their earlier state.

## Follow-ups

- Both decks showed where combo detection fell short. `094` makes Kenrith's "{3}{U}: Target player draws a
  card" and Walking Ballista mana sinks; `095` folds pairs that swap one card (Kiki-Jiki with Pestermite or
  with Deceiver Exarch) into one line. Kinnan's own ability costs {5}{G}{U}, which the colorless mana from Kinnan
  and Basalt Monolith cannot pay, so that line rightly stays a warp. `096` drops the Spellbook line Mox Amber +
  Hullbreaker Horror, which needs a second zero-cost spell.

## Related

`007` (Try a Deck), `036` (new-deck notices), `037` (precon importer), `035` (reference set builder), `085`–`092`
(combo detection).

Later changes: 094, 095, 096
